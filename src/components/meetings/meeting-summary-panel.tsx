"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";
import type { MeetingSummary } from "@/lib/meeting-summary";

type MeetingSummaryPanelProps = {
  initialSummary: MeetingSummary | null;
  meetingId: string;
};

type SummaryFormState = {
  actionItemsOverview: string;
  decisions: string;
  openQuestions: string;
  risks: string;
  topic: string;
};

function arrayToTextareaValue(items: string[]) {
  return items.join("\n");
}

function textareaValueToArray(value: string) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function summaryToFormState(summary: MeetingSummary | null): SummaryFormState {
  return {
    actionItemsOverview: arrayToTextareaValue(summary?.actionItemsOverview ?? []),
    decisions: arrayToTextareaValue(summary?.decisions ?? []),
    openQuestions: arrayToTextareaValue(summary?.openQuestions ?? []),
    risks: arrayToTextareaValue(summary?.risks ?? []),
    topic: summary?.topic ?? "",
  };
}

export function MeetingSummaryPanel({ initialSummary, meetingId }: MeetingSummaryPanelProps) {
  const router = useRouter();
  const [summary, setSummary] = useState<MeetingSummary | null>(initialSummary);
  const [form, setForm] = useState<SummaryFormState>(() => summaryToFormState(initialSummary));
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof SummaryFormState>(key: K, value: SummaryFormState[K]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function buildSummaryPayload(): MeetingSummary {
    return {
      actionItemsOverview: textareaValueToArray(form.actionItemsOverview),
      decisions: textareaValueToArray(form.decisions),
      generatedAt: summary?.generatedAt ?? new Date().toISOString(),
      openQuestions: textareaValueToArray(form.openQuestions),
      risks: textareaValueToArray(form.risks),
      source: "heuristic",
      topic: form.topic.trim(),
    };
  }

  function handleGenerate() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch(`/api/meetings/${meetingId}/summary`, {
          method: "POST",
        });
        const data = await readJsonResponse<{ error?: string; summary?: MeetingSummary }>(response);

        if (!response.ok || !data?.summary) {
          setError(data?.error ?? "纪要生成失败，请稍后重试。");
          return;
        }

        setSummary(data.summary);
        setForm(summaryToFormState(data.summary));
        setSuccess("纪要已生成，可以继续人工修改。");
        router.refresh();
      } catch (requestError) {
        console.error("Generate summary failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  function handleSave() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const payload = buildSummaryPayload();

        if (!payload.topic) {
          setError("会议主题不能为空。");
          return;
        }

        const response = await fetch(`/api/meetings/${meetingId}/summary`, {
          body: JSON.stringify({
            summary: payload,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "PATCH",
        });
        const data = await readJsonResponse<{ error?: string; summary?: MeetingSummary }>(response);

        if (!response.ok || !data?.summary) {
          setError(data?.error ?? "纪要保存失败，请稍后重试。");
          return;
        }

        setSummary(data.summary);
        setForm(summaryToFormState(data.summary));
        setSuccess("纪要已保存。");
        router.refresh();
      } catch (requestError) {
        console.error("Save summary failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  const hasSummary = Boolean(summary);
  const generatedAtLabel = summary
    ? new Intl.DateTimeFormat("zh-CN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(summary.generatedAt))
    : "";

  return (
    <section className="rounded-[28px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
            AI Summary
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">结构化会议纪要</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            当前模块支持基于会议原文生成结构化纪要，并允许你在页面内直接人工校正，后续任务抽取会继续复用这份结果。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={handleGenerate}
            className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? "处理中..." : hasSummary ? "重新生成纪要" : "生成 AI 纪要"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleSave}
            className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-70"
          >
            保存人工修改
          </button>
        </div>
      </div>

      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
      {success ? <p className="mt-4 text-sm text-emerald-600">{success}</p> : null}

      <div className="mt-6 grid gap-5">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">会议主题</span>
          <input
            value={form.topic}
            onChange={(event) => updateField("topic", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
            placeholder="例如：产品周会 / 项目推进会"
          />
        </label>

        <div className="grid gap-5 md:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">核心结论</span>
            <textarea
              value={form.decisions}
              onChange={(event) => updateField("decisions", event.target.value)}
              className="min-h-[160px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-700"
              placeholder={"每行一条\n例如：确认本周先完成首页原型"}
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">待办事项概览</span>
            <textarea
              value={form.actionItemsOverview}
              onChange={(event) => updateField("actionItemsOverview", event.target.value)}
              className="min-h-[160px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-700"
              placeholder={"每行一条\n例如：本周完成数据库联调"}
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">风险与阻塞项</span>
            <textarea
              value={form.risks}
              onChange={(event) => updateField("risks", event.target.value)}
              className="min-h-[160px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-700"
              placeholder={"每行一条\n例如：接口联调时间仍不确定"}
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">待确认问题</span>
            <textarea
              value={form.openQuestions}
              onChange={(event) => updateField("openQuestions", event.target.value)}
              className="min-h-[160px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-700"
              placeholder={"每行一条\n例如：负责人是否需要再确认一轮"}
            />
          </label>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-sm leading-6 text-slate-600">
        {hasSummary ? (
          <p>最近一次生成时间：{generatedAtLabel}</p>
        ) : (
          <p>当前还没有纪要，点击“生成 AI 纪要”后会基于会议原文自动填充上述结构化内容。</p>
        )}
      </div>
    </section>
  );
}
