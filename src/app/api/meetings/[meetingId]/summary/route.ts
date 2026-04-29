import { NextResponse } from "next/server";

import { generateMeetingSummary, normalizeMeetingSummary } from "@/lib/meeting-summary";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

type SummaryRouteProps = {
  params: Promise<{
    meetingId: string;
  }>;
};

type UpdateMeetingSummaryBody = {
  summary?: unknown;
};

async function getAuthorizedMeeting(meetingId: string, userId: string) {
  return prisma.meeting.findFirst({
    where: {
      id: meetingId,
      team: {
        members: {
          some: {
            userId,
          },
        },
      },
    },
  });
}

export async function POST(_request: Request, { params }: SummaryRouteProps) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const { meetingId } = await params;
  const meeting = await getAuthorizedMeeting(meetingId, session.userId);

  if (!meeting) {
    return NextResponse.json({ error: "未找到当前会议。" }, { status: 404 });
  }

  const summary = generateMeetingSummary({
    meetingDate: meeting.meetingDate,
    rawContent: meeting.rawContent,
    title: meeting.title,
  });

  await prisma.meeting.update({
    where: {
      id: meeting.id,
    },
    data: {
      summaryContent: summary,
    },
  });

  return NextResponse.json({ summary }, { status: 200 });
}

export async function PATCH(request: Request, { params }: SummaryRouteProps) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const { meetingId } = await params;
  const meeting = await getAuthorizedMeeting(meetingId, session.userId);

  if (!meeting) {
    return NextResponse.json({ error: "未找到当前会议。" }, { status: 404 });
  }

  const body = (await request.json()) as UpdateMeetingSummaryBody;
  const summary = normalizeMeetingSummary(body.summary);

  if (!summary) {
    return NextResponse.json({ error: "纪要格式不正确。" }, { status: 400 });
  }

  await prisma.meeting.update({
    where: {
      id: meeting.id,
    },
    data: {
      summaryContent: {
        ...summary,
        generatedAt: new Date().toISOString(),
      },
    },
  });

  return NextResponse.json(
    {
      summary: {
        ...summary,
        generatedAt: new Date().toISOString(),
      },
    },
    { status: 200 },
  );
}
