"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setError("");
          startTransition(async () => {
            try {
              const response = await fetch("/api/auth/logout", {
                method: "POST",
              });

              if (!response.ok) {
                setError("退出失败，请稍后重试。");
                return;
              }

              router.push("/auth");
              router.refresh();
            } catch (fetchError) {
              console.error("Sign out failed:", fetchError);
              setError("请求失败，请确认服务正在运行后重试。");
            }
          });
        }}
        className="inline-flex items-center rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? "退出中..." : "退出登录"}
      </button>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
    </div>
  );
}
