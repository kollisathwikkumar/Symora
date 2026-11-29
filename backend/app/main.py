import os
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
from app.routers import patients, symptoms, analytics, voice, auth, reminders
from app.services.transcription_service import TranscriptionService
from app.rate_limiter import RateLimitMiddleware

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Enforce restrictive permissions on .env (SYM-SEC-02)
    for env_cand in [os.path.join(os.getcwd(), ".env"), os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")]:
        if os.path.exists(env_cand):
            try:
                mode = os.stat(env_cand).st_mode
                if bool(mode & 0o077):
                    logger.warning(f"Enforcing secure permissions (chmod 600) on {env_cand}")
                    os.chmod(env_cand, 0o600)
            except Exception as pe:
                logger.warning(f"Could not audit .env permissions: {pe}")

    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as session:
        init_default_data(session)
    logger.info("Default patient and tables verified.")

    try:
        TranscriptionService.get_instance()
    except Exception as e:
        logger.warning(f"Voice service warm-up skipped: {e}")

    yield
    logger.info("Shutting down Symora backend...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Symora — Digital Health Symptom Tracking & Voice-to-Text Platform",
    lifespan=lifespan,
)

# Standard HTTP Security Headers Middleware (SYM-SEC-05, SYM-VULN-13)
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(self)"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none';"
    )
    return response

# Rate Limiting Middleware (SYM-VULN-06)
app.add_middleware(RateLimitMiddleware)

origins = settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]
# If wildcard is configured, do not allow credentials per CORS security standard
allow_credentials = False if "*" in origins else True

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=allow_credentials,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)


HTTP_422_STATUS = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    raw_errors = exc.errors()
    first_error = raw_errors[0] if raw_errors else {}
    msg = str(first_error.get("msg", "Invalid request body."))
    if "Value error, " in msg:
        msg = msg.replace("Value error, ", "")

    clean_errors = []
    for err in raw_errors:
        clean_err = {
            "type": str(err.get("type", "")),
            "loc": list(err.get("loc", ())),
            "msg": str(err.get("msg", "")),
        }
        clean_errors.append(clean_err)

    return JSONResponse(
        status_code=HTTP_422_STATUS,
        content={
            "success": False,
            "message": msg,
            "details": clean_errors
        }
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled server error on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "message": "An internal server error occurred. Please contact system support."
        }
    )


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


app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(patients.router, prefix=settings.API_V1_STR)
app.include_router(symptoms.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(analytics.direct_router, prefix=settings.API_V1_STR)
app.include_router(voice.router, prefix=settings.API_V1_STR)
app.include_router(reminders.router, prefix=settings.API_V1_STR)
