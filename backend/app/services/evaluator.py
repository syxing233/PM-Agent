from app.schemas import EvaluationResult, IdeaCreate
from app.services.heuristics import evaluate_idea_heuristically
from app.services.llm import LLMEvaluationClient


class IdeaEvaluator:
    def __init__(self, llm_client: LLMEvaluationClient | None = None) -> None:
        self.llm_client = llm_client or LLMEvaluationClient()

    async def evaluate(self, payload: IdeaCreate) -> EvaluationResult:
        llm_result = await self.llm_client.evaluate(payload, runtime_config=payload.llm_config)
        if llm_result is not None:
            return llm_result
        return evaluate_idea_heuristically(payload)
