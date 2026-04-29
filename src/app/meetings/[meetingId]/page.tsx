import Link from "next/link";
import { notFound } from "next/navigation";

import { MeetingSummaryPanel } from "@/components/meetings/meeting-summary-panel";
import { MeetingTasksPanel } from "@/components/meetings/meeting-tasks-panel";
import { requireCurrentUser } from "@/lib/auth";
import { normalizeMeetingSummary } from "@/lib/meeting-summary";
import { prisma } from "@/lib/prisma";

type MeetingDetailPageProps = {
  params: Promise<{
    meetingId: string;
  }>;
};

function formatMeetingDate(value: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function MeetingDetailPage({ params }: MeetingDetailPageProps) {
  const user = await requireCurrentUser();
  const { meetingId } = await params;

  const meeting = await prisma.meeting.findFirst({
    where: {
      id: meetingId,
      team: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
    },
    include: {
      creator: {
        select: {
          name: true,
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
        },
      },
    },
  });

  if (!meeting) {
    notFound();
  }

  const attendees = Array.isArray(meeting.attendees) ? meeting.attendees.map((item) => String(item)) : [];
  const summary = normalizeMeetingSummary(meeting.summaryContent);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[32px] border border-[var(--border)] bg-[var(--card)] px-8 py-8 shadow-[0_20px_80px_rgba(15,23,42,0.08)] backdrop-blur md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <span className="inline-flex rounded-full bg-teal-900/90 px-4 py-1 text-sm font-medium tracking-wide text-white">
              Meeting Detail
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
                {meeting.team.name}
              </p>
              <h1 className="mt-3 text-4xl font-semibold text-slate-900">{meeting.title}</h1>
            </div>
            <p className="max-w-3xl text-base leading-7 text-slate-600">
              当前详情页已经承接会议原文、AI 纪要和任务抽取。你可以继续在这里生成任务、人工修改字段，并进入任务看板统一管理状态。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/tasks"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              查看任务看板
            </Link>
            <Link
              href="/meetings/new"
              className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
            >
              再创建一场会议
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              返回 Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-3xl border border-[var(--border)] bg-white/80 px-5 py-5">
            <p className="text-sm font-medium text-slate-500">会议时间</p>
            <p className="mt-3 text-lg font-semibold text-slate-900">{formatMeetingDate(meeting.meetingDate)}</p>
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-white/80 px-5 py-5">
            <p className="text-sm font-medium text-slate-500">录入人</p>
            <p className="mt-3 text-lg font-semibold text-slate-900">{meeting.creator.name}</p>
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-white/80 px-5 py-5">
            <p className="text-sm font-medium text-slate-500">参会人数</p>
            <p className="mt-3 text-lg font-semibold text-slate-900">{attendees.length}</p>
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-white/80 px-5 py-5">
            <p className="text-sm font-medium text-slate-500">任务数</p>
            <p className="mt-3 text-lg font-semibold text-slate-900">
              {meeting.tasks.length}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[28px] border border-[var(--border)] bg-white/80 p-7 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-slate-900">参会人</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
              {attendees.length} 人
            </span>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {attendees.map((attendee, index) => (
              <span
                key={`${index}-${attendee}`}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700"
              >
                {attendee}
              </span>
            ))}
          </div>

          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 p-5">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">
              Next Up
            </p>
            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <p>模块 D：现在已支持抽取任务、编辑任务与切换状态。</p>
              <p>模块 E：下一步会基于当前任务状态生成周报。</p>
            </div>
          </div>
        </div>

        <div className="rounded-[28px] border border-[var(--border)] bg-slate-950 p-7 text-white shadow-[0_16px_48px_rgba(15,23,42,0.12)]">
          <h2 className="text-2xl font-semibold">会议原始内容</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            当前保留的是你录入的原始文本，后续 AI 生成都会基于它进行。
          </p>
          <pre className="mt-6 overflow-x-auto whitespace-pre-wrap rounded-3xl border border-white/10 bg-white/5 px-5 py-5 text-sm leading-7 text-slate-100">
            {meeting.rawContent}
          </pre>
        </div>
      </section>

      <MeetingSummaryPanel
        key={`${meeting.id}-${summary?.generatedAt ?? "empty"}`}
        initialSummary={summary}
        meetingId={meeting.id}
      />
      <MeetingTasksPanel
        key={`${meeting.id}-${meeting.tasks.map((task) => `${task.id}:${task.updatedAt.toISOString()}`).join("|")}`}
        meetingId={meeting.id}
        members={meeting.team.members.map((member) => ({
          id: member.user.id,
          name: member.user.name,
        }))}
        tasks={meeting.tasks.map((task) => ({
          aiGenerated: task.aiGenerated,
          assignee: task.assignee,
          assigneeId: task.assigneeId,
          assigneeStatus: task.assigneeStatus,
          blockedReason: task.blockedReason,
          confidence: task.confidence,
          description: task.description,
          dueDate: task.dueDate ? task.dueDate.toISOString() : null,
          dueDateStatus: task.dueDateStatus,
          id: task.id,
          priority: task.priority,
          status: task.status,
          title: task.title,
          updatedAt: task.updatedAt.toISOString(),
        }))}
      />
    </main>
  );
}
