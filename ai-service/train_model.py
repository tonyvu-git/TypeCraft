"""
Train Random Forest model for hunt-and-peck detection.

Generates synthetic training data that simulates both typing styles:
- Touch-typing (label=0): Consistent rhythm, short hold/flight times, low variance
- Hunt-and-peck (label=1): Irregular rhythm, long/variable flight times, high variance

Vector layout (30 dimensions):
  [0..9]   Hold Times (10 values, normalized to seconds)
  [10..19] Flight Times (10 values, normalized to seconds)
  [20..29] Up-to-Down Times (10 values, normalized to seconds)

Usage:
    python train_model.py
"""

import os
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix
import joblib

MODEL_OUTPUT = os.path.join("app", "models", "rf_model.pkl")
RANDOM_SEED = 42
N_SAMPLES_PER_CLASS = 2000


def generate_touch_typing_sample(rng: np.random.Generator) -> np.ndarray:
    """
    Generate a single 30-dim vector simulating touch-typing (10 fingers, proper technique).
    
    Characteristics:
    - Hold times: 80-150ms, very consistent (low std)
    - Flight times: 80-250ms, rhythmic (low std)  
    - Up-to-down times: derived from hold + flight, consistent
    """
    # Hold times: centered around 100ms, std ~20ms
    hold_times = rng.normal(loc=100, scale=20, size=10).clip(40, 200)

    # Flight times: centered around 120ms, std ~30ms (rhythmic typing)
    flight_times = rng.normal(loc=120, scale=30, size=10).clip(30, 300)

    # Up-to-down: approximately hold[i] + flight[i], with slight noise
    ud_times = np.zeros(10)
    for i in range(9):
        ud_times[i] = hold_times[i] + flight_times[i] + rng.normal(0, 10)
    ud_times[9] = np.mean(ud_times[:9])

    # Normalize to seconds (divide by 1000)
    return np.concatenate([
        hold_times / 1000.0,
        flight_times / 1000.0,
        ud_times / 1000.0,
    ]).astype(np.float32)


def generate_hunt_and_peck_sample(rng: np.random.Generator) -> np.ndarray:
    """
    Generate a single 30-dim vector simulating hunt-and-peck (1-2 fingers, looking at keyboard).
    
    Characteristics:
    - Hold times: shorter (quick stab) or longer (uncertain), high variance
    - Flight times: 400-2000ms, very irregular (searching for keys)
    - Up-to-down times: dominated by long flight times, very irregular
    """
    # Hold times: bimodal — either very short (stab) or long (hesitation)
    hold_times = np.zeros(10)
    for i in range(10):
        if rng.random() > 0.5:
            hold_times[i] = rng.normal(loc=50, scale=15)   # Quick stab
        else:
            hold_times[i] = rng.normal(loc=220, scale=60)  # Hesitant hold
    hold_times = hold_times.clip(20, 500)

    # Flight times: very high and irregular (searching for keys)
    flight_times = np.zeros(10)
    for i in range(10):
        # Mix of: normal search (600ms), fast find (300ms), slow search (1500ms)
        r = rng.random()
        if r < 0.3:
            flight_times[i] = rng.normal(loc=300, scale=80)
        elif r < 0.7:
            flight_times[i] = rng.normal(loc=700, scale=150)
        else:
            flight_times[i] = rng.normal(loc=1500, scale=400)
    flight_times = flight_times.clip(100, 3000)

    # Up-to-down: hold + flight (dominated by flight)
    ud_times = np.zeros(10)
    for i in range(9):
        ud_times[i] = hold_times[i] + flight_times[i] + rng.normal(0, 30)
    ud_times[9] = np.mean(ud_times[:9])

    # Normalize to seconds
    return np.concatenate([
        hold_times / 1000.0,
        flight_times / 1000.0,
        ud_times / 1000.0,
    ]).astype(np.float32)


def main():
    print("=" * 60)
    print("🎮 TypeCraft — Training Random Forest for Pecking Detection")
    print("=" * 60)

    rng = np.random.default_rng(RANDOM_SEED)

    # Generate synthetic data
    print(f"\n📊 Generating {N_SAMPLES_PER_CLASS} touch-typing samples...")
    touch_samples = np.array([generate_touch_typing_sample(rng) for _ in range(N_SAMPLES_PER_CLASS)])

    print(f"📊 Generating {N_SAMPLES_PER_CLASS} hunt-and-peck samples...")
    peck_samples = np.array([generate_hunt_and_peck_sample(rng) for _ in range(N_SAMPLES_PER_CLASS)])

    # Combine
    X = np.vstack([touch_samples, peck_samples])
    y = np.array([0] * N_SAMPLES_PER_CLASS + [1] * N_SAMPLES_PER_CLASS)

    print(f"\n📐 Dataset shape: X={X.shape}, y={y.shape}")
    print(f"   Touch-typing (0): {np.sum(y == 0)}")
    print(f"   Hunt-and-peck (1): {np.sum(y == 1)}")

    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_SEED, stratify=y
    )

    # Train Random Forest
    print("\n🌲 Training Random Forest (n_estimators=100)...")
    clf = RandomForestClassifier(
        n_estimators=100,
        max_depth=12,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=RANDOM_SEED,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    # Evaluate
    print("\n📈 Evaluation Results:")
    print("-" * 40)

    y_pred = clf.predict(X_test)
    print(classification_report(y_test, y_pred, target_names=["Touch-typing", "Hunt-and-peck"]))

    cm = confusion_matrix(y_test, y_pred)
    print("Confusion Matrix:")
    print(f"  TN={cm[0][0]}  FP={cm[0][1]}")
    print(f"  FN={cm[1][0]}  TP={cm[1][1]}")

    # Cross-validation
    cv_scores = cross_val_score(clf, X, y, cv=5, scoring="f1")
    print(f"\n5-Fold CV F1 Score: {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")

    # Feature importance
    feature_names = (
        [f"hold_time_{i}" for i in range(10)] +
        [f"flight_time_{i}" for i in range(10)] +
        [f"ud_time_{i}" for i in range(10)]
    )
    importances = clf.feature_importances_
    top_features = sorted(zip(feature_names, importances), key=lambda x: x[1], reverse=True)[:10]
    print("\n🔑 Top 10 Most Important Features:")
    for name, imp in top_features:
        print(f"   {name}: {imp:.4f}")

    # Save model
    os.makedirs(os.path.dirname(MODEL_OUTPUT), exist_ok=True)
    joblib.dump(clf, MODEL_OUTPUT)
    print(f"\n💾 Model saved to: {MODEL_OUTPUT}")
    print(f"   Model file size: {os.path.getsize(MODEL_OUTPUT) / 1024:.1f} KB")

    print("\n✅ Training complete! The AI Edge service can now use this model.")
    print("=" * 60)


if __name__ == "__main__":
    main()
