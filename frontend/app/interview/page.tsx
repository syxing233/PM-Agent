import Link from "next/link";

import {
  agentNodes,
  interviewQuestions,
  projectPitch,
  projectUpdates,
  techLayers,
} from "../../lib/interview-content";

const currentNodes = agentNodes.filter((node) => node.status === "current");
const plannedNodes = agentNodes.filter((node) => node.status === "planned");

export default function InterviewPage() {
  return (
    <main className="interview-shell">
      <header className="interview-hero">
        <p className="eyebrow">Interview Mode</p>
        <h1>PM Agent Architecture Handbook</h1>
        <p>{projectPitch}</p>
        <div className="hero-actions">
          <Link href="/" className="ghost-link">
            返回主页面
          </Link>
          <span className="hint-text">每次迭代只需更新 `frontend/lib/interview-content.ts`</span>
        </div>
      </header>

      <section className="interview-panel">
        <h2>Agent 节点图（当前运行）</h2>
        <div className="node-flow">
          {currentNodes.map((node, index) => (
            <article className="node-card current" key={node.id}>
              <div className="node-head">
                <span>{index + 1}</span>
                <strong>{node.name}</strong>
              </div>
              <p>{node.description}</p>
              <p className="node-meta">
                <b>阶段:</b> {node.stage}
              </p>
              <p className="node-meta">
                <b>技术:</b> {node.tech.join(" / ")}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="interview-panel">
        <h2>后续规划节点</h2>
        <div className="planned-grid">
          {plannedNodes.map((node) => (
            <article className="node-card planned" key={node.id}>
              <div className="node-head">
                <span>Plan</span>
                <strong>{node.name}</strong>
              </div>
              <p>{node.description}</p>
              <p className="node-meta">
                <b>阶段:</b> {node.stage}
              </p>
              <p className="node-meta">
                <b>技术:</b> {node.tech.join(" / ")}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="interview-panel">
        <h2>技术栈分层</h2>
        <div className="stack-grid">
          {techLayers.map((layer) => (
            <article className="stack-card" key={layer.layer}>
              <h3>{layer.layer}</h3>
              <p>{layer.description}</p>
              <div className="chip-row">
                {layer.items.map((item) => (
                  <span className="chip" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="interview-panel">
        <h2>面试高频问答</h2>
        <div className="qa-list">
          {interviewQuestions.map((item) => (
            <details key={item.question} className="qa-item">
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="interview-panel">
        <h2>项目更新记录（可视化）</h2>
        <div className="timeline">
          {projectUpdates.map((update) => (
            <article className="timeline-item" key={update.version}>
              <div className="timeline-version">
                <strong>{update.version}</strong>
                <span>{update.date}</span>
              </div>
              <h3>{update.title}</h3>
              <p>{update.summary}</p>
              <h4>本次变更</h4>
              <ul>
                {update.changed.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <h4>新增节点</h4>
              <div className="chip-row">
                {update.addedNodes.map((item) => (
                  <span className="chip accent" key={item}>
                    {item}
                  </span>
                ))}
              </div>
              <h4>新增技术</h4>
              <div className="chip-row">
                {update.addedTech.map((item) => (
                  <span className="chip" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
