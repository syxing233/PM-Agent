export type LLMRuntimeConfigPayload = {
  enabled: boolean;
  provider?: string;
  api_base_url?: string;
  api_key?: string;
  model?: string;
  temperature?: number;
  timeout_seconds?: number;
};

export type DiscoverModelsPayload = {
  api_base_url: string;
  api_key: string;
};

export type DiscoverModelItem = {
  id: string;
  provider?: string | null;
  owned_by?: string | null;
  created?: number | null;
};

export type DiscoverModelsResponse = {
  models: DiscoverModelItem[];
};

export type ProviderCatalogItem = {
  id: string;
  label: string;
  category?: "International First-party APIs" | "China First-party/Platform APIs";
  runtime_support?: "openai_compatible" | "adapter_required";
  api_base_url: string;
  models: string[];
};

export type LatestCatalogResponse = {
  source: string;
  providers: ProviderCatalogItem[];
};

export type IdeaCreatePayload = {
  title: string;
  description: string;
  target_user?: string;
  problem_statement?: string;
  llm_config?: LLMRuntimeConfigPayload;
};

export type RiskItem = {
  title: string;
  impact: "low" | "medium" | "high";
  mitigation: string;
};

export type PlanItem = {
  day: number;
  goal: string;
  deliverables: string[];
  exit_criteria: string;
};

export type Evaluation = {
  id: string;
  created_at: string;
  summary: string;
  verdict: "build_now" | "narrow_scope" | "do_not_build";
  confidence: number;
  feasibility_score: number;
  value_score: number;
  complexity_score: number;
  risk_score: number;
  estimated_days: number;
  technical_risks: RiskItem[];
  mvp_scope: string[];
  execution_plan: PlanItem[];
  assumptions: string[];
};

export type Idea = {
  id: string;
  created_at: string;
  title: string;
  description: string;
  target_user: string | null;
  problem_statement: string | null;
};

export type ValidateIdeaResponse = {
  idea: Idea;
  evaluation: Evaluation;
};

export type IdeaWithLatestEvaluation = Idea & {
  latest_evaluation: Evaluation | null;
};

export type IdeaDetail = Idea & {
  evaluations: Evaluation[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Request failed");
  }
  return (await response.json()) as T;
}

export async function validateIdea(payload: IdeaCreatePayload): Promise<ValidateIdeaResponse> {
  return request<ValidateIdeaResponse>("/ideas/validate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function discoverModels(payload: DiscoverModelsPayload): Promise<DiscoverModelsResponse> {
  return request<DiscoverModelsResponse>("/llm/discover-models", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchLatestCatalog(): Promise<LatestCatalogResponse> {
  return request<LatestCatalogResponse>("/llm/latest-catalog");
}

export async function listIdeas(limit = 30): Promise<IdeaWithLatestEvaluation[]> {
  return request<IdeaWithLatestEvaluation[]>(`/ideas?limit=${limit}`);
}

export async function getIdea(id: string): Promise<IdeaDetail> {
  return request<IdeaDetail>(`/ideas/${id}`);
}
