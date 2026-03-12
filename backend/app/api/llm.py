import httpx
from fastapi import APIRouter, HTTPException, status

from app.schemas import DiscoverModelsRequest, DiscoverModelsResponse, LatestCatalogResponse
from app.services.llm import LLMEvaluationClient


router = APIRouter(prefix="/llm", tags=["llm"])


@router.post("/discover-models", response_model=DiscoverModelsResponse)
async def discover_models(payload: DiscoverModelsRequest) -> DiscoverModelsResponse:
    client = LLMEvaluationClient()
    try:
        return await client.discover_models(payload)
    except httpx.HTTPStatusError as exc:
        detail = f"Provider returned HTTP {exc.response.status_code} when fetching models."
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail) from exc
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to connect to provider model endpoint.",
        ) from exc


@router.get("/latest-catalog", response_model=LatestCatalogResponse)
async def latest_catalog() -> LatestCatalogResponse:
    client = LLMEvaluationClient()
    try:
        return await client.discover_latest_catalog()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to fetch latest public model catalog.",
        ) from exc
