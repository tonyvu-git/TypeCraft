"""
Keystroke analysis router — POST /ai/analyze-keystrokes

Receives batches of keystroke events (every 5 seconds from the frontend),
vectorizes them, runs the Random Forest classifier, stores vectors in LanceDB,
and returns a real-time pecking detection result.
"""

import logging
from fastapi import APIRouter

from ..models.schemas import KeystrokePayload, AnalysisResult
from ..services.keystroke_analyzer import analyzer
from ..services.vector_store import vector_store

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["Keystroke Analysis"])


@router.post("/analyze-keystrokes", response_model=AnalysisResult)
async def analyze_keystrokes(payload: KeystrokePayload) -> AnalysisResult:
    """
    Analyze a batch of keystroke events for hunt-and-peck detection.
    
    Pipeline:
    1. Vectorize events into 30-dim windows
    2. Run RF prediction on each vector
    3. Store high-confidence vectors in LanceDB
    4. Return aggregate result
    """
    if len(payload.events) < 10:
        return AnalysisResult(
            is_pecking=False,
            confidence=0.0,
            warning_message=None,
            vectors_analyzed=0,
        )

    # Step 1: Vectorize
    vectors = analyzer.vectorize_keystrokes(payload.events)

    if not vectors:
        return AnalysisResult(
            is_pecking=False,
            confidence=0.0,
            warning_message=None,
            vectors_analyzed=0,
        )

    # Step 2: Predict on each vector
    pecking_count = 0
    total_confidence = 0.0

    for vector in vectors:
        label, confidence = analyzer.predict(vector)

        # Step 3: Store in LanceDB (semi-supervised — only high confidence)
        vector_store.store_vector(
            vector=vector,
            session_id=payload.session_id,
            user_id=payload.user_id,
            label=label,
            confidence=confidence,
        )

        if label == 1:  # hunt-and-peck detected
            pecking_count += 1
            total_confidence += confidence
        else:
            total_confidence += confidence

    # Aggregate: if majority of vectors flagged as pecking → overall pecking
    is_pecking = pecking_count > len(vectors) / 2
    avg_confidence = total_confidence / len(vectors) if vectors else 0.0

    warning_message = None
    if is_pecking:
        warning_message = analyzer.get_warning_message()
        logger.info(
            f"🧟 Pecking detected for user {payload.user_id} "
            f"(session {payload.session_id}): "
            f"{pecking_count}/{len(vectors)} vectors, "
            f"confidence={avg_confidence:.2f}"
        )

    return AnalysisResult(
        is_pecking=is_pecking,
        confidence=round(avg_confidence, 3),
        warning_message=warning_message,
        vectors_analyzed=len(vectors),
    )
