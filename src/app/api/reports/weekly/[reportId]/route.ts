import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

type WeeklyReportRouteProps = {
  params: Promise<{
    reportId: string;
  }>;
};

type UpdateWeeklyReportBody = {
  content?: string;
};

async function getAuthorizedReport(reportId: string, userId: string) {
  return prisma.weeklyReport.findFirst({
    where: {
      id: reportId,
      team: {
        members: {
          some: {
            userId,
          },
        },
      },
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
}

export async function PATCH(request: Request, { params }: WeeklyReportRouteProps) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const { reportId } = await params;
  const report = await getAuthorizedReport(reportId, session.userId);

  if (!report) {
    return NextResponse.json({ error: "未找到当前周报。" }, { status: 404 });
  }

  const body = (await request.json()) as UpdateWeeklyReportBody;
  const content = body.content?.trim();

  if (!content) {
    return NextResponse.json({ error: "周报内容不能为空。" }, { status: 400 });
  }

  const updatedReport = await prisma.weeklyReport.update({
    where: {
      id: report.id,
    },
    data: {
      content,
      generatedBy: session.userId,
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

  return NextResponse.json({ report: updatedReport }, { status: 200 });
}
