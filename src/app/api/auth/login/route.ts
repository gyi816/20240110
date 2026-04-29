import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { applySessionCookie, createSessionToken } from "@/lib/session";

type LoginBody = {
  email?: string;
  password?: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as LoginBody;
  const email = body.email?.trim().toLowerCase();
  const password = body.password?.trim();

  if (!email || !password) {
    return NextResponse.json({ error: "邮箱和密码不能为空。" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return NextResponse.json({ error: "账号不存在，请先注册。" }, { status: 404 });
  }

  const isValid = await verifyPassword(password, user.passwordHash);

  if (!isValid) {
    return NextResponse.json({ error: "密码错误，请重试。" }, { status: 401 });
  }

  const response = NextResponse.json({
    user: {
      email: user.email,
      id: user.id,
      name: user.name,
    },
  });

  return applySessionCookie(response, createSessionToken(user.id, user.email));
}
