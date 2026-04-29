import Link from "next/link";

import { MeetingCreateForm } from "@/components/meetings/meeting-create-form";
import { requireCurrentUser } from "@/lib/auth";
import { getCurrentMembership } from "@/lib/team";

export default async function NewMeetingPage() {
  await requireCurrentUser();
  const membership = await getCurrentMembership();

  if (!membership) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-6 py-12 md:px-10">
        <section className="rounded-[30px] border border-[var(--border)] bg-white/80 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
          <span className="inline-flex rounded-full bg-amber-100 px-4 py-1 text-sm font-medium text-amber-800">
            Team Required
          </span>
          <h1 className="mt-5 text-3xl font-semibold text-slate-900">先创建团队空间，再录入会议</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            会议数据需要挂在团队名下，后续纪要、任务和周报也都会复用这层上下文。
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center justify-center rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
          >
            返回 Dashboard 创建团队
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-6 py-12 md:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
            MeetingFlow AI
          </p>
          <h1 className="mt-3 text-4xl font-semibold text-slate-900">会议记录创建与导入</h1>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
        >
          返回 Dashboard
        </Link>
      </div>

      <MeetingCreateForm teamName={membership.team.name} />
    </main>
  );
}
