"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";

type WeeklyReportItem = {
  content: string;
  createdAt: string;
  generator: {
    id: string;
    name: string;
  };
  id: string;
  weekEnd: string;
  weekStart: string;
};

type WeeklyReportPanelProps = {
  initialReports: WeeklyReportItem[];
};

function toDateInputValue(value: string) {
  return value.slice(0, 10);
}

function getCurrentWeekRange() {
  const now = new Date();
  const currentDay = now.getDay();
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + mondayOffset);
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  return {
    weekEnd: weekEnd.toISOString(),
    weekStart: weekStart.toISOString(),
  };
}

function formatRangeLabel(report: WeeklyReportItem) {
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
  }).format(new Date(report.weekStart)) + " - " +
    new Intl.DateTimeFormat("zh-CN", {
      dateStyle: "medium",
    }).format(new Date(report.weekEnd));
}

export function WeeklyReportPanel({ initialReports }: WeeklyReportPanelProps) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const defaultRange = useMemo(() => getCurrentWeekRange(), []);
  const [weekStart, setWeekStart] = useState(
    initialReports[0]?.weekStart ? toDateInputValue(initialReports[0].weekStart) : toDateInputValue(defaultRange.weekStart),
  );
  const [weekEnd, setWeekEnd] = useState(
    initialReports[0]?.weekEnd ? toDateInputValue(initialReports[0].weekEnd) : toDateInputValue(defaultRange.weekEnd),
  );
  const [selectedReportId, setSelectedReportId] = useState<string | null>(initialReports[0]?.id ?? null);
  const [content, setContent] = useState(initialReports[0]?.content ?? "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectedReport = reports.find((report) => report.id === selectedReportId) ?? null;

  function hydrateSelectedReport(report: WeeklyReportItem) {
    setSelectedReportId(report.id);
    setWeekStart(toDateInputValue(report.weekStart));
    setWeekEnd(toDateInputValue(report.weekEnd));
    setContent(report.content);
  }

  function handleGenerate() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch("/api/reports/weekly/generate", {
          body: JSON.stringify({
            weekEnd: `${weekEnd}T23:59:59.999Z`,
            weekStart: `${weekStart}T00:00:00.000Z`,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        });
        const data = await readJsonResponse<{ error?: string; report?: WeeklyReportItem }>(response);

        if (!response.ok || !data?.report) {
          setError(data?.error ?? "周报生成失败，请稍后重试。");
          return;
        }

        const nextReports = [data.report, ...reports.filter((report) => report.id !== data.report?.id)];
        setReports(nextReports);
        hydrateSelectedReport(data.report);
        setSuccess("周报已生成，可以继续人工修改。");
        router.refresh();
      } catch (requestError) {
        console.error("Generate weekly report failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  function handleSave() {
    if (!selectedReportId) {
      setError("请先生成一份周报。");
      return;
    }

    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch(`/api/reports/weekly/${selectedReportId}`, {
          body: JSON.stringify({
            content,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "PATCH",
        });
        const data = await readJsonResponse<{ error?: string; report?: WeeklyReportItem }>(response);

        if (!response.ok || !data?.report) {
          setError(data?.error ?? "周报保存失败，请稍后重试。");
          return;
        }

        setReports((current) =>
          current.map((report) => (report.id === data.report?.id ? data.report : report)),
        );
        hydrateSelectedReport(data.report);
        setSuccess("周报已保存。");
        router.refresh();
      } catch (requestError) {
        console.error("Save weekly report failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  async function handleCopy() {
    setError("");
    setSuccess("");

    try {
      await navigator.clipboard.writeText(content);
      setSuccess("周报内容已复制到剪贴板。");
    } catch (copyError) {
      console.error("Copy weekly report failed:", copyError);
      setError("复制失败，请手动复制内容。");
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="rounded-[28px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
          Weekly Reports
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-slate-900">生成团队周报</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          选择时间范围后可一键生成周报，后续可继续人工修改并复制导出。
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">开始日期</span>
            <input
              type="date"
              value={weekStart}
              onChange={(event) => setWeekStart(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">结束日期</span>
            <input
              type="date"
              value={weekEnd}
              onChange={(event) => setWeekEnd(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={handleGenerate}
            className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? "处理中..." : "一键生成周报"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleSave}
            className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-70"
          >
            保存修改
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            复制导出
          </button>
        </div>

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
        {success ? <p className="mt-4 text-sm text-emerald-600">{success}</p> : null}

        <div className="mt-8">
          <h3 className="text-lg font-semibold text-slate-900">历史周报</h3>
          <div className="mt-4 space-y-3">
            {reports.length ? (
              reports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => hydrateSelectedReport(report)}
                  className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                    selectedReportId === report.id
                      ? "border-teal-700 bg-teal-50/70"
                      : "border-slate-200 bg-slate-50/80 hover:border-slate-300"
                  }`}
                >
                  <p className="font-medium text-slate-900">{formatRangeLabel(report)}</p>
                  <p className="mt-1 text-sm text-slate-500">生成者：{report.generator.name}</p>
                </button>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-sm leading-6 text-slate-500">
                当前还没有历史周报，先生成第一份即可。
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[var(--border)] bg-slate-950 p-7 text-white shadow-[0_16px_48px_rgba(15,23,42,0.12)]">
        <h2 className="text-2xl font-semibold">周报内容</h2>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          当前周报基于任务状态自动生成，你可以继续按团队真实表达习惯做人工修订。
        </p>
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="mt-6 min-h-[560px] w-full rounded-3xl border border-white/10 bg-white/5 px-5 py-5 text-sm leading-7 text-slate-100 outline-none transition focus:border-teal-300"
          placeholder="生成后周报内容会出现在这里。"
        />
        {selectedReport ? (
          <p className="mt-4 text-sm text-slate-300">
            当前查看周期：{formatRangeLabel(selectedReport)}
          </p>
        ) : null}
      </section>
    </div>
  );
}
