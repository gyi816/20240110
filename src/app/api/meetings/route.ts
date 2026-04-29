import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

type CreateMeetingBody = {
  attendees?: string[] | string;
  meetingDate?: string;
  rawContent?: string;
  title?: string;
};

function normalizeAttendees(input: CreateMeetingBody["attendees"]) {
  if (Array.isArray(input)) {
    return input.map((item) => item.trim()).filter(Boolean);
  }

  if (typeof input === "string") {
    return input
      .split(/\r?\n|,|，/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

export async function POST(request: Request) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const body = (await request.json()) as CreateMeetingBody;
  const title = body.title?.trim();
  const rawContent = body.rawContent?.trim();
  const attendees = normalizeAttendees(body.attendees);

  if (!title) {
    return NextResponse.json({ error: "会议标题不能为空。" }, { status: 400 });
  }

  if (!body.meetingDate) {
    return NextResponse.json({ error: "请选择会议时间。" }, { status: 400 });
  }

  const meetingDate = new Date(body.meetingDate);

  if (Number.isNaN(meetingDate.getTime())) {
    return NextResponse.json({ error: "会议时间格式不正确。" }, { status: 400 });
  }

  if (!attendees.length) {
    return NextResponse.json({ error: "请至少填写一位参会人。" }, { status: 400 });
  }

  if (!rawContent) {
    return NextResponse.json({ error: "会议原文不能为空。" }, { status: 400 });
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

  const meeting = await prisma.meeting.create({
    data: {
      attendees,
      createdBy: session.userId,
      meetingDate,
      rawContent,
      teamId: membership.teamId,
      title,
    },
    select: {
      id: true,
      meetingDate: true,
      title: true,
    },
  });

  return NextResponse.json({ meeting }, { status: 201 });
}
