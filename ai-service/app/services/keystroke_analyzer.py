"""
Keystroke Analyzer — Core AI logic for hunt-and-peck detection.

Pipeline:
1. Receive raw keystroke events (key, keydown_ts, keyup_ts)
2. Vectorize into 30-dimensional feature vectors (windows of 10 consecutive keys)
3. Feed into pre-trained Random Forest classifier
4. Return prediction (0=touch-typing, 1=hunt-and-peck) with confidence score

Vector layout (30 dimensions):
  [0..9]   Hold Time     — keyup_ts - keydown_ts for each of 10 keys
  [10..19] Flight Time   — keydown_ts[i+1] - keyup_ts[i] for 9 pairs + padding
  [20..29] Up-to-Down    — keydown_ts[i+1] - keydown_ts[i] for 9 pairs + padding
"""

import os
import logging
from typing import Optional

import numpy as np
import joblib

from ..models.schemas import KeyEvent

logger = logging.getLogger(__name__)

VECTOR_DIM = 30
WINDOW_SIZE = 10
MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "rf_model.pkl")

# Warning messages in Vietnamese with Minecraft theme
WARNING_MESSAGES = [
    "⚠️ Steve thấy bạn đang mổ cò tìm phím như Zombie! Hãy đặt tay lên Home Row nhé!",
    "🧟 Cẩn thận! Nhịp gõ của bạn giống như đang tìm đường trong hang tối. Dùng cả 10 ngón tay!",
    "⛏️ Thợ mỏ giỏi không nhìn cuốc khi đào! Đừng nhìn bàn phím, tin vào ngón tay của bạn!",
    "🔦 Đuốc đang tắt dần... Gõ đều nhịp hơn để giữ ánh sáng!",
    "💎 Kim cương chỉ dành cho ai gõ đúng kỹ thuật! Hãy dùng đúng ngón tay cho mỗi phím.",
]


class KeystrokeAnalyzer:
    """Analyzes keystroke timing patterns to detect hunt-and-peck typing."""

    def __init__(self):
        self._model = None
        self._warning_idx = 0

    def load_model(self) -> bool:
        """Load the pre-trained Random Forest model from disk."""
        if not os.path.exists(MODEL_PATH):
            logger.warning(f"RF model not found at {MODEL_PATH}. Run train_model.py first.")
            return False

        try:
            self._model = joblib.load(MODEL_PATH)
            logger.info(f"Loaded Random Forest model from {MODEL_PATH}")
            return True
        except Exception as e:
            logger.error(f"Failed to load RF model: {e}")
            return False

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def vectorize_keystrokes(self, events: list[KeyEvent]) -> list[np.ndarray]:
        """
        Convert a sequence of keystroke events into 30-dimensional vectors.
        
        Each window of WINDOW_SIZE (10) consecutive events produces one vector.
        Returns a list of vectors (may be empty if fewer than 10 events).
        """
        if len(events) < WINDOW_SIZE:
            return []

        vectors = []
        # Slide through events in windows of WINDOW_SIZE
        for start in range(0, len(events) - WINDOW_SIZE + 1, WINDOW_SIZE):
            window = events[start:start + WINDOW_SIZE]
            vector = self._compute_vector(window)
            if vector is not None:
                vectors.append(vector)

        return vectors

    def _compute_vector(self, window: list[KeyEvent]) -> Optional[np.ndarray]:
        """Compute a single 30-dim vector from a window of 10 keystroke events."""
        if len(window) != WINDOW_SIZE:
            return None

        try:
            # Hold Times (10 values): keyup - keydown for each key
            hold_times = np.array([
                max(0, e.keyup_ts - e.keydown_ts) for e in window
            ], dtype=np.float32)

            # Flight Times (9 values + 1 padding): keydown[i+1] - keyup[i]
            flight_times = np.zeros(WINDOW_SIZE, dtype=np.float32)
            for i in range(WINDOW_SIZE - 1):
                flight_times[i] = max(0, window[i + 1].keydown_ts - window[i].keyup_ts)
            # Last slot = mean of previous (padding)
            flight_times[WINDOW_SIZE - 1] = np.mean(flight_times[:WINDOW_SIZE - 1]) if WINDOW_SIZE > 1 else 0

            # Up-to-Down Times (9 values + 1 padding): keydown[i+1] - keydown[i]
            ud_times = np.zeros(WINDOW_SIZE, dtype=np.float32)
            for i in range(WINDOW_SIZE - 1):
                ud_times[i] = max(0, window[i + 1].keydown_ts - window[i].keydown_ts)
            # Last slot = mean of previous (padding)
            ud_times[WINDOW_SIZE - 1] = np.mean(ud_times[:WINDOW_SIZE - 1]) if WINDOW_SIZE > 1 else 0

            # Normalize: divide by 1000 to convert ms → seconds-ish scale
            # This keeps values in a reasonable range for RF
            hold_times = hold_times / 1000.0
            flight_times = flight_times / 1000.0
            ud_times = ud_times / 1000.0

            # Concatenate into 30-dim vector
            vector = np.concatenate([hold_times, flight_times, ud_times])

            # Sanity check: reject vectors with extreme outliers (> 10 seconds)
            if np.any(vector > 10.0):
                return None

            return vector

        except Exception as e:
            logger.warning(f"Failed to compute vector: {e}")
            return None

    def predict(self, vector: np.ndarray) -> tuple[int, float]:
        """
        Predict whether a keystroke vector represents hunt-and-peck typing.
        
        Returns:
            (label, confidence) where label is 0 (touch-typing) or 1 (hunt-and-peck)
        """
        if not self.is_loaded:
            # Fallback: simple heuristic if model not loaded
            return self._heuristic_predict(vector)

        try:
            # RF expects 2D input
            X = vector.reshape(1, -1)
            label = int(self._model.predict(X)[0])
            proba = self._model.predict_proba(X)[0]
            confidence = float(proba[label])
            return (label, confidence)
        except Exception as e:
            logger.warning(f"RF prediction failed, using heuristic: {e}")
            return self._heuristic_predict(vector)

    def _heuristic_predict(self, vector: np.ndarray) -> tuple[int, float]:
        """
        Simple fallback heuristic when RF model is unavailable.
        Uses flight time statistics to detect irregular typing.
        """
        # Flight times are at indices 10-19
        flight_times = vector[10:19] * 1000  # Convert back to ms
        mean_flight = np.mean(flight_times)
        std_flight = np.std(flight_times)

        # Hunt-and-peck indicators:
        # - Very high mean flight time (> 800ms between keys → searching for keys)
        # - Very high std deviation (> 400ms → irregular rhythm)
        is_pecking = mean_flight > 0.8 or std_flight > 0.4
        confidence = min(0.95, 0.5 + abs(mean_flight - 0.3) * 1.5)

        return (1 if is_pecking else 0, confidence)

    def get_warning_message(self) -> str:
        """Get a rotating warning message for in-game display."""
        msg = WARNING_MESSAGES[self._warning_idx % len(WARNING_MESSAGES)]
        self._warning_idx += 1
        return msg


# Singleton instance
analyzer = KeystrokeAnalyzer()
