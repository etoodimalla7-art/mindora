"""FastAPI application factory."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging, get_logger
from app.middleware.request_id import RequestIDMiddleware
from app.services.notification.scheduler import start_scheduler, stop_scheduler

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    configure_logging()
    if settings.SENTRY_DSN.strip():
        try:
            import sentry_sdk  # type: ignore

            sentry_sdk.init(
                dsn=settings.SENTRY_DSN.strip(),
                environment=settings.APP_ENV,
                traces_sample_rate=0.1,
            )
            logger.info("sentry_initialized", env=settings.APP_ENV)
        except ImportError:
            logger.warning("sentry_sdk_not_installed")
    logger.info(
        "app_starting",
        app=settings.APP_NAME,
        env=settings.APP_ENV,
        version=settings.APP_VERSION,
    )

    # Start notification scheduler (APScheduler, in-process)
    try:
        start_scheduler()
    except Exception as exc:  # noqa: BLE001
        logger.exception("Scheduler start failed: %s", exc)

    yield

    # Stop scheduler gracefully
    try:
        stop_scheduler()
    except Exception as exc:  # noqa: BLE001
        logger.exception("Scheduler stop failed: %s", exc)

    logger.info("app_stopping")


def create_app() -> FastAPI:
    app = FastAPI(
        title=f"{settings.APP_NAME} API",
        version=settings.APP_VERSION,
        docs_url="/docs" if not settings.is_production else None,
        redoc_url="/redoc" if not settings.is_production else None,
        openapi_url="/openapi.json" if not settings.is_production else None,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"] if settings.is_development else settings.cors_origins,
        allow_credentials=False,
        allow_origin_regex=r"https?://(.*\.(app\.github\.dev|vercel\.app|run\.app)|(.*\.)?mindora\.dev)|https?://localhost(:\d+)?|https?://127\.0\.0\.1(:\d+)?",
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "Accept",
            "Origin",
            "User-Agent",
            "Cache-Control",
            "X-Requested-With",
            "X-Request-ID",
        ],
        expose_headers=["X-Request-ID", "Content-Type"],
        max_age=86400,
    )
    app.add_middleware(RequestIDMiddleware)

    register_exception_handlers(app)
    app.include_router(api_router, prefix="/api/v1")

    @app.get("/", include_in_schema=False)
    async def root() -> dict:
        return {
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "docs": "/docs",
            "api": "/api/v1",
        }

    return app


app = create_app()
