"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";

export function TeamSetupCard() {
  const router = useRouter();
  const [teamName, setTeamName] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <section className="rounded-[30px] border border-[var(--border)] bg-white/80 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
      <span className="inline-flex rounded-full bg-amber-100 px-4 py-1 text-sm font-medium text-amber-800">
        Team Setup
      </span>
      <h2 className="mt-5 text-3xl font-semibold text-slate-900">先创建一个团队空间</h2>
      <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
        模块 2 的目标是跑通“用户登录 -&gt; 进入团队空间”的闭环。先创建团队，后续模块会在这里继续接会议录入和任务看板。
      </p>

      <div className="mt-8 max-w-xl space-y-3">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">团队名称</span>
          <input
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
            placeholder="例如：Campus PM Squad"
          />
        </label>

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}

        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setError("");
            startTransition(async () => {
              try {
                const response = await fetch("/api/teams", {
                  body: JSON.stringify({ name: teamName }),
                  headers: {
                    "Content-Type": "application/json",
                  },
                  method: "POST",
                });

                const data = await readJsonResponse<{ error?: string }>(response);

                if (!response.ok) {
                  setError(data?.error ?? "团队创建失败。");
                  return;
                }

                router.refresh();
              } catch (error) {
                console.error("Team creation failed:", error);
                setError("请求失败，请确认服务正在运行后重试。");
              }
            });
          }}
          className="inline-flex items-center justify-center rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? "创建中..." : "创建团队并进入 Dashboard"}
        </button>
      </div>
    </section>
  );
}
