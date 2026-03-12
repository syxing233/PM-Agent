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

export type AgentGraphNode = {
  id: string;
  title: string;
  subtitle: string;
  status: AgentNodeStatus;
  x: number;
  y: number;
};

export type AgentGraphEdge = {
  id: string;
  from: string;
  to: string;
  style: "solid" | "dashed";
  label?: string;
};

export const projectPitch =
  "这是一个 Idea Validation Agent：把一个模糊想法转成结构化判断，输出是否值得做、技术难点和最短验证路径。";

export const graphCanvas = {
  width: 1940,
  height: 420,
};

export const agentGraphNodes: AgentGraphNode[] = [
  { id: "input", title: "Idea Input", subtitle: "接收想法", status: "current", x: 40, y: 120 },
  { id: "runtime-config", title: "Runtime Config", subtitle: "模型/API参数", status: "current", x: 260, y: 40 },
  { id: "online-catalog", title: "Online Catalog", subtitle: "在线目录抓取", status: "current", x: 260, y: 200 },
  { id: "model-discovery", title: "Model Discovery", subtitle: "实时拉取模型", status: "current", x: 480, y: 40 },
  { id: "idea-store", title: "Idea Store", subtitle: "原始想法落库", status: "current", x: 260, y: 120 },
  { id: "orchestrator", title: "Orchestrator", subtitle: "评估编排", status: "current", x: 700, y: 120 },
  { id: "llm", title: "LLM Evaluator", subtitle: "主评估路径", status: "current", x: 980, y: 40 },
  { id: "heuristics", title: "Heuristic", subtitle: "降级兜底", status: "current", x: 980, y: 200 },
  { id: "guardrail", title: "Schema Guardrail", subtitle: "结构校验", status: "current", x: 1260, y: 120 },
  { id: "evaluation-store", title: "Evaluation Store", subtitle: "评估结果落库", status: "current", x: 1480, y: 120 },
  { id: "report", title: "Report UI", subtitle: "结果可视化", status: "current", x: 1700, y: 120 },
  { id: "feedback-loop", title: "Feedback Loop", subtitle: "效果回流", status: "planned", x: 1480, y: 300 },
  { id: "experiment-tracker", title: "Experiment Tracker", subtitle: "实验追踪", status: "planned", x: 1700, y: 300 },
];

export const agentGraphEdges: AgentGraphEdge[] = [
  { id: "e0", from: "input", to: "runtime-config", style: "solid", label: "Params" },
  { id: "e0c", from: "runtime-config", to: "online-catalog", style: "solid", label: "Catalog" },
  { id: "e0b", from: "runtime-config", to: "model-discovery", style: "solid", label: "/models" },
  { id: "e1", from: "input", to: "idea-store", style: "solid" },
  { id: "e2", from: "idea-store", to: "orchestrator", style: "solid" },
  { id: "e2b", from: "runtime-config", to: "orchestrator", style: "solid" },
  { id: "e2c", from: "model-discovery", to: "orchestrator", style: "solid" },
  { id: "e3", from: "orchestrator", to: "llm", style: "solid", label: "LLM" },
  { id: "e4", from: "orchestrator", to: "heuristics", style: "solid", label: "Fallback" },
  { id: "e5", from: "llm", to: "guardrail", style: "solid" },
  { id: "e6", from: "heuristics", to: "guardrail", style: "solid" },
  { id: "e7", from: "guardrail", to: "evaluation-store", style: "solid" },
  { id: "e8", from: "evaluation-store", to: "report", style: "solid" },
  { id: "e9", from: "evaluation-store", to: "feedback-loop", style: "dashed", label: "Planned" },
  { id: "e10", from: "feedback-loop", to: "experiment-tracker", style: "dashed", label: "Planned" },
];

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
    id: "runtime-config",
    name: "Runtime Model Config",
    stage: "控制层",
    status: "current",
    description: "支持 Provider/Model 预置与自定义双模式，并按请求调整 Base URL、温度和超时。",
    inputs: ["模型与 API 参数"],
    outputs: ["LLM runtime config"],
    tech: ["OpenAI Compatible API", "Request-level override", "Preset + custom mode"],
  },
  {
    id: "online-catalog",
    name: "Online Latest Catalog",
    stage: "控制层",
    status: "current",
    description: "在线抓取公开模型目录，返回 Provider 分类与运行兼容元信息，动态更新候选列表。",
    inputs: ["Public catalog API"],
    outputs: ["Dynamic provider/model options"],
    tech: ["OpenRouter public models API", "Provider category + runtime metadata"],
  },
  {
    id: "model-discovery",
    name: "Model Discovery",
    stage: "控制层",
    status: "current",
    description: "通过 Provider `/models` 实时拉取当前可用模型列表。",
    inputs: ["api_base_url", "api_key"],
    outputs: ["Latest model list"],
    tech: ["OpenAI Compatible /models endpoint"],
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
    items: ["Runtime model config", "Online latest catalog", "LLM evaluator", "Heuristic fallback", "Schema guardrail"],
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
  {
    question: "为什么有些 Provider 会提示需要适配器/网关？",
    answer:
      "因为当前后端运行时是 OpenAI Compatible `chat/completions` 协议。对于官方接口协议不一致的 Provider，需要通过兼容网关或适配层接入。",
  },
];

export const projectUpdates: ProjectUpdate[] = [
  {
    version: "v1.4.0",
    date: "2026-03-11",
    title: "主流模型目录升级（国际+国内）",
    summary: "补全主流 Provider 预置清单，并支持按分类展示与兼容性提示。",
    changed: [
      "预置 Provider 按国际/国内两组维护",
      "Provider 下拉改为分组可视化（optgroup）",
      "在线目录接口返回 category/runtime_support 元信息",
      "前端对需要适配器的 Provider 给出明确提示",
    ],
    addedNodes: [],
    addedTech: ["Provider metadata enrichment", "Compatibility hint UX"],
  },
  {
    version: "v1.3.0",
    date: "2026-03-11",
    title: "预置+自定义双模式与在线目录",
    summary: "Provider/Model 支持双模式切换，并可在线获取最新目录。",
    changed: [
      "Provider 支持预置模式和自定义模式切换",
      "Model 支持选择模式和手动输入模式切换",
      "新增在线目录接口并接入前端",
      "模型候选支持预置、在线和实时拉取合并",
    ],
    addedNodes: ["Online Latest Catalog"],
    addedTech: ["OpenRouter latest catalog feed", "Preset + custom dual-mode UX"],
  },
  {
    version: "v1.2.0",
    date: "2026-03-10",
    title: "实时模型发现能力",
    summary: "支持按请求拉取 Provider 最新模型，不再只依赖预置列表。",
    changed: [
      "新增 /api/v1/llm/discover-models 接口",
      "前端模型输入改为可输入 + 建议列表",
      "新增“拉取最新模型列表”按钮",
      "模型选择支持预置与实时拉取合并",
    ],
    addedNodes: ["Model Discovery"],
    addedTech: ["Provider /models API", "Dynamic model suggestion"],
  },
  {
    version: "v1.1.0",
    date: "2026-03-10",
    title: "请求级模型参数面板",
    summary: "前端可动态切换主流模型与 API 参数，后端按请求优先使用该配置。",
    changed: [
      "增加模型与 API 参数配置面板",
      "预置主流 Provider 和 Model 列表",
      "支持请求级 llm_config 覆盖默认配置",
      "LLM 调用失败自动回退规则评估",
    ],
    addedNodes: ["Runtime Model Config"],
    addedTech: ["OpenAI Compatible API", "Request-level LLM config override"],
  },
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
// 每次项目迭代，只需要更新本文件中的 `projectUpdates`, `agentNodes`, `techLayers`, `agentGraphNodes`, `agentGraphEdges`。
// 页面会自动把新增节点、技术栈、变更和画布关系可视化展示出来。
