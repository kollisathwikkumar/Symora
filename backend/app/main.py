import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy import text

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.database_init import init_default_data
from app.routers import patients, symptoms, analytics, voice
from app.services.transcription_service import TranscriptionService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure tables exist and default patient is initialized
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as session:
        init_default_data(session)
    logger.info("Default patient and tables verified.")

    # Warm-up / initialize voice transcription service asynchronously
    try:
        TranscriptionService.get_instance()
    except Exception as e:
        logger.warning(f"Voice service warm-up skipped: {e}")

    yield
    # Shutdown
    logger.info("Shutting down Symora backend...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Symora — Digital Health Symptom Tracking & Voice-to-Text Platform",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Custom validation error handler for consistent 422 responses
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    raw_errors = exc.errors()
    first_error = raw_errors[0] if raw_errors else {}
    msg = str(first_error.get("msg", "Invalid request body."))
    if "Value error, " in msg:
        msg = msg.replace("Value error, ", "")

    # Sanitize error objects so all fields are guaranteed JSON serializable
    clean_errors = []
    for err in raw_errors:
        clean_err = {
            "type": str(err.get("type", "")),
            "loc": list(err.get("loc", ())),
            "msg": str(err.get("msg", "")),
        }
        clean_errors.append(clean_err)

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "message": msg,
            "details": clean_errors
        }
    )


# Health Check
@app.get("/health", tags=["Health"])
def health_check():
    """Verify that backend service is running and database is reachable."""
    db_status = "healthy"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        db_status = "unhealthy"

    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": db_status
    }


# Include Routers under /api
app.include_router(patients.router, prefix=settings.API_V1_STR)
app.include_router(symptoms.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(analytics.direct_router, prefix=settings.API_V1_STR)
app.include_router(voice.router, prefix=settings.API_V1_STR)
