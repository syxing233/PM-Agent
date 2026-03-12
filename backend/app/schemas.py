import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class LLMRuntimeConfig(BaseModel):
    enabled: bool = True
    provider: str | None = Field(default=None, max_length=80)
    api_base_url: str | None = Field(default=None, max_length=300)
    api_key: str | None = Field(default=None, max_length=300)
    model: str | None = Field(default=None, max_length=120)
    temperature: float = Field(default=0.2, ge=0.0, le=2.0)
    timeout_seconds: int = Field(default=25, ge=5, le=120)

    @field_validator("provider", "api_base_url", "api_key", "model", mode="before")
    @classmethod
    def strip_optional_string_fields(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class DiscoverModelsRequest(BaseModel):
    api_base_url: str = Field(min_length=5, max_length=300)
    api_key: str = Field(min_length=10, max_length=300)

    @field_validator("api_base_url", "api_key", mode="before")
    @classmethod
    def strip_required_string_fields(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value


class LLMModelItem(BaseModel):
    id: str
    provider: str | None = None
    owned_by: str | None = None
    created: int | None = None


class DiscoverModelsResponse(BaseModel):
    models: list[LLMModelItem]


class ProviderCatalogItem(BaseModel):
    id: str
    label: str
    category: str = "International First-party APIs"
    runtime_support: Literal["openai_compatible", "adapter_required"] = "openai_compatible"
    api_base_url: str
    models: list[str]


class LatestCatalogResponse(BaseModel):
    source: str
    providers: list[ProviderCatalogItem]


class IdeaCreate(BaseModel):
    title: str = Field(min_length=4, max_length=160)
    description: str = Field(min_length=20, max_length=4000)
    target_user: str | None = Field(default=None, max_length=240)
    problem_statement: str | None = Field(default=None, max_length=600)
    llm_config: LLMRuntimeConfig | None = None

    @field_validator("title", "description", mode="before")
    @classmethod
    def strip_required_fields(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("target_user", "problem_statement", mode="before")
    @classmethod
    def strip_optional_fields(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class RiskItem(BaseModel):
    title: str
    impact: Literal["low", "medium", "high"]
    mitigation: str


class PlanItem(BaseModel):
    day: int = Field(ge=1, le=14)
    goal: str
    deliverables: list[str]
    exit_criteria: str


class EvaluationResult(BaseModel):
    summary: str
    verdict: Literal["build_now", "narrow_scope", "do_not_build"]
    confidence: float = Field(ge=0.0, le=1.0)
    feasibility_score: int = Field(ge=0, le=100)
    value_score: int = Field(ge=0, le=100)
    complexity_score: int = Field(ge=0, le=100)
    risk_score: int = Field(ge=0, le=100)
    estimated_days: int = Field(ge=1, le=30)
    technical_risks: list[RiskItem] = Field(min_length=1)
    mvp_scope: list[str] = Field(min_length=1, max_length=8)
    execution_plan: list[PlanItem] = Field(min_length=1, max_length=7)
    assumptions: list[str] = Field(default_factory=list, max_length=8)


class EvaluationRead(EvaluationResult):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime


class IdeaRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str
    target_user: str | None
    problem_statement: str | None
    created_at: datetime


class IdeaWithLatestEvaluation(IdeaRead):
    latest_evaluation: EvaluationRead | None = None


class IdeaDetail(IdeaRead):
    evaluations: list[EvaluationRead] = Field(default_factory=list)


class ValidateIdeaResponse(BaseModel):
    idea: IdeaRead
    evaluation: EvaluationRead
