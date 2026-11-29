import json
from typing import List, Union, Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


from pathlib import Path

_backend_dir = Path(__file__).resolve().parent.parent
_root_dir = _backend_dir.parent
_env_files = (
    str(_backend_dir / ".env"),
    str(_root_dir / ".env"),
    ".env",
)


class Settings(BaseSettings):
    PROJECT_NAME: str = "Symora Health"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"

    DATABASE_URL: str = "sqlite:///./symora.db"

    DEFAULT_PATIENT_ID: str = "00000000-0000-0000-0000-000000000001"
    DEFAULT_PATIENT_NAME: str = "Alex Johnson"

    JWT_SECRET: str = "symora-secure-jwt-secret-key-change-in-production-2026"
    SUPABASE_JWT_SECRET: Optional[str] = None
    DEV_AUTH_TOKEN: str = "symora-dev-clinician-secret-token-2026"
    ADMIN_API_KEY: str = "symora-admin-key-2026-secure"

    SPEECH_MODEL_PATH: str = "/Users/chipichipi/speech-models/SraVaani-0.5-live"

    PORT: int = 8000
    HOST: str = "0.0.0.0"
    ENVIRONMENT: str = "development"

    @field_validator("JWT_SECRET")
    @classmethod
    def validate_jwt_secret(cls, v: str, info) -> str:
        env = getattr(info, "data", {}).get("ENVIRONMENT", "development")
        if env.lower() not in ("development", "test", "testing") and v == "symora-secure-jwt-secret-key-change-in-production-2026":
            raise ValueError(
                "CRITICAL SECURITY ERROR: Insecure default JWT_SECRET detected in non-development environment. "
                "You must configure a strong, unique JWT_SECRET in production."
            )
        return v

    @field_validator("DEV_AUTH_TOKEN")
    @classmethod
    def validate_dev_token(cls, v: str, info) -> str:
        env = getattr(info, "data", {}).get("ENVIRONMENT", "development")
        if env.lower() not in ("development", "test", "testing"):
            return ""
        return v

    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except Exception:
                return [i.strip() for i in v.split(",") if i.strip()]
        return v

    model_config = SettingsConfigDict(
        env_file=_env_files,
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
