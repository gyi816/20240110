import { NextResponse } from "next/server";

import { normalizeMeetingSummary } from "@/lib/meeting-summary";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";
import { extractTasksFromMeeting } from "@/lib/task-extraction";

type ExtractTasksRouteProps = {
  params: Promise<{
    meetingId: string;
  }>;
};

export async function POST(_request: Request, { params }: ExtractTasksRouteProps) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const { meetingId } = await params;
  const meeting = await prisma.meeting.findFirst({
    where: {
      id: meetingId,
      team: {
        members: {
          some: {
            userId: session.userId,
          },
        },
      },
    },
    include: {
      team: {
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!meeting) {
    return NextResponse.json({ error: "未找到当前会议。" }, { status: 404 });
  }

  const extractedTasks = extractTasksFromMeeting({
    meetingDate: meeting.meetingDate,
    rawContent: meeting.rawContent,
    summary: normalizeMeetingSummary(meeting.summaryContent),
    teamMembers: meeting.team.members.map((member) => ({
      id: member.user.id,
      name: member.user.name,
    })),
  });

  await prisma.$transaction(async (tx) => {
    await tx.task.deleteMany({
      where: {
        aiGenerated: true,
        meetingId: meeting.id,
      },
    });

    if (extractedTasks.length > 0) {
      await tx.task.createMany({
        data: extractedTasks.map((task) => ({
          ...task,
          meetingId: meeting.id,
          teamId: meeting.teamId,
        })),
      });
    }
  });

  const tasks = await prisma.task.findMany({
    where: {
      meetingId: meeting.id,
    },
    include: {
      assignee: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: [
      {
        createdAt: "asc",
      },
      {
        updatedAt: "desc",
      },
    ],
  });

  return NextResponse.json({ tasks }, { status: 200 });
}
