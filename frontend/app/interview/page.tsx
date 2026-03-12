import Link from "next/link";
import { ArrowLeft, Clock, Layers, HelpCircle, GitCommit, PlayCircle, Calendar } from "lucide-react";

import { AgentWorkflowGraph } from "../../components/agent-workflow-graph";
import {
  agentNodes,
  agentGraphEdges,
  agentGraphNodes,
  graphCanvas,
  interviewQuestions,
  projectPitch,
  projectUpdates,
  techLayers,
} from "../../lib/interview-content";

const currentNodes = agentNodes.filter((node) => node.status === "current");
const plannedNodes = agentNodes.filter((node) => node.status === "planned");

export default function InterviewPage() {
  return (
    <main className="h-screen bg-slate-50 text-slate-800 p-4 md:p-8 lg:p-12 overflow-y-auto w-full">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* --- Hero Section --- */}
        <header className="relative bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          <div className="p-8 md:p-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
              <div>
                <p className="inline-block px-3 py-1 mb-4 text-xs font-bold tracking-wider text-emerald-700 bg-emerald-50 rounded-full border border-emerald-100 uppercase">
                  Interview Mode
                </p>
                <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
                  PM Agent Architecture Handbook
                </h1>
                <p className="text-lg text-slate-600 max-w-3xl leading-relaxed">
                  {projectPitch}
                </p>
              </div>
              <div className="flex flex-col md:items-end gap-3 shrink-0">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-medium transition-colors shadow-sm active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                  返回主页面
                </Link>
                <span className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <PlayCircle className="w-3.5 h-3.5" />
                  基于 frontend/lib/interview-content.ts 渲染
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* --- Workflow Graph --- */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <GitCommit className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Agent 工作流画布</h2>
              <p className="text-sm text-slate-500 mt-1">当前为静态布局版，按真实执行链路可视化节点和边</p>
            </div>
          </div>
          <div className="overflow-x-auto pb-4 border border-slate-100 rounded-xl bg-slate-50/50 p-4">
            <div className="min-w-[800px] flex justify-center">
               <AgentWorkflowGraph width={graphCanvas.width} height={graphCanvas.height} nodes={agentGraphNodes} edges={agentGraphEdges} />
            </div>
          </div>
        </section>

        {/* --- Current Nodes & Planned Nodes --- */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <PlayCircle className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Agent 节点图 (运行中)</h2>
            </div>
            <div className="space-y-4">
              {currentNodes.map((node, index) => (
                <article key={node.id} className="p-5 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100/50 transition-colors">
                  <div className="flex items-start gap-4 mb-3">
                    <span className="shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm shadow-sm border border-emerald-200">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg mb-1">{node.name}</h3>
                      <p className="text-slate-600 text-sm leading-relaxed">{node.description}</p>
                    </div>
                  </div>
                  <div className="pl-12 flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-600">
                      阶段: <span className="text-slate-900">{node.stage}</span>
                    </span>
                    <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-600">
                      技术: <span className="text-indigo-600">{node.tech.join(" / ")}</span>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">后续规划节点</h2>
            </div>
            <div className="space-y-4">
              {plannedNodes.map((node) => (
                <article key={node.id} className="p-5 rounded-xl border border-slate-100 bg-white shadow-sm hover:shadow transition-shadow">
                  <div className="flex items-start gap-4 mb-3">
                    <span className="shrink-0 flex items-center justify-center px-2.5 h-8 rounded-lg bg-amber-100 text-amber-700 font-bold text-[10px] uppercase tracking-wider border border-amber-200">
                      Plan
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg mb-1">{node.name}</h3>
                      <p className="text-slate-600 text-sm leading-relaxed">{node.description}</p>
                    </div>
                  </div>
                  <div className="pl-14 flex flex-wrap gap-2">
                     <span className="px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-md text-xs font-medium text-slate-600">
                      阶段: {node.stage}
                    </span>
                    <span className="px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-md text-xs font-medium text-slate-600">
                      技术: {node.tech.join(" / ")}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* --- Tech Stack --- */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
          <div className="flex items-center gap-3 mb-8">
             <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">技术栈分层</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {techLayers.map((layer) => (
              <article key={layer.layer} className="p-6 rounded-xl border border-slate-100 bg-slate-50">
                <h3 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-3">{layer.layer}</h3>
                <p className="text-sm text-slate-500 mb-5 h-10">{layer.description}</p>
                <div className="flex flex-wrap gap-2">
                  {layer.items.map((item) => (
                    <span key={item} className="px-2.5 py-1 bg-white border border-slate-200 rounded-md shadow-sm text-xs font-semibold text-slate-700">
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* --- QA & Timeline --- */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
               <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                <HelpCircle className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">面试高频问答</h2>
            </div>
            <div className="space-y-3">
              {interviewQuestions.map((item, index) => (
                <details key={index} className="group bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                  <summary className="p-4 font-bold text-slate-800 cursor-pointer list-none flex justify-between items-center hover:bg-slate-100 transition-colors">
                    {item.question}
                    <span className="w-6 h-6 rounded-full bg-white flex shrink-0 items-center justify-center border border-slate-200 text-slate-400 group-open:-rotate-180 transition-transform ml-4">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                    </span>
                  </summary>
                  <div className="p-4 pt-0 text-slate-600 text-sm leading-relaxed border-t border-slate-100 bg-white">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
               <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                <Calendar className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">项目更新记录</h2>
            </div>
            <div className="relative border-l-2 border-slate-100 ml-4 space-y-8 pb-4 mt-4">
              {projectUpdates.map((update) => (
                <article key={update.version} className="relative pl-8">
                  <div className="absolute w-4 h-4 bg-white border-[3.5px] border-purple-500 rounded-full -left-[9px] top-1"></div>
                  <div className="flex items-center gap-3 mb-2">
                    <strong className="text-lg font-black text-slate-800">{update.version}</strong>
                    <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">{update.date}</span>
                  </div>
                  <h3 className="font-bold text-slate-700 mb-1">{update.title}</h3>
                  <p className="text-sm text-slate-600 mb-4">{update.summary}</p>
                  
                  {update.changed && update.changed.length > 0 && (
                    <div className="mb-4">
                       <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">本次变更</h4>
                       <ul className="space-y-1.5">
                         {update.changed.map((item, idx) => (
                           <li key={idx} className="text-sm text-slate-600 flex gap-2 leading-relaxed">
                             <span className="text-purple-400 mt-1 shrink-0">•</span>
                             <span>{item}</span>
                           </li>
                         ))}
                       </ul>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 mt-4">
                    {update.addedNodes && update.addedNodes.length > 0 && (
                      <div>
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">新增节点</h4>
                        <div className="flex flex-wrap gap-2">
                          {update.addedNodes.map((item) => (
                            <span key={item} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-md border border-emerald-100">
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {update.addedTech && update.addedTech.length > 0 && (
                      <div>
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">新增技术</h4>
                        <div className="flex flex-wrap gap-2">
                          {update.addedTech.map((item) => (
                            <span key={item} className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-md border border-blue-100">
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

      </div>
    </main>
  );
}
