import Link from "next/link";

import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { TeamSetupCard } from "@/components/dashboard/team-setup-card";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";

const statCards = [
  {
    key: "meetings",
    label: "会议数",
  },
  {
    key: "tasks",
    label: "任务总数",
  },
  {
    key: "openTasks",
    label: "待推进任务",
  },
  {
    key: "blockedTasks",
    label: "阻塞任务",
  },
] as const;

export default async function DashboardPage() {
  const user = await requireCurrentUser();

  const membership = await prisma.teamMember.findFirst({
    where: {
      userId: user.id,
    },
    include: {
      team: {
        include: {
          _count: {
            select: {
              meetings: true,
              members: true,
              tasks: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  email: true,
                  id: true,
                  name: true,
                },
              },
            },
            orderBy: {
              joinedAt: "asc",
            },
          },
          meetings: {
            orderBy: {
              meetingDate: "desc",
            },
            select: {
              attendees: true,
              id: true,
              meetingDate: true,
              title: true,
            },
            take: 5,
          },
          tasks: {
            select: {
              status: true,
            },
          },
        },
      },
    },
  });

  if (!membership) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
              MeetingFlow AI
            </p>
            <h1 className="mt-3 text-4xl font-semibold text-slate-900">欢迎回来，{user.name}</h1>
          </div>
          <SignOutButton />
        </div>

        <TeamSetupCard />
      </main>
    );
  }

  const blockedTasks = membership.team.tasks.filter((task) => task.status === "blocked").length;
  const openTasks = membership.team.tasks.filter((task) => task.status !== "done").length;
  const stats = {
    blockedTasks,
    meetings: membership.team._count.meetings,
    openTasks,
    tasks: membership.team._count.tasks,
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="flex flex-col gap-6 rounded-[32px] border border-[var(--border)] bg-[var(--card)] px-8 py-8 shadow-[0_20px_80px_rgba(15,23,42,0.08)] backdrop-blur md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <span className="inline-flex rounded-full bg-teal-900/90 px-4 py-1 text-sm font-medium tracking-wide text-white">
              Team Dashboard
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
                {membership.team.name}
              </p>
              <h1 className="mt-3 text-4xl font-semibold text-slate-900">
                {user.name}，你的团队空间已经就绪
              </h1>
            </div>
            <p className="max-w-3xl text-base leading-7 text-slate-600">
              模块 B 已经接入会议录入流程。现在你可以从团队空间创建会议、保存原始记录，并在这里回看最近录入的会议。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/meetings/new"
              className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
            >
              新建会议
            </Link>
            <Link
              href="/tasks"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              任务看板
            </Link>
            <Link
              href="/reports"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              周报页
            </Link>
            <span className="rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600">
              当前身份：{membership.role}
            </span>
            <SignOutButton />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.key} className="rounded-3xl border border-[var(--border)] bg-white/80 px-5 py-5">
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-900">
                {stats[card.key]}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-[1fr_0.95fr]">
        <div className="rounded-[28px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-slate-900">团队成员</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
              {membership.team._count.members} 人
            </span>
          </div>
          <div className="mt-6 space-y-3">
            {membership.team.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-4"
              >
                <div>
                  <p className="font-medium text-slate-900">{member.user.name}</p>
                  <p className="text-sm text-slate-500">{member.user.email}</p>
                </div>
                <span className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-600">
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-[var(--border)] bg-slate-950 p-7 text-white shadow-[0_16px_48px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold">最近会议</h2>
            <Link
              href="/meetings/new"
              className="inline-flex items-center justify-center rounded-full border border-white/15 px-3 py-1.5 text-sm text-slate-200 transition hover:border-white/30 hover:text-white"
            >
              去录入
            </Link>
          </div>
          <div className="mt-6 space-y-4">
            {membership.team.meetings.length ? (
              membership.team.meetings.map((meeting) => {
                const attendeeCount = Array.isArray(meeting.attendees) ? meeting.attendees.length : 0;

                return (
                  <Link
                    key={meeting.id}
                    href={`/meetings/${meeting.id}`}
                    className="block rounded-2xl border border-white/10 bg-white/5 px-4 py-4 transition hover:border-white/20 hover:bg-white/10"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-white">{meeting.title}</p>
                        <p className="mt-1 text-sm text-slate-300">
                          {new Intl.DateTimeFormat("zh-CN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(meeting.meetingDate)}
                        </p>
                      </div>
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                        {attendeeCount} 人
                      </span>
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-6 text-sm leading-6 text-slate-300">
                还没有会议记录。你现在可以先创建一场会议，后续模块会直接基于这条会议数据继续生成 AI 纪要和任务。
              </div>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-300">
              Next Modules
            </p>
            <div className="mt-4 space-y-2 text-sm leading-6 text-slate-200">
              <p>1. 模块 C：会议纪要现已支持生成、编辑与保存。</p>
              <p>2. 模块 D：任务抽取与任务看板现已接入。</p>
              <p>3. 模块 E：下一步在周报页汇总当前任务状态。</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
