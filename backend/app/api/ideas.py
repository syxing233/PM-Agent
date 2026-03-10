import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Evaluation, Idea
from app.schemas import (
    EvaluationRead,
    IdeaCreate,
    IdeaDetail,
    IdeaRead,
    IdeaWithLatestEvaluation,
    ValidateIdeaResponse,
)
from app.services.evaluator import IdeaEvaluator


router = APIRouter(prefix="/ideas", tags=["ideas"])


@router.post("/validate", response_model=ValidateIdeaResponse, status_code=status.HTTP_201_CREATED)
async def validate_idea(payload: IdeaCreate, db: Session = Depends(get_db)) -> ValidateIdeaResponse:
    idea = Idea(
        title=payload.title,
        description=payload.description,
        target_user=payload.target_user,
        problem_statement=payload.problem_statement,
    )
    db.add(idea)
    db.commit()
    db.refresh(idea)

    evaluator = IdeaEvaluator()
    result = await evaluator.evaluate(payload)

    evaluation = Evaluation(
        idea_id=idea.id,
        summary=result.summary,
        verdict=result.verdict,
        confidence=result.confidence,
        feasibility_score=result.feasibility_score,
        value_score=result.value_score,
        complexity_score=result.complexity_score,
        risk_score=result.risk_score,
        estimated_days=result.estimated_days,
        technical_risks=[item.model_dump() for item in result.technical_risks],
        mvp_scope=result.mvp_scope,
        execution_plan=[item.model_dump() for item in result.execution_plan],
        assumptions=result.assumptions,
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)

    return ValidateIdeaResponse(
        idea=IdeaRead.model_validate(idea),
        evaluation=EvaluationRead.model_validate(evaluation),
    )


@router.get("", response_model=list[IdeaWithLatestEvaluation])
def list_ideas(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[IdeaWithLatestEvaluation]:
    stmt = select(Idea).options(selectinload(Idea.evaluations)).order_by(Idea.created_at.desc()).limit(limit)
    ideas = db.execute(stmt).scalars().unique().all()

    result: list[IdeaWithLatestEvaluation] = []
    for idea in ideas:
        latest_evaluation = idea.evaluations[0] if idea.evaluations else None
        base_idea = IdeaRead.model_validate(idea)
        result.append(
            IdeaWithLatestEvaluation(
                **base_idea.model_dump(),
                latest_evaluation=(
                    EvaluationRead.model_validate(latest_evaluation) if latest_evaluation is not None else None
                ),
            )
        )
    return result


@router.get("/{idea_id}", response_model=IdeaDetail)
def get_idea(idea_id: uuid.UUID, db: Session = Depends(get_db)) -> IdeaDetail:
    stmt = select(Idea).options(selectinload(Idea.evaluations)).where(Idea.id == idea_id)
    idea = db.execute(stmt).scalar_one_or_none()
    if idea is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")

    base_idea = IdeaRead.model_validate(idea)
    evaluations = [EvaluationRead.model_validate(item) for item in idea.evaluations]
    return IdeaDetail(**base_idea.model_dump(), evaluations=evaluations)

