import Link from "next/link";

import { TaskBoard } from "@/components/tasks/task-board";
import { requireCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TasksPage() {
  const user = await requireCurrentUser();
  const membership = await prisma.teamMember.findFirst({
    where: {
      userId: user.id,
    },
    include: {
      team: {
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          tasks: {
            include: {
              assignee: {
                select: {
                  id: true,
                  name: true,
                },
              },
              meeting: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
            orderBy: [
              {
                status: "asc",
              },
              {
                updatedAt: "desc",
              },
            ],
          },
        },
      },
    },
  });

  if (!membership) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-6 py-12 md:px-10">
        <section className="rounded-[30px] border border-[var(--border)] bg-white/80 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
          <h1 className="text-3xl font-semibold text-slate-900">请先创建团队空间</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            任务看板依赖团队上下文。你可以先回到 Dashboard 创建团队，再继续进入任务管理。
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center justify-center rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
          >
            返回 Dashboard
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[32px] border border-[var(--border)] bg-[var(--card)] px-8 py-8 shadow-[0_20px_80px_rgba(15,23,42,0.08)] backdrop-blur md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
              {membership.team.name}
            </p>
            <h1 className="mt-3 text-4xl font-semibold text-slate-900">任务看板</h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
              这里会聚合当前团队的全部任务，支持按负责人和优先级筛选，并直接切换任务状态。
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              返回 Dashboard
            </Link>
            <Link
              href="/reports"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              周报页
            </Link>
            <Link
              href="/meetings/new"
              className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
            >
              新建会议
            </Link>
          </div>
        </div>
      </section>

      <TaskBoard
        members={membership.team.members.map((member) => ({
          id: member.user.id,
          name: member.user.name,
        }))}
        tasks={membership.team.tasks.map((task) => ({
          assignee: task.assignee,
          assigneeId: task.assigneeId,
          blockedReason: task.blockedReason,
          dueDate: task.dueDate ? task.dueDate.toISOString() : null,
          id: task.id,
          meeting: task.meeting,
          priority: task.priority,
          status: task.status,
          title: task.title,
        }))}
      />
    </main>
  );
}
