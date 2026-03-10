export type AgentNodeStatus = "current" | "planned";

export type AgentNode = {
  id: string;
  name: string;
  stage: string;
  status: AgentNodeStatus;
  description: string;
  inputs: string[];
  outputs: string[];
  tech: string[];
};

export type TechLayer = {
  layer: string;
  description: string;
  items: string[];
};

export type InterviewQuestion = {
  question: string;
  answer: string;
};

export type ProjectUpdate = {
  version: string;
  date: string;
  title: string;
  summary: string;
  changed: string[];
  addedNodes: string[];
  addedTech: string[];
};

export const projectPitch =
  "这是一个 Idea Validation Agent：把一个模糊想法转成结构化判断，输出是否值得做、技术难点和最短验证路径。";

export const agentNodes: AgentNode[] = [
  {
    id: "input",
    name: "Idea Input",
    stage: "入口层",
    status: "current",
    description: "接收标题、描述、目标用户和核心问题。",
    inputs: ["Web 表单", "API 请求"],
    outputs: ["IdeaCreate payload"],
    tech: ["Next.js", "TypeScript", "FastAPI"],
  },
  {
    id: "idea-store",
    name: "Idea Persistence",
    stage: "数据层",
    status: "current",
    description: "先存储原始想法，确保每次评估可追踪。",
    inputs: ["IdeaCreate payload"],
    outputs: ["Idea record"],
    tech: ["SQLAlchemy", "PostgreSQL"],
  },
  {
    id: "orchestrator",
    name: "Evaluation Orchestrator",
    stage: "编排层",
    status: "current",
    description: "统一调度 LLM 与规则引擎，负责降级策略。",
    inputs: ["Idea payload"],
    outputs: ["EvaluationResult"],
    tech: ["Python", "FastAPI service"],
  },
  {
    id: "llm",
    name: "LLM Evaluator",
    stage: "推理层",
    status: "current",
    description: "调用 OpenAI 生成结构化评估结果。",
    inputs: ["Idea payload"],
    outputs: ["JSON evaluation"],
    tech: ["httpx", "OpenAI Chat Completions API"],
  },
  {
    id: "heuristics",
    name: "Heuristic Fallback",
    stage: "推理层",
    status: "current",
    description: "无 API Key 或 LLM 失败时基于规则给出稳定结论。",
    inputs: ["Idea payload"],
    outputs: ["EvaluationResult"],
    tech: ["Python keyword scoring"],
  },
  {
    id: "guardrail",
    name: "Schema Guardrail",
    stage: "质量层",
    status: "current",
    description: "用 Pydantic 强约束输出结构，避免脏数据入库。",
    inputs: ["LLM or heuristic output"],
    outputs: ["Validated result"],
    tech: ["Pydantic v2"],
  },
  {
    id: "evaluation-store",
    name: "Evaluation Persistence",
    stage: "数据层",
    status: "current",
    description: "保存评分、风险、MVP 范围与执行计划。",
    inputs: ["Validated result"],
    outputs: ["Evaluation record"],
    tech: ["SQLAlchemy", "PostgreSQL JSON"],
  },
  {
    id: "report",
    name: "Report UI",
    stage: "展示层",
    status: "current",
    description: "展示结论、分数、技术风险和执行计划。",
    inputs: ["Evaluation API response"],
    outputs: ["Interview-ready visual report"],
    tech: ["React", "Next.js"],
  },
  {
    id: "feedback-loop",
    name: "Feedback Learning",
    stage: "闭环层",
    status: "planned",
    description: "采集后续执行结果，校正评估准确率。",
    inputs: ["Real execution feedback"],
    outputs: ["Updated scoring weights"],
    tech: ["PostgreSQL", "Scheduled jobs"],
  },
  {
    id: "experiment-tracker",
    name: "Experiment Tracker",
    stage: "闭环层",
    status: "planned",
    description: "追踪每个 idea 的实验数据和里程碑。",
    inputs: ["Experiment events"],
    outputs: ["Success/fail analytics"],
    tech: ["FastAPI", "Metrics dashboard"],
  },
];

export const techLayers: TechLayer[] = [
  {
    layer: "Frontend",
    description: "交互和可视化展示层",
    items: ["Next.js 15", "React 19", "TypeScript", "CSS"],
  },
  {
    layer: "Backend API",
    description: "业务流程和编排层",
    items: ["FastAPI", "Pydantic", "Uvicorn"],
  },
  {
    layer: "Agent Runtime",
    description: "单 Agent 工作流和降级策略",
    items: ["LLM evaluator", "Heuristic fallback", "Schema guardrail"],
  },
  {
    layer: "Data",
    description: "持久化与可追踪性",
    items: ["PostgreSQL", "SQLAlchemy", "JSON fields"],
  },
  {
    layer: "Deployment",
    description: "本地与演示运行环境",
    items: ["Docker", "Docker Compose"],
  },
];

export const interviewQuestions: InterviewQuestion[] = [
  {
    question: "为什么这个项目没有一开始就用多 Agent 框架？",
    answer:
      "V1 的目标是可落地与可控。单 Agent 编排更容易保证稳定输出和快速迭代，等出现复杂分工需求再引入多 Agent。",
  },
  {
    question: "LLM 不可用时系统如何保证可用性？",
    answer:
      "编排器会自动降级到 Heuristic Fallback，仍然返回结构化评估结果，不会中断主流程。",
  },
  {
    question: "如何保证 LLM 输出质量和一致性？",
    answer:
      "采用 JSON response format + Pydantic schema 校验，所有结果必须满足固定字段和类型约束。",
  },
  {
    question: "为什么先写入 Idea 再做评估？",
    answer:
      "这是为了可追踪和可审计。即使评估失败，也能保留输入上下文，便于排查和后续补跑。",
  },
  {
    question: "这个 Agent 的核心价值指标是什么？",
    answer:
      "核心是决策效率和准确度：从想法到决策所需时间、建议被执行率、执行后反馈与初始判断一致度。",
  },
  {
    question: "后续如何演进到生产级？",
    answer:
      "增加用户体系、异步任务队列、实验追踪、评估反馈闭环和可观测性，再逐步拆分独立服务。",
  },
];

export const projectUpdates: ProjectUpdate[] = [
  {
    version: "v1.0.0",
    date: "2026-03-10",
    title: "MVP 首次可运行版本",
    summary: "完成从想法输入到评估报告输出的端到端闭环。",
    changed: [
      "实现 ideas validate/list/detail API",
      "实现 LLM + 规则双路径评估",
      "实现前端报告页与历史记录",
      "完成 Docker Compose 一键启动",
    ],
    addedNodes: [
      "Idea Input",
      "Evaluation Orchestrator",
      "LLM Evaluator",
      "Heuristic Fallback",
      "Schema Guardrail",
      "Evaluation Persistence",
      "Report UI",
    ],
    addedTech: ["Next.js", "FastAPI", "PostgreSQL", "SQLAlchemy", "Pydantic", "Docker Compose"],
  },
];

// Update guide:
// 每次项目迭代，只需要更新本文件中的 `projectUpdates`, `agentNodes`, `techLayers`。
// 页面会自动把新增节点、技术栈和变更可视化展示出来。
