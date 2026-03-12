# PM Agent V1

一个可落地的 `Idea Validation Agent`，用于快速判断想法是否值得进入 vibe coding 开发。

## V1 能力

- 输入一个想法，自动生成结构化评估结果（可落地性、价值、复杂度、风险）
- 给出明确结论：`build_now` / `narrow_scope` / `do_not_build`
- 输出 MVP 范围、技术风险和 3 天执行计划
- 记录历史想法，支持查看每条想法的评估详情
- 提供面试专用页面（`/interview`）用于可视化展示 Agent 节点、技术栈与版本更新
- 前端支持按请求切换模型与 API 参数（Provider、Model、Base URL、API Key、Temperature、Timeout）
  - 预置 Provider 已覆盖国际与国内主流：OpenAI、Anthropic、Gemini、xAI、Mistral、Cohere、Qwen、DeepSeek、Moonshot、智谱、千帆、混元、方舟、OpenRouter
  - Provider 与 Model 都支持“预置选择 + 自定义输入”双模式
  - 支持在线拉取最新 Provider/模型目录用于选择（公共目录源：OpenRouter）
  - 对非 OpenAI Compatible 官方接口会在前端给出“需要适配器/网关”提示

## 技术栈

- Frontend: Next.js + TypeScript
- Backend: FastAPI + SQLAlchemy + Pydantic
- Database: PostgreSQL
- Runtime: Docker Compose

## 目录结构

```text
.
├── backend
│   ├── app
│   │   ├── api
│   │   ├── services
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   ├── tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend
│   ├── app
│   ├── components
│   ├── lib
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml
```

## 一键启动

1. 在项目根目录执行：

```bash
docker compose up --build
```

2. 打开前端：

- `http://localhost:3000`
- 面试页面：`http://localhost:3000/interview`

3. 健康检查：

- `http://localhost:8000/health`

## 可选：启用 LLM 评估

默认会使用启发式评估引擎，无需 API Key 就能跑通。

如果要启用 OpenAI 评估，在根目录执行前设置环境变量：

```bash
export OPENAI_API_KEY=your_key
export OPENAI_MODEL=gpt-4.1-mini
docker compose up --build
```

## API 概览

- `POST /api/v1/ideas/validate`: 创建想法并生成评估
- `GET /api/v1/ideas`: 获取历史想法和最新评估
- `GET /api/v1/ideas/{idea_id}`: 获取想法详情与全部评估历史
- `POST /api/v1/llm/discover-models`: 按 `api_base_url + api_key` 拉取 Provider 最新模型列表
- `GET /api/v1/llm/latest-catalog`: 在线获取公开最新模型目录（当前来源：OpenRouter）

`POST /api/v1/ideas/validate` 现在支持可选字段 `llm_config`（请求级配置，不写入数据库）：

```json
{
  "llm_config": {
    "enabled": true,
    "provider": "openai",
    "api_base_url": "https://api.openai.com/v1",
    "api_key": "sk-***",
    "model": "gpt-4.1-mini",
    "temperature": 0.2,
    "timeout_seconds": 25
  }
}
```

说明：

- 当前后端使用 OpenAI Compatible `chat/completions` 协议
- 预置列表里部分 Provider 为“目录级支持”，若官方接口不兼容 OpenAI 协议，需要网关或适配层后再直连本后端
- 当 API 配置不可用或调用失败时，会自动回退到规则评估引擎

## 面试页面维护方式

- 右下角有 `面试专用页` 入口，点击可跳转到 `/interview`
- 后续每次项目更新时，只需要修改 `frontend/lib/interview-content.ts`：
  - 在 `projectUpdates` 新增版本变更记录
  - 在 `agentNodes` 补充新增节点
  - 在 `agentGraphNodes` 和 `agentGraphEdges` 更新画布节点与连线
  - 在 `techLayers` 补充新增技术栈
- 页面会自动把变更、节点和技术可视化展示

## 本地开发（不使用 Docker）

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
