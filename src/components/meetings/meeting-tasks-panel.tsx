"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";

type TaskOption = {
  label: string;
  value: "high" | "medium" | "low";
};

type StatusOption = {
  label: string;
  value: "todo" | "in_progress" | "done" | "blocked";
};

type TeamMemberOption = {
  id: string;
  name: string;
};

type MeetingTask = {
  aiGenerated: boolean;
  assignee: {
    id: string;
    name: string;
  } | null;
  assigneeId: string | null;
  assigneeStatus: "confirmed" | "pending";
  blockedReason: string | null;
  confidence: number | null;
  description: string | null;
  dueDate: string | null;
  dueDateStatus: "confirmed" | "pending";
  id: string;
  priority: "high" | "medium" | "low";
  status: "todo" | "in_progress" | "done" | "blocked";
  title: string;
  updatedAt: string;
};

type MeetingTasksPanelProps = {
  meetingId: string;
  members: TeamMemberOption[];
  tasks: MeetingTask[];
};

const PRIORITY_OPTIONS: TaskOption[] = [
  { label: "高", value: "high" },
  { label: "中", value: "medium" },
  { label: "低", value: "low" },
];

const STATUS_OPTIONS: StatusOption[] = [
  { label: "待办", value: "todo" },
  { label: "进行中", value: "in_progress" },
  { label: "已完成", value: "done" },
  { label: "阻塞", value: "blocked" },
];

type TaskEditorState = {
  assigneeId: string;
  blockedReason: string;
  description: string;
  dueDate: string;
  priority: MeetingTask["priority"];
  status: MeetingTask["status"];
  title: string;
};

function toDatetimeLocalValue(value: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  const timezoneOffset = date.getTimezoneOffset() * 60_000;

  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

function taskToEditorState(task: MeetingTask): TaskEditorState {
  return {
    assigneeId: task.assigneeId ?? "",
    blockedReason: task.blockedReason ?? "",
    description: task.description ?? "",
    dueDate: toDatetimeLocalValue(task.dueDate),
    priority: task.priority,
    status: task.status,
    title: task.title,
  };
}

function priorityLabel(value: MeetingTask["priority"]) {
  return PRIORITY_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function statusLabel(value: MeetingTask["status"]) {
  return STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function confidenceLabel(value: number | null) {
  if (typeof value !== "number") {
    return "待确认";
  }

  return `${Math.round(value * 100)}%`;
}

export function MeetingTasksPanel({ meetingId, members, tasks }: MeetingTasksPanelProps) {
  const router = useRouter();
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editor, setEditor] = useState<TaskEditorState | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  function openEditor(task: MeetingTask) {
    setEditingTaskId(task.id);
    setEditor(taskToEditorState(task));
    setError("");
    setSuccess("");
  }

  function updateEditor<K extends keyof TaskEditorState>(key: K, value: TaskEditorState[K]) {
    setEditor((current) =>
      current
        ? {
            ...current,
            [key]: value,
          }
        : current,
    );
  }

  function handleExtract() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch(`/api/meetings/${meetingId}/tasks/extract`, {
          method: "POST",
        });
        const data = await readJsonResponse<{ error?: string }>(response);

        if (!response.ok) {
          setError(data?.error ?? "任务抽取失败，请稍后重试。");
          return;
        }

        setEditingTaskId(null);
        setEditor(null);
        setSuccess("任务已抽取完成，可以继续人工修改。");
        router.refresh();
      } catch (requestError) {
        console.error("Extract tasks failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  function handleSave(taskId: string) {
    if (!editor) {
      return;
    }

    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch(`/api/tasks/${taskId}`, {
          body: JSON.stringify({
            assigneeId: editor.assigneeId || null,
            blockedReason: editor.blockedReason,
            description: editor.description,
            dueDate: editor.dueDate || null,
            priority: editor.priority,
            status: editor.status,
            title: editor.title,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "PATCH",
        });
        const data = await readJsonResponse<{ error?: string }>(response);

        if (!response.ok) {
          setError(data?.error ?? "任务保存失败，请稍后重试。");
          return;
        }

        setEditingTaskId(null);
        setEditor(null);
        setSuccess("任务已保存。");
        router.refresh();
      } catch (requestError) {
        console.error("Save task failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  function handleDelete(taskId: string) {
    setError("");
    setSuccess("");

    startTransition(async () => {
      try {
        const response = await fetch(`/api/tasks/${taskId}`, {
          method: "DELETE",
        });
        const data = await readJsonResponse<{ error?: string }>(response);

        if (!response.ok) {
          setError(data?.error ?? "任务删除失败，请稍后重试。");
          return;
        }

        if (editingTaskId === taskId) {
          setEditingTaskId(null);
          setEditor(null);
        }

        setSuccess("任务已删除。");
        router.refresh();
      } catch (requestError) {
        console.error("Delete task failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  return (
    <section className="rounded-[28px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
            AI Tasks
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">任务抽取与人工确认</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            当前模块会从会议原文和纪要中提取任务，并尝试识别负责人、截止时间、优先级和阻塞原因。所有结果都需要人工确认后再作为正式任务流使用。
          </p>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={handleExtract}
          className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? "处理中..." : tasks.length ? "重新抽取任务" : "抽取 AI 任务"}
        </button>
      </div>

      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
      {success ? <p className="mt-4 text-sm text-emerald-600">{success}</p> : null}

      <div className="mt-6 space-y-4">
        {tasks.length ? (
          tasks.map((task) => {
            const editingState = editingTaskId === task.id ? editor : null;

            return (
              <article
                key={task.id}
                className="rounded-3xl border border-slate-200 bg-slate-50/80 px-5 py-5"
              >
                {editingState ? (
                  <div className="space-y-4">
                    <label className="block space-y-2">
                      <span className="text-sm font-medium text-slate-700">任务标题</span>
                      <input
                        value={editingState.title}
                        onChange={(event) => updateEditor("title", event.target.value)}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                      />
                    </label>

                    <label className="block space-y-2">
                      <span className="text-sm font-medium text-slate-700">任务描述</span>
                      <textarea
                        value={editingState.description}
                        onChange={(event) => updateEditor("description", event.target.value)}
                        className="min-h-[104px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-700"
                      />
                    </label>

                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                      <label className="block space-y-2">
                        <span className="text-sm font-medium text-slate-700">负责人</span>
                        <select
                          value={editingState.assigneeId}
                          onChange={(event) => updateEditor("assigneeId", event.target.value)}
                          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                        >
                          <option value="">待确认</option>
                          {members.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium text-slate-700">截止时间</span>
                        <input
                          type="datetime-local"
                          value={editingState.dueDate}
                          onChange={(event) => updateEditor("dueDate", event.target.value)}
                          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                        />
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium text-slate-700">优先级</span>
                        <select
                          value={editingState.priority}
                          onChange={(event) =>
                            updateEditor("priority", event.target.value as TaskEditorState["priority"])
                          }
                          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                        >
                          {PRIORITY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium text-slate-700">状态</span>
                        <select
                          value={editingState.status}
                          onChange={(event) =>
                            updateEditor("status", event.target.value as TaskEditorState["status"])
                          }
                          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {editingState.status === "blocked" ? (
                      <label className="block space-y-2">
                        <span className="text-sm font-medium text-slate-700">阻塞原因</span>
                        <textarea
                          value={editingState.blockedReason}
                          onChange={(event) => updateEditor("blockedReason", event.target.value)}
                          className="min-h-[88px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-700"
                        />
                      </label>
                    ) : null}

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSave(task.id)}
                        className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        保存任务
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setEditingTaskId(null);
                          setEditor(null);
                        }}
                        className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">{task.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {task.description || "暂无描述"}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
                          {statusLabel(task.status)}
                        </span>
                        <span className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600">
                          优先级 {priorityLabel(task.priority)}
                        </span>
                        <span className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600">
                          置信度 {confidenceLabel(task.confidence)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                        <p className="font-medium text-slate-900">负责人</p>
                        <p className="mt-1">
                          {task.assignee?.name ?? "待确认"}
                          {task.assigneeStatus === "pending" ? " · 待确认" : ""}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                        <p className="font-medium text-slate-900">截止时间</p>
                        <p className="mt-1">
                          {task.dueDate
                            ? new Intl.DateTimeFormat("zh-CN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(task.dueDate))
                            : "待确认"}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                        <p className="font-medium text-slate-900">来源</p>
                        <p className="mt-1">{task.aiGenerated ? "AI 抽取" : "人工修订"}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                        <p className="font-medium text-slate-900">阻塞原因</p>
                        <p className="mt-1">{task.blockedReason || "无"}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => openEditor(task)}
                        className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        编辑任务
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(task.id)}
                        className="inline-flex items-center justify-center rounded-full border border-rose-200 px-4 py-2 text-sm text-rose-600 transition hover:border-rose-300 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        删除任务
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-6 text-sm leading-6 text-slate-600">
            当前还没有任务。建议先生成或确认会议纪要，再点击“抽取 AI 任务”开始进入任务管理流程。
          </div>
        )}
      </div>
    </section>
  );
}
