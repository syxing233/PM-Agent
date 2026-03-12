from __future__ import annotations

import json
import re
from dataclasses import dataclass

import httpx

from app.config import Settings, get_settings
from app.schemas import (
    DiscoverModelsRequest,
    DiscoverModelsResponse,
    EvaluationResult,
    IdeaCreate,
    LLMModelItem,
    LLMRuntimeConfig,
    LatestCatalogResponse,
    ProviderCatalogItem,
)

_ONLINE_PROVIDER_META: dict[str, tuple[str, str]] = {
    "openai": ("OpenAI API", "International First-party APIs"),
    "anthropic": ("Anthropic Claude API", "International First-party APIs"),
    "google": ("Google Gemini API", "International First-party APIs"),
    "x-ai": ("xAI API", "International First-party APIs"),
    "mistralai": ("Mistral API", "International First-party APIs"),
    "cohere": ("Cohere API", "International First-party APIs"),
    "meta-llama": ("Meta Llama", "International First-party APIs"),
    "qwen": ("Alibaba Qwen API", "China First-party/Platform APIs"),
    "deepseek": ("DeepSeek API", "China First-party/Platform APIs"),
    "moonshotai": ("Moonshot / Kimi API", "China First-party/Platform APIs"),
    "z-ai": ("Zhipu BigModel API", "China First-party/Platform APIs"),
    "baidu": ("Baidu Qianfan API", "China First-party/Platform APIs"),
    "hunyuan": ("Tencent Hunyuan API", "China First-party/Platform APIs"),
    "volcengine": ("Volcengine Ark / Doubao API", "China First-party/Platform APIs"),
}


@dataclass
class ResolvedLLMConfig:
    api_key: str
    base_url: str
    model: str
    temperature: float
    timeout_seconds: int


class LLMEvaluationClient:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    async def evaluate(self, payload: IdeaCreate, runtime_config: LLMRuntimeConfig | None = None) -> EvaluationResult | None:
        resolved = self._resolve_config(runtime_config)
        if resolved is None:
            return None

        try:
            response_json = await self._call_openai(payload, resolved)
            content = response_json["choices"][0]["message"]["content"]
            json_payload = _extract_json(content)
            if not json_payload:
                return None
            return EvaluationResult.model_validate_json(json_payload)
        except Exception:
            return None

    async def _call_openai(self, payload: IdeaCreate, resolved: ResolvedLLMConfig) -> dict:
        headers = {
            "Authorization": f"Bearer {resolved.api_key}",
            "Content-Type": "application/json",
        }
        system_prompt = (
            "你是一个创业想法验证 Agent。请返回严格 JSON，字段必须完整且合法。"
            "你必须务实，优先最小验证路径，不要写空泛建议。"
        )
        user_prompt = (
            f"想法标题: {payload.title}\n"
            f"想法描述: {payload.description}\n"
            f"目标用户: {payload.target_user or '未提供'}\n"
            f"问题定义: {payload.problem_statement or '未提供'}\n\n"
            "返回一个 JSON 对象，字段与要求如下:\n"
            "{"
            '"summary": "string",'
            '"verdict": "build_now|narrow_scope|do_not_build",'
            '"confidence": "0-1 float",'
            '"feasibility_score": "0-100 int",'
            '"value_score": "0-100 int",'
            '"complexity_score": "0-100 int",'
            '"risk_score": "0-100 int",'
            '"estimated_days": "1-30 int",'
            '"technical_risks": [{"title":"string","impact":"low|medium|high","mitigation":"string"}],'
            '"mvp_scope": ["string"],'
            '"execution_plan": [{"day":"1-14 int","goal":"string","deliverables":["string"],"exit_criteria":"string"}],'
            '"assumptions": ["string"]'
            "}\n"
            "所有说明都使用中文。"
        )

        request_body = {
            "model": resolved.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": resolved.temperature,
            "response_format": {"type": "json_object"},
        }

        endpoint = _build_chat_completions_endpoint(resolved.base_url)
        async with httpx.AsyncClient(timeout=resolved.timeout_seconds) as client:
            response = await client.post(endpoint, headers=headers, json=request_body)
            response.raise_for_status()
            return response.json()

    def _resolve_config(self, runtime_config: LLMRuntimeConfig | None) -> ResolvedLLMConfig | None:
        if runtime_config is not None and not runtime_config.enabled:
            return None

        api_key = runtime_config.api_key if runtime_config and runtime_config.api_key else self.settings.openai_api_key
        if not api_key:
            return None

        base_url = (
            runtime_config.api_base_url
            if runtime_config and runtime_config.api_base_url
            else self.settings.openai_base_url
        )
        model = runtime_config.model if runtime_config and runtime_config.model else self.settings.openai_model
        temperature = runtime_config.temperature if runtime_config else 0.2
        timeout_seconds = runtime_config.timeout_seconds if runtime_config else self.settings.llm_timeout_seconds

        return ResolvedLLMConfig(
            api_key=api_key,
            base_url=base_url,
            model=model,
            temperature=temperature,
            timeout_seconds=timeout_seconds,
        )

    async def discover_models(self, payload: DiscoverModelsRequest) -> DiscoverModelsResponse:
        endpoint = _build_models_endpoint(payload.api_base_url)
        headers = {
            "Authorization": f"Bearer {payload.api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(endpoint, headers=headers)
            response.raise_for_status()
            body = response.json()

        raw_models = body.get("data", [])
        models: list[LLMModelItem] = []
        for item in raw_models:
            model_id = item.get("id")
            if not isinstance(model_id, str) or not model_id.strip():
                continue
            created = item.get("created")
            created_int = created if isinstance(created, int) else None
            models.append(
                LLMModelItem(
                    id=model_id.strip(),
                    provider=item.get("object") if isinstance(item.get("object"), str) else None,
                    owned_by=item.get("owned_by") if isinstance(item.get("owned_by"), str) else None,
                    created=created_int,
                )
            )

        models = sorted(models, key=lambda model: (model.created or 0, model.id), reverse=True)
        return DiscoverModelsResponse(models=models)

    async def discover_latest_catalog(self) -> LatestCatalogResponse:
        endpoint = "https://openrouter.ai/api/v1/models"
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(endpoint)
            response.raise_for_status()
            body = response.json()

        raw_models = body.get("data", [])
        grouped: dict[str, set[str]] = {}
        for item in raw_models:
            model_id = item.get("id")
            if not isinstance(model_id, str) or not model_id.strip():
                continue
            normalized_model_id = model_id.strip()
            provider_id = normalized_model_id.split("/", 1)[0].lower() if "/" in normalized_model_id else "general"
            grouped.setdefault(provider_id, set()).add(normalized_model_id)

        providers: list[ProviderCatalogItem] = []
        for provider_id, models in grouped.items():
            sorted_models = sorted(models)
            provider_label, category = _ONLINE_PROVIDER_META.get(
                provider_id,
                (provider_id.replace("-", " ").title(), "International First-party APIs"),
            )
            providers.append(
                ProviderCatalogItem(
                    id=provider_id,
                    label=provider_label,
                    category=category,
                    runtime_support="openai_compatible",
                    api_base_url="https://openrouter.ai/api/v1",
                    models=sorted_models[:60],
                )
            )

        providers = sorted(providers, key=lambda item: item.id)
        return LatestCatalogResponse(source="openrouter", providers=providers)


def _extract_json(content: str) -> str | None:
    text = content.strip()
    if text.startswith("{") and text.endswith("}"):
        return text
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        return None
    snippet = match.group(0)
    json.loads(snippet)
    return snippet


def _build_chat_completions_endpoint(base_url: str) -> str:
    normalized = base_url.strip().rstrip("/")
    if normalized.endswith("/chat/completions"):
        return normalized
    return f"{normalized}/chat/completions"


def _build_models_endpoint(base_url: str) -> str:
    normalized = base_url.strip().rstrip("/")
    if normalized.endswith("/models"):
        return normalized
    return f"{normalized}/models"
