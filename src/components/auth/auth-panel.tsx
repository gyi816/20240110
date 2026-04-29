"use client";

import { useState, useTransition } from "react";

import { readJsonResponse } from "@/lib/http";

type AuthMode = "login" | "register";

const initialRegisterForm = {
  email: "",
  name: "",
  password: "",
};

const initialLoginForm = {
  email: "",
  password: "",
};

export function AuthPanel() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);

  function handleSubmit() {
    setError("");

    startTransition(async () => {
      try {
        const body = mode === "login" ? loginForm : registerForm;
        const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
        const response = await fetch(endpoint, {
          body: JSON.stringify(body),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        });

        const data = await readJsonResponse<{ error?: string }>(response);

        if (!response.ok) {
          setError(data?.error ?? "提交失败，请稍后重试。");
          return;
        }

        window.location.assign("/dashboard");
      } catch (error) {
        console.error("Auth request failed:", error);
        setError("请求失败，请确认服务正在运行后重试。");
      }
    });
  }

  return (
    <div className="rounded-[30px] border border-[var(--border)] bg-white/80 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-8">
      <div className="inline-flex rounded-full bg-slate-100 p-1">
        {(["login", "register"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setMode(item);
              setError("");
            }}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              mode === item ? "bg-slate-950 text-white" : "text-slate-600"
            }`}
          >
            {item === "login" ? "登录" : "注册"}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {mode === "register" ? (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">姓名</span>
              <input
                value={registerForm.name}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, name: event.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                placeholder="输入你的姓名"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">邮箱</span>
              <input
                value={registerForm.email}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, email: event.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                placeholder="team@example.com"
                type="email"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">密码</span>
              <input
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((current) => ({ ...current, password: event.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                placeholder="至少 8 位"
                type="password"
              />
            </label>
          </>
        ) : (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">邮箱</span>
              <input
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm((current) => ({ ...current, email: event.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                placeholder="team@example.com"
                type="email"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">密码</span>
              <input
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((current) => ({ ...current, password: event.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-teal-700"
                placeholder="输入你的密码"
                type="password"
              />
            </label>
          </>
        )}
      </div>

      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

      <button
        type="button"
        disabled={isPending}
        onClick={handleSubmit}
        className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? "提交中..." : mode === "login" ? "登录并进入团队空间" : "注册并创建团队空间"}
      </button>
    </div>
  );
}
