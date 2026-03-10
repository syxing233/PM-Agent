from __future__ import annotations

from app.schemas import EvaluationResult, IdeaCreate, PlanItem, RiskItem


COMPLEXITY_KEYWORDS = {
    "realtime",
    "real-time",
    "streaming",
    "agent",
    "multi-agent",
    "workflow",
    "ocr",
    "voice",
    "video",
    "recommendation",
    "marketplace",
    "search",
    "plugin",
    "mobile",
    "ios",
    "android",
}

INTEGRATION_KEYWORDS = {
    "slack",
    "notion",
    "github",
    "wechat",
    "payment",
    "stripe",
    "alipay",
    "shopify",
    "salesforce",
    "calendar",
    "email",
}

REGULATED_KEYWORDS = {"medical", "health", "finance", "bank", "legal", "compliance", "gdpr", "hipaa"}

DEMAND_KEYWORDS = {"pain", "manual", "slow", "cost", "repetitive", "error", "urgent", "expensive"}


def _clamp(value: int, lower: int, upper: int) -> int:
    return max(lower, min(value, upper))


def _keyword_hits(text: str, keywords: set[str]) -> int:
    return sum(1 for keyword in keywords if keyword in text)


def evaluate_idea_heuristically(payload: IdeaCreate) -> EvaluationResult:
    full_text = " ".join(
        part for part in [payload.title, payload.description, payload.target_user or "", payload.problem_statement or ""] if part
    ).lower()

    complexity_hits = _keyword_hits(full_text, COMPLEXITY_KEYWORDS)
    integration_hits = _keyword_hits(full_text, INTEGRATION_KEYWORDS)
    regulated_hits = _keyword_hits(full_text, REGULATED_KEYWORDS)
    demand_hits = _keyword_hits(full_text, DEMAND_KEYWORDS)
    clarity_bonus = 8 if payload.target_user and payload.problem_statement else 0

    feasibility_score = _clamp(86 - complexity_hits * 8 - integration_hits * 6 - regulated_hits * 8 + clarity_bonus, 20, 95)
    complexity_score = _clamp(22 + complexity_hits * 14 + integration_hits * 10 + regulated_hits * 7, 10, 95)
    risk_score = _clamp(18 + integration_hits * 11 + regulated_hits * 20 + complexity_hits * 6, 10, 95)
    value_score = _clamp(50 + demand_hits * 7 + clarity_bonus + (6 if payload.target_user else 0), 20, 95)

    estimated_days = _clamp(round(2 + complexity_score / 20 + risk_score / 30), 2, 21)

    if feasibility_score >= 70 and value_score >= 60 and risk_score <= 60:
        verdict = "build_now"
    elif value_score >= 50 and feasibility_score >= 45:
        verdict = "narrow_scope"
    else:
        verdict = "do_not_build"

    confidence = round(_clamp(58 + abs(feasibility_score - complexity_score) // 2, 50, 90) / 100, 2)

    technical_risks = _build_risks(integration_hits, regulated_hits, complexity_hits)
    mvp_scope = _build_mvp_scope(payload)
    execution_plan = _build_execution_plan(payload, mvp_scope)
    assumptions = _build_assumptions(payload)

    summary = _build_summary(verdict, feasibility_score, value_score, risk_score)

    return EvaluationResult(
        summary=summary,
        verdict=verdict,
        confidence=confidence,
        feasibility_score=feasibility_score,
        value_score=value_score,
        complexity_score=complexity_score,
        risk_score=risk_score,
        estimated_days=estimated_days,
        technical_risks=technical_risks,
        mvp_scope=mvp_scope,
        execution_plan=execution_plan,
        assumptions=assumptions,
    )


def _build_summary(verdict: str, feasibility_score: int, value_score: int, risk_score: int) -> str:
    if verdict == "build_now":
        return (
            f"建议直接进入 3-7 天验证版开发。可落地性 {feasibility_score}/100，价值信号 "
            f"{value_score}/100，风险 {risk_score}/100，可通过控制范围快速验证。"
        )
    if verdict == "narrow_scope":
        return (
            f"建议先缩小功能范围后再开发。可落地性 {feasibility_score}/100，价值信号 "
            f"{value_score}/100，风险 {risk_score}/100，先做单一高价值路径。"
        )
    return (
        f"当前不建议直接投入开发。可落地性 {feasibility_score}/100，价值信号 "
        f"{value_score}/100，风险 {risk_score}/100，先验证需求或切换场景更稳。"
    )


def _build_risks(integration_hits: int, regulated_hits: int, complexity_hits: int) -> list[RiskItem]:
    risks: list[RiskItem] = []
    if integration_hits > 0:
        risks.append(
            RiskItem(
                title="外部 API 集成不确定性",
                impact="high",
                mitigation="先做单一集成链路，使用 mock 数据构建主流程，最后再接真实 API。",
            )
        )
    if regulated_hits > 0:
        risks.append(
            RiskItem(
                title="合规与数据治理风险",
                impact="high",
                mitigation="MVP 阶段不处理敏感数据，脱敏存储并补充审计日志。",
            )
        )
    if complexity_hits >= 2:
        risks.append(
            RiskItem(
                title="功能范围膨胀导致交付延期",
                impact="medium",
                mitigation="只保留一个关键场景，限制为 3 个核心功能点。",
            )
        )
    if not risks:
        risks.append(
            RiskItem(
                title="用户价值假设可能偏离",
                impact="medium",
                mitigation="在实现前先找 3 位目标用户做痛点访谈，并定义失败判定标准。",
            )
        )
    return risks


def _build_mvp_scope(payload: IdeaCreate) -> list[str]:
    scope = [
        "输入一个想法并自动生成结构化评估报告",
        "展示可落地性、价值、复杂度和风险评分",
        "输出 48 小时 MVP 建议范围与失败判定条件",
    ]
    if payload.target_user:
        scope.append(f"针对目标用户“{payload.target_user}”生成定制化验证建议")
    return scope


def _build_execution_plan(payload: IdeaCreate, mvp_scope: list[str]) -> list[PlanItem]:
    return [
        PlanItem(
            day=1,
            goal="定义验证边界并完成数据模型",
            deliverables=[
                "明确成功指标和失败条件",
                "落地想法输入与评估结果存储结构",
                mvp_scope[0],
            ],
            exit_criteria="可以提交一个想法并得到可读结果，不依赖人工整理。",
        ),
        PlanItem(
            day=2,
            goal="完成评估引擎与核心 API",
            deliverables=[
                "实现规则评估与 LLM 评估二选一降级链路",
                "提供 validate 与 list/detail API",
                mvp_scope[1],
            ],
            exit_criteria="接口返回稳定 JSON，结果可追踪并可复现。",
        ),
        PlanItem(
            day=3,
            goal="接入前端并验证真实想法",
            deliverables=[
                "完成提交表单和报告展示页",
                "联调后端接口",
                mvp_scope[2],
            ],
            exit_criteria="可完整跑通从输入想法到结论输出的端到端流程。",
        ),
    ]


def _build_assumptions(payload: IdeaCreate) -> list[str]:
    assumptions = [
        "目标是 3-7 天验证版，不追求生产级稳定性。",
        "优先验证用户价值，而不是一次性覆盖所有功能。",
    ]
    if payload.target_user:
        assumptions.append(f"目标用户优先定义为：{payload.target_user}。")
    if payload.problem_statement:
        assumptions.append(f"核心问题定义为：{payload.problem_statement}。")
    return assumptions[:8]

