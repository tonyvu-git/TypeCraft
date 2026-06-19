"""
LanceDB Vector Store — Embedded storage for keystroke dynamics vectors.

Stores 30-dimensional keystroke timing vectors with session metadata.
Used for similarity search and semi-supervised learning (storing labeled vectors
from high-confidence predictions to improve the model over time).
"""

import os
import logging
from datetime import datetime, timezone
from typing import Optional

import lancedb
import pyarrow as pa
import numpy as np

logger = logging.getLogger(__name__)

# Schema for the keystroke_vectors table
VECTOR_DIM = 30
TABLE_NAME = "keystroke_vectors"

# LanceDB data directory (embedded, no server needed)
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "lancedb")


class VectorStore:
    """Manages LanceDB embedded vector storage for keystroke dynamics."""

    def __init__(self):
        self._db = None
        self._table = None

    def init_db(self) -> bool:
        """Initialize or connect to the LanceDB embedded database."""
        try:
            os.makedirs(DATA_DIR, exist_ok=True)
            self._db = lancedb.connect(DATA_DIR)

            # Create table if it doesn't exist
            if TABLE_NAME not in self._db.table_names():
                schema = pa.schema([
                    pa.field("vector", pa.list_(pa.float32(), VECTOR_DIM)),
                    pa.field("session_id", pa.string()),
                    pa.field("user_id", pa.string()),
                    pa.field("label", pa.int8()),       # 0=touch-typing, 1=hunt-and-peck
                    pa.field("confidence", pa.float32()),
                    pa.field("timestamp", pa.string()),
                ])
                self._table = self._db.create_table(TABLE_NAME, schema=schema)
                logger.info(f"Created LanceDB table '{TABLE_NAME}' at {DATA_DIR}")
            else:
                self._table = self._db.open_table(TABLE_NAME)
                logger.info(f"Connected to existing LanceDB table '{TABLE_NAME}' ({self._table.count_rows()} rows)")

            return True
        except Exception as e:
            logger.error(f"Failed to initialize LanceDB: {e}")
            return False

    @property
    def is_connected(self) -> bool:
        return self._db is not None and self._table is not None

    def store_vector(
        self,
        vector: np.ndarray,
        session_id: str,
        user_id: str,
        label: int,
        confidence: float,
    ) -> bool:
        """
        Store a single 30-dim keystroke vector with metadata.
        Only stores vectors with confidence > 0.7 (semi-supervised learning).
        """
        if not self.is_connected:
            return False

        if confidence < 0.7:
            return False  # Don't pollute the store with low-confidence labels

        try:
            data = [{
                "vector": vector.tolist(),
                "session_id": session_id,
                "user_id": user_id,
                "label": int(label),
                "confidence": float(confidence),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }]
            self._table.add(data)
            return True
        except Exception as e:
            logger.warning(f"Failed to store vector: {e}")
            return False

    def search_similar(self, vector: np.ndarray, top_k: int = 5) -> list[dict]:
        """Find the top_k most similar vectors in the store."""
        if not self.is_connected or self._table.count_rows() == 0:
            return []

        try:
            results = (
                self._table.search(vector.tolist())
                .limit(top_k)
                .to_list()
            )
            return results
        except Exception as e:
            logger.warning(f"Similarity search failed: {e}")
            return []

    def get_row_count(self) -> int:
        """Return total number of stored vectors."""
        if not self.is_connected:
            return 0
        try:
            return self._table.count_rows()
        except Exception:
            return 0


# Singleton instance
vector_store = VectorStore()
