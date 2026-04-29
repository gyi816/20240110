"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";

type MeetingCreateFormProps = {
  teamName: string;
};

const initialForm = {
  attendees: "",
  meetingDate: "",
  rawContent: "",
  title: "",
};

function getDefaultMeetingDate() {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60_000;

  return new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

export function MeetingCreateForm({ teamName }: MeetingCreateFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    ...initialForm,
    meetingDate: getDefaultMeetingDate(),
  });
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleSubmit() {
    setError("");

    startTransition(async () => {
      try {
        const response = await fetch("/api/meetings", {
          body: JSON.stringify(form),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        });

        const data = await readJsonResponse<{
          error?: string;
          meeting?: { id: string };
        }>(response);

        if (!response.ok) {
          setError(data?.error ?? "会议创建失败，请稍后重试。");
          return;
        }

        if (!data?.meeting?.id) {
          setError("会议创建成功，但未返回详情页地址。");
          return;
        }

        router.push(`/meetings/${data.meeting.id}`);
        router.refresh();
      } catch (error) {
        console.error("Meeting creation failed:", error);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  return (
    <section className="rounded-[30px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-cyan-100 px-4 py-1 text-sm font-medium text-cyan-800">
            Meeting Import
          </span>
          <h2 className="mt-5 text-3xl font-semibold text-slate-900">新建一场会议</h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            先把会议元信息和原始记录录进去。模块 B 先支持 Markdown / 纯文本，后续模块会在这条数据上继续生成 AI
            纪要和任务结果。
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
          <p className="font-medium text-slate-900">所属团队</p>
          <p className="mt-1">{teamName}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">会议标题</span>
          <input
            value={form.title}
            onChange={(event) => updateField("title", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
            placeholder="例如：产品周会 / 毕设推进会"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">会议时间</span>
          <input
            value={form.meetingDate}
            onChange={(event) => updateField("meetingDate", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
            type="datetime-local"
          />
        </label>
      </div>

      <label className="mt-5 block space-y-2">
        <span className="text-sm font-medium text-slate-700">参会人</span>
        <textarea
          value={form.attendees}
          onChange={(event) => updateField("attendees", event.target.value)}
          className="min-h-[108px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
          placeholder={"每行一位，或用逗号分隔\n例如：马超\n李明\n王婷"}
        />
      </label>

      <label className="mt-5 block space-y-2">
        <span className="text-sm font-medium text-slate-700">会议原始内容</span>
        <textarea
          value={form.rawContent}
          onChange={(event) => updateField("rawContent", event.target.value)}
          className="min-h-[260px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-mono text-sm leading-6 outline-none transition focus:border-teal-700"
          placeholder={"支持 Markdown / 纯文本\n\n例如：\n- 这周要完成首页交互稿\n- 下周前确认数据库表设计"}
        />
      </label>

      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={handleSubmit}
          className="inline-flex items-center justify-center rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? "创建中..." : "保存会议并进入详情页"}
        </button>
        <span className="rounded-full border border-[var(--border)] px-4 py-3 text-sm text-slate-500">
          创建后将保留原文，作为后续 AI 纪要和任务抽取的输入源
        </span>
      </div>
    </section>
  );
}
