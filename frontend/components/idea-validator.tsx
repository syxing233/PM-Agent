"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import { History, FileText, Settings, Play, CheckCircle, AlertTriangle, TrendingUp, Search, ChevronDown, ChevronRight, Check, X, Loader2 } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";

function cx(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

import {
  discoverModels,
  Evaluation,
  fetchLatestCatalog,
  IdeaCreatePayload,
  IdeaDetail,
  IdeaWithLatestEvaluation,
  LLMRuntimeConfigPayload,
  getIdea,
  listIdeas,
  validateIdea,
} from "../lib/api";
import { MODEL_PROVIDER_PRESETS, ModelProviderPreset, ProviderCategory } from "../lib/model-presets";

const verdictLabel: Record<Evaluation["verdict"], string> = {
  build_now: "建议立即做",
  narrow_scope: "建议收敛范围",
  do_not_build: "当前不建议做",
};

const DEFAULT_PROVIDER = MODEL_PROVIDER_PRESETS[0];
const CATEGORY_ORDER: ProviderCategory[] = ["International First-party APIs", "China First-party/Platform APIs"];
const CHINA_PROVIDER_IDS = new Set([
  "deepseek",
  "qwen",
  "moonshot",
  "zhipu",
  "baidu",
  "hunyuan",
  "tencent",
  "doubao",
  "volcengine",
  "qianfan",
]);

function classifyOnlineProviderCategory(providerId: string): ProviderCategory {
  const normalized = providerId.toLowerCase();
  return Array.from(CHINA_PROVIDER_IDS).some((id) => normalized.includes(id))
    ? "China First-party/Platform APIs"
    : "International First-party APIs";
}

export function IdeaValidator() {
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<IdeaWithLatestEvaluation[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<IdeaDetail | null>(null);
  const [onlineProviders, setOnlineProviders] = useState<ModelProviderPreset[]>([]);
  const [providerMode, setProviderMode] = useState<"preset" | "custom">("preset");
  const [modelMode, setModelMode] = useState<"preset" | "custom">("preset");
  const [customProviderName, setCustomProviderName] = useState("custom-provider");
  const [customProviderBaseUrl, setCustomProviderBaseUrl] = useState("https://api.openai.com/v1");
  const [runtimeModels, setRuntimeModels] = useState<string[]>([]);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isCatalogLoading, setIsCatalogLoading] = useState(false);
  
  // UI State
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const [form, setForm] = useState<IdeaCreatePayload>({
    title: "",
    description: "",
    target_user: "",
    problem_statement: "",
  });
  const [llmConfig, setLlmConfig] = useState<LLMRuntimeConfigPayload>({
    enabled: true,
    provider: DEFAULT_PROVIDER.id,
    api_base_url: DEFAULT_PROVIDER.apiBaseUrl,
    model: DEFAULT_PROVIDER.models[0],
    api_key: "",
    temperature: 0.2,
    timeout_seconds: 25,
  });

  useEffect(() => {
    void refreshIdeas();
  }, []);

  const providerCandidates = Array.from(
    new Map([...MODEL_PROVIDER_PRESETS, ...onlineProviders].map((provider) => [provider.id, provider])).values(),
  );
  const selectedProvider = providerCandidates.find((preset) => preset.id === llmConfig.provider) ?? DEFAULT_PROVIDER;
  const providerGroups = CATEGORY_ORDER.reduce<Record<ProviderCategory, ModelProviderPreset[]>>(
    (acc, category) => {
      acc[category] = providerCandidates.filter((provider) => provider.category === category);
      return acc;
    },
    {
      "International First-party APIs": [],
      "China First-party/Platform APIs": [],
    },
  );
  const providerCompatibilityHint =
    providerMode === "preset" && selectedProvider.runtimeSupport === "adapter_required"
      ? "当前 Provider 官方接口不是 OpenAI Compatible。要在本项目直连使用，请通过兼容网关或适配层。"
      : null;

  function handleProviderChange(providerId: string) {
    const preset = providerCandidates.find((item) => item.id === providerId) ?? DEFAULT_PROVIDER;
    setRuntimeModels([]);
    setLlmConfig((prev) => ({
      ...prev,
      provider: preset.id,
      api_base_url: preset.apiBaseUrl,
      model: preset.models[0],
    }));
  }

  async function handleFetchLatestCatalog() {
    setIsCatalogLoading(true);
    setError(null);
    try {
      const response = await fetchLatestCatalog();
      const dynamicProviders = response.providers.map((provider) => ({
        id: `online-${provider.id}`,
        label: `${provider.label} (Online Feed)`,
        category: provider.category ?? classifyOnlineProviderCategory(provider.id),
        apiBaseUrl: provider.api_base_url,
        runtimeSupport: provider.runtime_support ?? ("openai_compatible" as const),
        models: provider.models,
      }));
      setOnlineProviders(dynamicProviders);
      if (dynamicProviders.length > 0 && providerMode === "preset" && !llmConfig.provider) {
        const first = dynamicProviders[0];
        setLlmConfig((prev) => ({
          ...prev,
          provider: first.id,
          api_base_url: first.apiBaseUrl,
          model: first.models[0] || prev.model,
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "在线获取最新模型目录失败");
    } finally {
      setIsCatalogLoading(false);
    }
  }

  async function handleDiscoverModels() {
    const apiKey = llmConfig.api_key?.trim();
    const apiBaseUrl =
      providerMode === "custom" ? customProviderBaseUrl.trim() : llmConfig.api_base_url?.trim();
    if (!apiBaseUrl || !apiKey) {
      setError("请先填写 API Base URL 和 API Key，再拉取模型。");
      return;
    }

    setIsModelLoading(true);
    setError(null);
    try {
      const response = await discoverModels({
        api_base_url: apiBaseUrl,
        api_key: apiKey,
      });
      const fetchedModels = response.models.map((item) => item.id).filter(Boolean);
      setRuntimeModels(fetchedModels);
      if (fetchedModels.length > 0) {
        setLlmConfig((prev) => ({ ...prev, model: fetchedModels[0] }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "拉取模型失败");
    } finally {
      setIsModelLoading(false);
    }
  }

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
        llm_config: {
          enabled: Boolean(llmConfig.enabled),
          provider: providerMode === "custom" ? customProviderName.trim() || "custom-provider" : llmConfig.provider || undefined,
          api_base_url:
            providerMode === "custom"
              ? customProviderBaseUrl.trim() || undefined
              : llmConfig.api_base_url?.trim() || undefined,
          api_key: llmConfig.api_key?.trim() || undefined,
          model: llmConfig.model?.trim() || undefined,
          temperature: Number(llmConfig.temperature ?? 0.2),
          timeout_seconds: Number(llmConfig.timeout_seconds ?? 25),
        },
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
  const modelCandidates = Array.from(
    new Set([
      ...(providerMode === "custom" ? [] : selectedProvider.models || []),
      ...runtimeModels,
      llmConfig.model || "",
    ]),
  ).filter(Boolean);

  /* Reusable Classes */
  const InputStyle = "w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all shadow-sm";
  const LabelStyle = "block text-sm font-semibold text-slate-700 mb-1.5";

  return (
    <div className="flex h-full w-full overflow-hidden bg-slate-50 relative">
      <Link href="/interview" className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-5 py-3 rounded-full bg-slate-900 text-white font-medium shadow-lg hover:bg-slate-800 hover:shadow-xl hover:-translate-y-1 transition-all">
        ✨ 面试专用页
      </Link>

      {/* --- Column 1: History (Fixed Left) --- */}
      <aside className="w-72 flex flex-col bg-white border-r border-slate-200 shadow-[2px_0_8px_-2px_rgba(0,0,0,0.05)] z-20">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-600 font-bold tracking-tight text-lg">
            <div className="bg-emerald-100 p-1.5 rounded-lg">
              <Search className="w-5 h-5 text-emerald-600" />
            </div>
            <span>PM Agent</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-2">
            <History className="w-3.5 h-3.5" />
            历史想法
          </div>
          
          {ideas.length === 0 ? (
            <p className="text-sm text-slate-400 px-3 py-2 italic">还没有历史记录。</p>
          ) : null}

          {ideas.map((idea) => {
            const active = selectedIdea?.id === idea.id;
            return (
              <button
                key={idea.id}
                onClick={() => void handleSelectIdea(idea.id)}
                className={cx(
                  "w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-start gap-3 group outline-none",
                  active 
                    ? "bg-emerald-50 border border-emerald-100 shadow-sm"
                    : "hover:bg-slate-50 border border-transparent hover:border-slate-100 active:scale-[0.98]"
                )}
              >
                <div className={cx(
                  "mt-0.5 p-1 rounded-md transition-colors",
                  active ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400 group-hover:text-emerald-500"
                )}>
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className={cx(
                    "block text-sm font-semibold truncate",
                    active ? "text-emerald-900" : "text-slate-700"
                  )}>{idea.title}</span>
                  <span className={cx(
                    "block text-xs truncate mt-0.5",
                    active ? "text-emerald-600" : "text-slate-500"
                  )}>
                    {idea.latest_evaluation ? verdictLabel[idea.latest_evaluation.verdict] : "未评估"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* --- Column 2: Form & Actions (Fixed Middle) --- */}
      <section className="w-[420px] flex flex-col bg-slate-50/50 border-r border-slate-200 z-10 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="p-6 border-b border-slate-200 bg-white/50 backdrop-blur-xl">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-1">新的验证设想</h2>
          <p className="text-sm text-slate-500">输入您的想法以获取多维度的结构化评估报告。</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label className={LabelStyle}>想法标题</label>
              <input
                className={InputStyle}
                value={form.title}
                required
                minLength={4}
                maxLength={160}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="例如：AI 版产品经理协作 Agent"
              />
            </div>

            <div>
              <label className={LabelStyle}>想法描述</label>
              <textarea
                className={cx(InputStyle, "resize-y min-h-[120px]")}
                value={form.description}
                required
                minLength={20}
                maxLength={4000}
                rows={5}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="描述核心场景、用户动作与预期结果。"
              />
            </div>

            <div>
              <label className={LabelStyle}>目标用户 <span className="text-slate-400 font-normal">(可选)</span></label>
              <input
                className={InputStyle}
                value={form.target_user}
                maxLength={240}
                onChange={(event) => setForm((prev) => ({ ...prev, target_user: event.target.value }))}
                placeholder="例如：独立开发者 / 中小团队产品经理"
              />
            </div>

            <div>
              <label className={LabelStyle}>核心问题 <span className="text-slate-400 font-normal">(可选)</span></label>
              <input
                className={InputStyle}
                value={form.problem_statement}
                maxLength={600}
                onChange={(event) => setForm((prev) => ({ ...prev, problem_statement: event.target.value }))}
                placeholder="例如：想法多但无法快速判断投入价值"
              />
            </div>

            {/* Config Accordion */}
            <div className="mt-2 border border-slate-200 bg-white rounded-xl shadow-sm overflow-hidden transition-all">
              <button
                type="button"
                className="w-full flex items-center justify-between p-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                onClick={() => setIsConfigOpen(!isConfigOpen)}
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-slate-500" />
                  模型与 API 参数
                </div>
                {isConfigOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
              </button>
              
              <div className={cx("border-t border-slate-100 bg-slate-50/50", isConfigOpen ? "block" : "hidden")}>
                <div className="p-4 flex flex-col gap-4">
                   <label className="flex items-center justify-between cursor-pointer group">
                     <span className="text-sm font-medium text-slate-700">启用 LLM 评估</span>
                     <div className="relative">
                       <input
                         type="checkbox"
                         className="sr-only peer"
                         checked={Boolean(llmConfig.enabled)}
                         onChange={(event) => setLlmConfig((prev) => ({ ...prev, enabled: event.target.checked }))}
                       />
                       <div className="w-10 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                     </div>
                   </label>

                  <div>
                    <label className={cx(LabelStyle, "text-xs")}>Provider 模式</label>
                    <div className="relative">
                      <select
                        className={cx(InputStyle, "appearance-none pr-8 bg-white")}
                        value={providerMode}
                        onChange={(event) => setProviderMode(event.target.value as "preset" | "custom")}
                        disabled={!llmConfig.enabled}
                      >
                        <option value="preset">预置/在线目录</option>
                        <option value="custom">自定义</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  {providerMode === "preset" ? (
                    <div>
                      <label className={cx(LabelStyle, "text-xs")}>Provider</label>
                      <div className="relative">
                        <select
                          className={cx(InputStyle, "appearance-none pr-8 bg-white")}
                          value={llmConfig.provider}
                          onChange={(event) => handleProviderChange(event.target.value)}
                          disabled={!llmConfig.enabled}
                        >
                          {CATEGORY_ORDER.map((category) => {
                            const items = providerGroups[category];
                            if (items.length === 0) return null;
                            return (
                              <optgroup key={category} label={category}>
                                {items.map((provider) => (
                                  <option key={provider.id} value={provider.id}>
                                    {provider.label}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                        <ChevronDown className="absolute right-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className={cx(LabelStyle, "text-xs")}>自定义 Provider</label>
                        <input
                          className={InputStyle}
                          value={customProviderName}
                          onChange={(event) => setCustomProviderName(event.target.value)}
                          placeholder="my-provider"
                          disabled={!llmConfig.enabled}
                        />
                      </div>
                      <div>
                        <label className={cx(LabelStyle, "text-xs")}>Base URL</label>
                        <input
                          className={InputStyle}
                          value={customProviderBaseUrl}
                          onChange={(event) => setCustomProviderBaseUrl(event.target.value)}
                          placeholder="https://your-provider.com/v1"
                          disabled={!llmConfig.enabled}
                        />
                      </div>
                    </>
                  )}

                  {providerCompatibilityHint && (
                    <div className="flex gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-800 text-xs">
                       <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                       <p>{providerCompatibilityHint}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    className="w-full text-xs font-medium py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 active:scale-95 transition-all shadow-sm flex items-center justify-center gap-2"
                    onClick={() => void handleFetchLatestCatalog()}
                    disabled={!llmConfig.enabled || isCatalogLoading}
                  >
                    {isCatalogLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    {isCatalogLoading ? "更新中..." : "在线匹配最新模型目录"}
                  </button>
                  
                  <div className="h-px bg-slate-200 -mx-4 my-1"></div>

                  <div>
                    <label className={cx(LabelStyle, "text-xs")}>Model 模式</label>
                    <div className="relative">
                      <select
                        className={cx(InputStyle, "appearance-none pr-8 bg-white")}
                        value={modelMode}
                        onChange={(event) => setModelMode(event.target.value as "preset" | "custom")}
                        disabled={!llmConfig.enabled}
                      >
                        <option value="preset">选择模式</option>
                        <option value="custom">自定义输入</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  {modelMode === "preset" ? (
                    <div>
                       <label className={cx(LabelStyle, "text-xs")}>Model</label>
                       <div className="relative">
                         <select
                           className={cx(InputStyle, "appearance-none pr-8 bg-white")}
                           value={llmConfig.model}
                           onChange={(event) => setLlmConfig((prev) => ({ ...prev, model: event.target.value }))}
                           disabled={!llmConfig.enabled}
                         >
                           {modelCandidates.map((model) => (
                             <option key={model} value={model}>
                               {model}
                             </option>
                           ))}
                         </select>
                         <ChevronDown className="absolute right-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                       </div>
                    </div>
                  ) : (
                    <div>
                      <label className={cx(LabelStyle, "text-xs")}>自定义 Model</label>
                      <input
                        className={InputStyle}
                        value={llmConfig.model}
                        onChange={(event) => setLlmConfig((prev) => ({ ...prev, model: event.target.value }))}
                        disabled={!llmConfig.enabled}
                        placeholder="输入任意模型 ID"
                      />
                    </div>
                  )}

                  {providerMode === "preset" ? (
                    <div>
                       <label className={cx(LabelStyle, "text-xs")}>API Base URL</label>
                        <input
                          className={InputStyle}
                          value={llmConfig.api_base_url}
                          onChange={(event) => setLlmConfig((prev) => ({ ...prev, api_base_url: event.target.value }))}
                          placeholder="https://api.openai.com/v1"
                          disabled={!llmConfig.enabled}
                        />
                    </div>
                  ) : null}

                  <div>
                    <label className={cx(LabelStyle, "text-xs")}>API Key (仅前端本地使用)</label>
                    <input
                      className={InputStyle}
                      type="password"
                      value={llmConfig.api_key}
                      onChange={(event) => setLlmConfig((prev) => ({ ...prev, api_key: event.target.value }))}
                      placeholder="sk-..."
                      disabled={!llmConfig.enabled}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={cx(LabelStyle, "text-xs")}>Temperature</label>
                      <input
                        className={InputStyle}
                        type="number"
                        step={0.1}
                        min={0}
                        max={2}
                        value={llmConfig.temperature}
                        onChange={(event) =>
                          setLlmConfig((prev) => ({ ...prev, temperature: Number(event.target.value || 0.2) }))
                        }
                        disabled={!llmConfig.enabled}
                      />
                    </div>
                    <div>
                       <label className={cx(LabelStyle, "text-xs")}>Timeout (s)</label>
                        <input
                          className={InputStyle}
                          type="number"
                          min={5}
                          max={120}
                          value={llmConfig.timeout_seconds}
                          onChange={(event) =>
                            setLlmConfig((prev) => ({ ...prev, timeout_seconds: Number(event.target.value || 25) }))
                          }
                          disabled={!llmConfig.enabled}
                        />
                    </div>
                  </div>

                   <button
                    type="button"
                    className="w-full text-xs font-medium py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 active:scale-95 transition-all shadow-sm flex items-center justify-center gap-2"
                    onClick={() => void handleDiscoverModels()}
                    disabled={!llmConfig.enabled || isModelLoading}
                  >
                    {isModelLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    {isModelLoading ? "拉取中..." : "在线拉取模型列表"}
                  </button>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      说明：当前仅支持 OpenAI Compatible 接口，API Key 每次仅缓存在前端本地，不会写入数据库保存。
                    </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading || isPending}
                className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white rounded-xl font-bold shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:bg-emerald-500 disabled:active:scale-100 disabled:shadow-none"
              >
                {(isLoading || isPending) ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    智能评估中...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current" />
                    验证商业价值
                  </>
                )}
              </button>
            </div>
          </form>

          {error ? (
             <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm flex gap-3 shadow-sm">
               <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
               <p>{error}</p>
             </div>
          ) : null}
        </div>
      </section>

      {/* --- Column 3: Canvas / Results (Flexible Right) --- */}
      <section className="flex-1 flex flex-col min-w-0 bg-white z-0">
        <div className="flex-1 overflow-y-auto p-8 lg:p-12">
          {latestEvaluation ? (
            <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
              <header className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-8 pb-6 border-b border-slate-100">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-snug mb-2">
                    {selectedIdea?.title}
                  </h2>
                  <div className="flex items-center gap-3">
                    <span
                      className={cx(
                        "inline-flexitems-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border",
                        latestEvaluation.verdict === "build_now"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : latestEvaluation.verdict === "narrow_scope"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      )}
                    >
                      {latestEvaluation.verdict === "build_now" && <CheckCircle className="w-3.5 h-3.5 mr-1" />}
                      {latestEvaluation.verdict === "narrow_scope" && <TrendingUp className="w-3.5 h-3.5 mr-1" />}
                      {latestEvaluation.verdict === "do_not_build" && <X className="w-3.5 h-3.5 mr-1" />}
                      {verdictLabel[latestEvaluation.verdict]}
                    </span>
                  </div>
                </div>
              </header>

              <p className="text-lg text-slate-600 leading-relaxed mb-10 font-medium">
                {latestEvaluation.summary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                <ScoreBar label="可落地性 (Feasibility)" value={latestEvaluation.feasibility_score} colorClass="bg-emerald-500" bgClass="bg-emerald-100" />
                <ScoreBar label="价值信号 (Value)" value={latestEvaluation.value_score} colorClass="bg-blue-500" bgClass="bg-blue-100" />
                <ScoreBar label="复杂度 (Complexity)" value={latestEvaluation.complexity_score} colorClass="bg-amber-500" bgClass="bg-amber-100" />
                <ScoreBar label="风险估计 (Risk)" value={latestEvaluation.risk_score} colorClass="bg-red-500" bgClass="bg-red-100" />
              </div>

              <div className="space-y-8">
                <section className="bg-slate-50 border border-slate-100 rounded-2xl p-6 lg:p-8">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-lg">
                      <Check className="w-5 h-5" />
                    </div>
                    建议 MVP 范围
                  </h3>
                  <ul className="space-y-3">
                    {latestEvaluation.mvp_scope.map((item, idx) => (
                      <li key={idx} className="flex gap-3 text-slate-600 leading-relaxed">
                        <span className="text-indigo-400 mt-1 shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="bg-slate-50 border border-slate-100 rounded-2xl p-6 lg:p-8">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-rose-100 text-rose-600 rounded-lg">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    主要技术风险
                  </h3>
                  <div className="space-y-4">
                    {latestEvaluation.technical_risks.map((risk, idx) => (
                      <div key={idx} className="p-4 bg-white border border-slate-100 rounded-xl shadow-sm">
                        <div className="flex items-center gap-2 mb-2">
                           <span className="font-bold text-slate-800">{risk.title}</span>
                           <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-100 uppercase tracking-widest">{risk.impact}</span>
                        </div>
                        <p className="text-sm text-slate-600">{risk.mitigation}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-slate-50 border border-slate-100 rounded-2xl p-6 lg:p-8">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg">
                      <Play className="w-5 h-5" />
                    </div>
                    3天执行计划
                  </h3>
                  <div className="relative border-l-2 border-slate-200 ml-3 md:ml-4 space-y-6 pb-2 mt-6">
                    {latestEvaluation.execution_plan.map((step) => (
                      <div key={`${step.day}-${step.goal}`} className="relative pl-6">
                        <div className="absolute w-3 h-3 bg-white border-2 border-emerald-500 rounded-full -left-[7.5px] top-1.5"></div>
                        <h4 className="font-bold text-slate-800 text-sm mb-1 uppercase tracking-wide text-emerald-600">Day {step.day}</h4>
                        <p className="text-slate-600">{step.goal}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          ) : (isLoading || isPending) ? (
            <div className="h-full flex flex-col items-center justify-center opacity-70 max-w-2xl mx-auto space-y-8 animate-pulse">
               <div className="w-full h-8 bg-slate-200 rounded-lg"></div>
               <div className="w-3/4 h-6 bg-slate-200 rounded-lg"></div>
               
               <div className="w-full grid grid-cols-2 gap-6 mt-8">
                 <div className="h-24 bg-slate-200 rounded-2xl"></div>
                 <div className="h-24 bg-slate-200 rounded-2xl"></div>
                 <div className="h-24 bg-slate-200 rounded-2xl"></div>
                 <div className="h-24 bg-slate-200 rounded-2xl"></div>
               </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 mb-6 rounded-full bg-slate-100 flex items-center justify-center">
                 <Search className="w-10 h-10 text-slate-300" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">等待验证中</h2>
              <p className="text-slate-500 max-w-md">填写左侧表单并提交后，这里将会展示多维度的结构化评估报告。</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function ScoreBar({ label, value, colorClass, bgClass }: { label: string; value: number; colorClass: string; bgClass: string; }) {
  // Add a slight delay to the animation so it feels organic when the component mounts
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
      <div className="flex justify-between items-end mb-3">
        <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">{label}</span>
        <strong className="text-3xl font-black text-slate-800 leading-none">{value}</strong>
      </div>
      <div className={cx("h-2.5 w-full rounded-full overflow-hidden", bgClass)}>
        <div 
          className={cx("h-full rounded-full transition-all duration-1000 ease-out", colorClass)}
          style={{ width: mounted ? `${value}%` : '0%' }}
        />
      </div>
    </div>
  );
}
