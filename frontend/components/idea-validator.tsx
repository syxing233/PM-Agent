"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";

import {
  Evaluation,
  IdeaCreatePayload,
  IdeaDetail,
  IdeaWithLatestEvaluation,
  getIdea,
  listIdeas,
  validateIdea,
} from "../lib/api";

const verdictLabel: Record<Evaluation["verdict"], string> = {
  build_now: "建议立即做",
  narrow_scope: "建议收敛范围",
  do_not_build: "当前不建议做",
};

export function IdeaValidator() {
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<IdeaWithLatestEvaluation[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<IdeaDetail | null>(null);
  const [form, setForm] = useState<IdeaCreatePayload>({
    title: "",
    description: "",
    target_user: "",
    problem_statement: "",
  });

  useEffect(() => {
    void refreshIdeas();
  }, []);

  async function refreshIdeas() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listIdeas();
      setIdeas(data);
      if (data.length > 0 && !selectedIdea) {
        await handleSelectIdea(data[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载历史想法失败");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const payload: IdeaCreatePayload = {
        title: form.title.trim(),
        description: form.description.trim(),
        target_user: form.target_user?.trim() || undefined,
        problem_statement: form.problem_statement?.trim() || undefined,
      };
      const result = await validateIdea(payload);
      await refreshIdeas();
      await handleSelectIdea(result.idea.id);
      startTransition(() => {
        setForm({
          title: "",
          description: "",
          target_user: form.target_user,
          problem_statement: form.problem_statement,
        });
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "评估失败");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSelectIdea(id: string) {
    setError(null);
    try {
      const detail = await getIdea(id);
      setSelectedIdea(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载想法详情失败");
    }
  }

  const latestEvaluation = selectedIdea?.evaluations?.[0];

  return (
    <>
      <main className="page-shell">
        <section className="panel input-panel">
          <h1>PM Agent V1</h1>
          <p className="panel-subtitle">输入一个想法，得到可落地性、价值与技术风险的结构化判断。</p>

          <form onSubmit={handleSubmit} className="form-grid">
            <label>
              <span>想法标题</span>
              <input
                value={form.title}
                required
                minLength={4}
                maxLength={160}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="例如：AI 版产品经理协作 Agent"
              />
            </label>

            <label>
              <span>想法描述</span>
              <textarea
                value={form.description}
                required
                minLength={20}
                maxLength={4000}
                rows={6}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="描述核心场景、用户动作与预期结果。"
              />
            </label>

            <label>
              <span>目标用户（可选）</span>
              <input
                value={form.target_user}
                maxLength={240}
                onChange={(event) => setForm((prev) => ({ ...prev, target_user: event.target.value }))}
                placeholder="例如：独立开发者 / 中小团队产品经理"
              />
            </label>

            <label>
              <span>核心问题（可选）</span>
              <input
                value={form.problem_statement}
                maxLength={600}
                onChange={(event) => setForm((prev) => ({ ...prev, problem_statement: event.target.value }))}
                placeholder="例如：想法多但无法快速判断投入价值"
              />
            </label>

            <button type="submit" disabled={isLoading || isPending}>
              {isLoading || isPending ? "评估中..." : "开始验证"}
            </button>
          </form>

          {error ? <p className="error-box">{error}</p> : null}
        </section>

        <section className="panel report-panel">
          {latestEvaluation ? (
            <>
              <header className="report-header">
                <h2>{selectedIdea?.title}</h2>
                <span className={`verdict-tag ${latestEvaluation.verdict}`}>{verdictLabel[latestEvaluation.verdict]}</span>
              </header>

              <p className="summary">{latestEvaluation.summary}</p>

              <div className="score-grid">
                <ScoreCard label="可落地性" value={latestEvaluation.feasibility_score} />
                <ScoreCard label="价值信号" value={latestEvaluation.value_score} />
                <ScoreCard label="复杂度" value={latestEvaluation.complexity_score} />
                <ScoreCard label="风险" value={latestEvaluation.risk_score} />
              </div>

              <section className="block">
                <h3>MVP 范围</h3>
                <ul>
                  {latestEvaluation.mvp_scope.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="block">
                <h3>主要技术风险</h3>
                <ul>
                  {latestEvaluation.technical_risks.map((risk) => (
                    <li key={risk.title}>
                      <strong>{risk.title}</strong>（{risk.impact}）: {risk.mitigation}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="block">
                <h3>执行计划</h3>
                <ul>
                  {latestEvaluation.execution_plan.map((step) => (
                    <li key={`${step.day}-${step.goal}`}>
                      Day {step.day}: {step.goal}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <div className="empty-state">
              <h2>暂无评估报告</h2>
              <p>提交第一个想法后，右侧会显示结构化验证结果。</p>
            </div>
          )}
        </section>

        <aside className="panel history-panel">
          <h2>历史想法</h2>
          {ideas.length === 0 ? <p>还没有历史记录。</p> : null}
          <ul className="history-list">
            {ideas.map((idea) => {
              const active = selectedIdea?.id === idea.id;
              return (
                <li key={idea.id}>
                  <button className={active ? "history-item active" : "history-item"} onClick={() => void handleSelectIdea(idea.id)}>
                    <span className="history-title">{idea.title}</span>
                    <span className="history-meta">
                      {idea.latest_evaluation ? verdictLabel[idea.latest_evaluation.verdict] : "未评估"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </main>

      <a href="/interview" className="interview-fab">
        面试专用页
      </a>
    </>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="score-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
