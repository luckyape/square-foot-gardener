from fastapi import FastAPI


def create_app() -> FastAPI:
    """Application factory used by ASGI servers."""

    app = FastAPI(
        title="Smart Square Foot Garden Planner API",
        version="0.1.0",
        openapi_url="/openapi.json",
        docs_url="/docs",
    )

    # Routers -----------------------------------------------------------------

    from app.api import user as user_router  # type: ignore  # Local imports avoid circularity
    from app.api import bed as bed_router  # type: ignore
    from app.api import cell as cell_router  # type: ignore
    from app.api import crop_target as crop_target_router  # type: ignore
    from app.api import weather as weather_router  # type: ignore

    app.include_router(user_router.router)
    app.include_router(bed_router.router)
    app.include_router(cell_router.router)
    app.include_router(crop_target_router.router)
    app.include_router(weather_router.router)

    @app.get("/health", summary="Health Check")
    async def health() -> dict[str, str]:
        """Simple health check endpoint."""

        return {"status": "ok"}

    return app


app = create_app()
