from __future__ import annotations

import json
import re

import httpx

from app.config import Settings, get_settings
from app.schemas import EvaluationResult, IdeaCreate


class LLMEvaluationClient:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    async def evaluate(self, payload: IdeaCreate) -> EvaluationResult | None:
        if not self.settings.openai_api_key:
            return None

        try:
            response_json = await self._call_openai(payload)
            content = response_json["choices"][0]["message"]["content"]
            json_payload = _extract_json(content)
            if not json_payload:
                return None
            return EvaluationResult.model_validate_json(json_payload)
        except Exception:
            return None

    async def _call_openai(self, payload: IdeaCreate) -> dict:
        headers = {
            "Authorization": f"Bearer {self.settings.openai_api_key}",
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
            "model": self.settings.openai_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
        }

        async with httpx.AsyncClient(timeout=self.settings.llm_timeout_seconds) as client:
            response = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=request_body)
            response.raise_for_status()
            return response.json()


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

