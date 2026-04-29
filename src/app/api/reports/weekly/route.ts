import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

export async function GET() {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const membership = await prisma.teamMember.findFirst({
    where: {
      userId: session.userId,
    },
    select: {
      teamId: true,
    },
  });

  if (!membership) {
    return NextResponse.json({ error: "请先加入或创建团队。" }, { status: 409 });
  }

  const reports = await prisma.weeklyReport.findMany({
    where: {
      teamId: membership.teamId,
    },
    include: {
      generator: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json({ reports }, { status: 200 });
}
