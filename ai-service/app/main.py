"""
TypeCraft AI Edge Service — FastAPI Application

Tầng 2 (Edge) trong kiến trúc AI 3 tầng:
- Nhận batch keystroke events mỗi 5 giây từ frontend
- Vectorize thành 30 chiều, chạy Random Forest classifier
- Phát hiện tật "mổ cò" (hunt-and-peck) real-time
- Lưu vectors vào LanceDB embedded
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .models.schemas import HealthResponse
from .routers.keystroke import router as keystroke_router
from .services.keystroke_analyzer import analyzer
from .services.vector_store import vector_store

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: load RF model and init LanceDB."""
    logger.info("=" * 50)
    logger.info("🚀 TypeCraft AI Edge Service starting...")
    logger.info("=" * 50)

    # Load Random Forest model
    model_loaded = analyzer.load_model()
    if model_loaded:
        logger.info("✅ Random Forest model loaded successfully")
    else:
        logger.warning("⚠️  RF model not found — using heuristic fallback. Run train_model.py to create the model.")

    # Initialize LanceDB
    db_connected = vector_store.init_db()
    if db_connected:
        logger.info(f"✅ LanceDB initialized ({vector_store.get_row_count()} existing vectors)")
    else:
        logger.warning("⚠️  LanceDB initialization failed — vectors will not be stored")

    logger.info("=" * 50)
    logger.info("🎮 AI Edge Service ready at http://localhost:8001")
    logger.info("📊 Swagger docs at http://localhost:8001/docs")
    logger.info("=" * 50)

    yield  # Application runs here

    logger.info("AI Edge Service shutting down...")


# Create FastAPI app
app = FastAPI(
    title="TypeCraft AI Edge Service",
    description="Tầng Edge — Phát hiện mổ cò (hunt-and-peck) real-time bằng Random Forest + LanceDB",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow frontend dev servers
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Game frontend
        "http://localhost:5174",  # Admin frontend
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(keystroke_router)


@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """Health check endpoint for monitoring."""
    return HealthResponse(
        status="ok",
        model_loaded=analyzer.is_loaded,
        lancedb_connected=vector_store.is_connected,
    )
