import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";
import { generateWeeklyReport } from "@/lib/weekly-report";

type GenerateWeeklyReportBody = {
  weekEnd?: string;
  weekStart?: string;
};

export async function POST(request: Request) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const body = (await request.json()) as GenerateWeeklyReportBody;

  if (!body.weekStart || !body.weekEnd) {
    return NextResponse.json({ error: "请先选择周报时间范围。" }, { status: 400 });
  }

  const weekStart = new Date(body.weekStart);
  const weekEnd = new Date(body.weekEnd);

  if (Number.isNaN(weekStart.getTime()) || Number.isNaN(weekEnd.getTime())) {
    return NextResponse.json({ error: "周报时间格式不正确。" }, { status: 400 });
  }

  if (weekStart > weekEnd) {
    return NextResponse.json({ error: "开始时间不能晚于结束时间。" }, { status: 400 });
  }

  const membership = await prisma.teamMember.findFirst({
    where: {
      userId: session.userId,
    },
    include: {
      team: {
        include: {
          tasks: {
            include: {
              assignee: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!membership) {
    return NextResponse.json({ error: "请先加入或创建团队。" }, { status: 409 });
  }

  const content = generateWeeklyReport({
    tasks: membership.team.tasks.map((task) => ({
      assigneeName: task.assignee?.name ?? null,
      blockedReason: task.blockedReason,
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status,
      title: task.title,
      updatedAt: task.updatedAt,
    })),
    teamName: membership.team.name,
    weekEnd,
    weekStart,
  });

  const report = await prisma.weeklyReport.create({
    data: {
      content,
      generatedBy: session.userId,
      teamId: membership.team.id,
      weekEnd,
      weekStart,
    },
    include: {
      generator: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return NextResponse.json({ report }, { status: 201 });
}
