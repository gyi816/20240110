import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";

const checkpoints = [
  "邮箱注册与安全登录",
  "团队空间创建与进入",
  "会议记录创建与导入",
  "会议到任务执行闭环",
  "周报与风险追踪输出",
];

export default async function HomePage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-10 px-6 py-12 md:px-10">
      <section className="overflow-hidden rounded-[32px] border border-[var(--border)] bg-[var(--card)] shadow-[0_20px_80px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="grid gap-10 px-8 py-10 md:grid-cols-[1.4fr_0.9fr] md:px-12 md:py-14">
          <div className="space-y-6">
            <span className="inline-flex rounded-full bg-teal-900/90 px-4 py-1 text-sm font-medium tracking-wide text-white">
              Module B Ready
            </span>
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
                MeetingFlow AI
              </p>
              <h1 className="max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
                把会议内容变成团队真正会执行的任务流
              </h1>
              <p className="max-w-2xl text-base leading-7 text-[var(--muted)] md:text-lg">
                第一版聚焦小团队会议执行闭环。当前已经完成基础骨架、登录与团队空间、会议录入与详情查看，
                并补上了结构化会议纪要生成、任务抽取、任务看板与周报页，已经形成从会议到执行汇总的完整第一版闭环。
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="rounded-full border border-[var(--border)] px-4 py-2">
                Next.js App Router
              </span>
              <span className="rounded-full border border-[var(--border)] px-4 py-2">
                TypeScript
              </span>
              <span className="rounded-full border border-[var(--border)] px-4 py-2">
                Tailwind CSS
              </span>
              <span className="rounded-full border border-[var(--border)] px-4 py-2">
                Prisma
              </span>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/auth"
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
              >
                进入登录与团队空间
              </Link>
              <span className="inline-flex items-center rounded-full border border-[var(--border)] px-4 py-3 text-sm text-[var(--muted)]">
                当前阶段可体验认证流程与团队首页骨架
              </span>
              <Link
                href="/meetings/new"
                className="inline-flex items-center rounded-full border border-[var(--border)] px-4 py-3 text-sm text-[var(--muted)] transition hover:border-slate-300 hover:text-slate-900"
              >
                直接进入会议录入
              </Link>
            </div>
          </div>

          <div className="rounded-[28px] bg-slate-950 px-6 py-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-teal-300">
              Execution Checklist
            </p>
            <div className="mt-6 space-y-4">
              {checkpoints.map((item, index) => (
                <div
                  key={item}
                  className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
                >
                  <span className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-teal-400/20 text-sm font-semibold text-teal-200">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-medium">{item}</p>
                    <p className="mt-1 text-sm text-slate-300">
                      {index === 0 && "后续模块会在此基础上继续扩展真实业务流程。"}
                      {index === 1 && "团队上下文已经接入，可承接会议和任务数据。"}
                      {index === 2 && "会议原文现已可录入、查看，并支持生成结构化纪要。"}
                      {index === 3 && "任务现已支持抽取、编辑、删除、切换状态。"}
                      {index === 4 && "周报页现已支持按时间范围生成、编辑并复制导出。"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
