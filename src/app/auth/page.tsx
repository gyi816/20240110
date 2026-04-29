import { redirect } from "next/navigation";

import { AuthPanel } from "@/components/auth/auth-panel";
import { getCurrentUser } from "@/lib/auth";

const highlights = [
  "邮箱密码注册与登录",
  "会话 Cookie 持久化",
  "团队空间创建入口",
  "Dashboard 基础团队视图",
];

export default async function AuthPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center gap-10 px-6 py-12 md:px-10">
      <section className="grid gap-8 md:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[30px] border border-[var(--border)] bg-slate-950 p-8 text-white shadow-[0_24px_80px_rgba(15,23,42,0.12)]">
          <span className="inline-flex rounded-full bg-white/10 px-4 py-1 text-sm font-medium text-teal-200">
            Module 2
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-tight">
            从用户身份进入团队空间，准备接会议执行闭环
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            这一版先把“能登录、能进入团队、能看到团队首页”跑通。后续模块会继续把会议录入、AI 纪要和任务抽取接到这个空间里。
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {highlights.map((item) => (
              <div key={item} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                <p className="text-sm font-medium text-slate-100">{item}</p>
              </div>
            ))}
          </div>
        </div>

        <AuthPanel />
      </section>
    </main>
  );
}
