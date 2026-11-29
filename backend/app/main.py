import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.api.routes.health import router as health_router
from app.api.routes.insights import router as insights_router
from app.api.routes.transactions import router as transactions_router
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("spendly.api")

app = FastAPI(
    title="Spendly API",
    description="REST API for Spendly transactions, budgets and financial reports.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    first = errors[0] if errors else {}
    message = first.get("msg", "Invalid request data")
    if first.get("type") == "missing":
        field = ".".join(str(part) for part in first.get("loc", [])[1:])
        message = f"{field or 'A required field'} is required"
    safe_details = [
        {
            "field": ".".join(str(part) for part in error.get("loc", [])[1:]),
            "message": error.get("msg", "Invalid value"),
            "type": error.get("type", "validation_error"),
        }
        for error in errors
    ]
    return JSONResponse(
        status_code=400,
        content={"error": {"message": message, "details": safe_details}},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    message = exc.detail if isinstance(exc.detail, str) else "Request failed"
    return JSONResponse(
        status_code=exc.status_code,
        headers=exc.headers,
        content={"error": {"message": message}},
    )


@app.exception_handler(SQLAlchemyError)
async def database_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.exception("Database operation failed")
    return JSONResponse(
        status_code=500,
        content={"error": {"message": "A database error occurred. Please try again."}},
    )


@app.exception_handler(Exception)
async def unexpected_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled application error")
    return JSONResponse(
        status_code=500,
        content={"error": {"message": "An unexpected server error occurred."}},
    )


app.include_router(health_router)
app.include_router(transactions_router)
app.include_router(insights_router)
