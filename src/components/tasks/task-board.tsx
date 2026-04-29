"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";

type BoardTask = {
  assignee: {
    id: string;
    name: string;
  } | null;
  assigneeId: string | null;
  blockedReason: string | null;
  dueDate: string | null;
  id: string;
  meeting: {
    id: string;
    title: string;
  };
  priority: "high" | "medium" | "low";
  status: "todo" | "in_progress" | "done" | "blocked";
  title: string;
};

type TaskBoardProps = {
  members: {
    id: string;
    name: string;
  }[];
  tasks: BoardTask[];
};

const STATUS_COLUMNS: Array<{
  key: BoardTask["status"];
  label: string;
}> = [
  { key: "todo", label: "待办" },
  { key: "in_progress", label: "进行中" },
  { key: "blocked", label: "阻塞" },
  { key: "done", label: "已完成" },
];

export function TaskBoard({ members, tasks }: TaskBoardProps) {
  const router = useRouter();
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (assigneeFilter && task.assigneeId !== assigneeFilter) {
        return false;
      }

      if (priorityFilter && task.priority !== priorityFilter) {
        return false;
      }

      return true;
    });
  }, [assigneeFilter, priorityFilter, tasks]);

  function updateTaskStatus(taskId: string, status: BoardTask["status"]) {
    setError("");

    startTransition(async () => {
      try {
        const task = tasks.find((item) => item.id === taskId);

        if (!task) {
          return;
        }

        const response = await fetch(`/api/tasks/${taskId}`, {
          body: JSON.stringify({
            assigneeId: task.assigneeId,
            blockedReason:
              status === "blocked"
                ? task.blockedReason || "任务状态改为 blocked，请补充阻塞原因。"
                : "",
            dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : null,
            priority: task.priority,
            status,
            title: task.title,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "PATCH",
        });
        const data = await readJsonResponse<{ error?: string }>(response);

        if (!response.ok) {
          setError(data?.error ?? "状态更新失败，请稍后重试。");
          return;
        }

        router.refresh();
      } catch (requestError) {
        console.error("Update task status failed:", requestError);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
              Task Board
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-slate-900">任务状态看板</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              这里用于跨会议查看团队任务，并支持按负责人、优先级筛选，以及直接切换任务状态。
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">负责人筛选</span>
              <select
                value={assigneeFilter}
                onChange={(event) => setAssigneeFilter(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
              >
                <option value="">全部负责人</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">优先级筛选</span>
              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
              >
                <option value="">全部优先级</option>
                <option value="high">高</option>
                <option value="medium">中</option>
                <option value="low">低</option>
              </select>
            </label>
          </div>
        </div>

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
      </section>

      <section className="grid gap-5 xl:grid-cols-4">
        {STATUS_COLUMNS.map((column) => {
          const tasksInColumn = filteredTasks.filter((task) => task.status === column.key);

          return (
            <div
              key={column.key}
              className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-[0_16px_48px_rgba(15,23,42,0.08)]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">{column.label}</h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                  {tasksInColumn.length}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {tasksInColumn.length ? (
                  tasksInColumn.map((task) => (
                    <article
                      key={task.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-slate-900">{task.title}</p>
                          <p className="mt-1 text-sm text-slate-500">{task.meeting.title}</p>
                        </div>
                        <span className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600">
                          {task.priority}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 text-sm text-slate-600">
                        <p>负责人：{task.assignee?.name ?? "待确认"}</p>
                        <p>
                          截止时间：
                          {task.dueDate
                            ? new Intl.DateTimeFormat("zh-CN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(task.dueDate))
                            : "待确认"}
                        </p>
                        <p>阻塞原因：{task.blockedReason || "无"}</p>
                      </div>

                      <select
                        value={task.status}
                        disabled={isPending}
                        onChange={(event) =>
                          updateTaskStatus(task.id, event.target.value as BoardTask["status"])
                        }
                        className="mt-4 w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {STATUS_COLUMNS.map((option) => (
                          <option key={option.key} value={option.key}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </article>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-sm leading-6 text-slate-500">
                    当前列没有符合筛选条件的任务。
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
