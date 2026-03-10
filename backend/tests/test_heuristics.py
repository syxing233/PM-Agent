from app.schemas import IdeaCreate
from app.services.heuristics import evaluate_idea_heuristically


def test_heuristic_evaluation_returns_valid_scores() -> None:
    payload = IdeaCreate(
        title="AI 需求验证助手",
        description="帮创业者快速判断一个 AI 产品是否能在 7 天内做出可验证版本。",
        target_user="独立开发者",
        problem_statement="想法多但没有统一判断标准，容易投入错误方向。",
    )
    result = evaluate_idea_heuristically(payload)

    assert result.feasibility_score >= 0
    assert result.value_score >= 0
    assert result.estimated_days >= 1
    assert len(result.mvp_scope) >= 1
    assert len(result.execution_plan) >= 1

