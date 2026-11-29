import time
import threading
from typing import Dict, List, Tuple, Optional
from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.config import settings

class SlidingWindowRateLimiter:
    """
    Thread-safe in-memory sliding-window rate limiter for FastAPI.
    Tracks client request timestamps within a sliding time window.
    """
    def __init__(self):
        self._lock = threading.Lock()
        # Map: (client_key, route_group) -> list of timestamp floats
        self._requests: Dict[Tuple[str, str], List[float]] = {}
        # Clean up old buckets periodically
        self._last_cleanup = time.time()

    def is_allowed(self, client_key: str, route_group: str, limit: int, window_seconds: int = 60) -> Tuple[bool, int, int]:
        """
        Check if request is allowed under the rate limit.
        Returns: (allowed: bool, remaining_requests: int, retry_after: int)
        """
        now = time.time()
        cutoff = now - window_seconds

        with self._lock:
            # Periodic cleanup every 5 minutes
            if now - self._last_cleanup > 300:
                self._cleanup(cutoff)
                self._last_cleanup = now

            bucket_key = (client_key, route_group)
            history = self._requests.get(bucket_key, [])
            # Keep only timestamps within sliding window
            history = [ts for ts in history if ts > cutoff]

            if len(history) >= limit:
                oldest_in_window = history[0]
                retry_after = max(1, int(oldest_in_window + window_seconds - now))
                self._requests[bucket_key] = history
                return False, 0, retry_after

            history.append(now)
            self._requests[bucket_key] = history
            remaining = max(0, limit - len(history))
            return True, remaining, 0

    def _cleanup(self, cutoff: float):
        keys_to_remove = []
        for k, timestamps in self._requests.items():
            valid = [ts for ts in timestamps if ts > cutoff]
            if not valid:
                keys_to_remove.append(k)
            else:
                self._requests[k] = valid
        for k in keys_to_remove:
            del self._requests[k]


limiter = SlidingWindowRateLimiter()

# Route rules: (path_prefix, limit, window_seconds)
ROUTE_LIMITS = [
    ("/api/voice/transcribe", 10, 60),  # Max 10 transcriptions per minute
    ("/api/voice/translate", 30, 60),   # Max 30 translations per minute
    ("/api/auth/token", 15, 60),        # Max 15 token requests per minute
    ("/api/", 200, 60),                 # Max 200 general API calls per minute
]


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Skip rate limiting for static assets, docs, and health checks
        path = request.url.path
        if not path.startswith("/api/") or path == "/health" or path.startswith("/docs") or path.startswith("/openapi.json"):
            return await call_next(request)

        # Allow bypass strictly in unit test environment (SYM-SEC-105)
        is_test_env = getattr(settings, "ENVIRONMENT", "development").lower() in ("test", "testing")
        if is_test_env and request.headers.get("X-Test-Bypass-Rate-Limit") == "symora-test-rate-limit-bypass-key":
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        # Combine IP and authorization header (if present) for granular client identification
        auth_header = request.headers.get("Authorization", "")
        client_key = f"{client_ip}:{auth_header[:32]}" if auth_header else client_ip

        # Match most specific route rule
        limit_to_apply = 200
        window_to_apply = 60
        matched_group = "general"

        for prefix, limit, window in ROUTE_LIMITS:
            if path.startswith(prefix):
                limit_to_apply = limit
                window_to_apply = window
                matched_group = prefix
                break

        allowed, remaining, retry_after = limiter.is_allowed(
            client_key=client_key,
            route_group=matched_group,
            limit=limit_to_apply,
            window_seconds=window_to_apply
        )

        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "success": False,
                    "message": f"Too many requests for '{matched_group}'. Please retry in {retry_after} seconds.",
                    "retry_after": retry_after
                },
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(limit_to_apply),
                    "X-RateLimit-Remaining": "0",
                }
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit_to_apply)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        return response
