import { NextResponse } from "next/server";
import type { TaskPriority, TaskStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

type TaskRouteProps = {
  params: Promise<{
    taskId: string;
  }>;
};

type UpdateTaskBody = {
  assigneeId?: string | null;
  blockedReason?: string | null;
  description?: string | null;
  dueDate?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  title?: string;
};

const TASK_PRIORITIES: TaskPriority[] = ["high", "medium", "low"];
const TASK_STATUSES: TaskStatus[] = ["todo", "in_progress", "done", "blocked"];

async function getAuthorizedTask(taskId: string, userId: string) {
  return prisma.task.findFirst({
    where: {
      id: taskId,
      team: {
        members: {
          some: {
            userId,
          },
        },
      },
    },
    include: {
      team: {
        include: {
          members: {
            select: {
              userId: true,
            },
          },
        },
      },
    },
  });
}

export async function PATCH(request: Request, { params }: TaskRouteProps) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const { taskId } = await params;
  const task = await getAuthorizedTask(taskId, session.userId);

  if (!task) {
    return NextResponse.json({ error: "未找到当前任务。" }, { status: 404 });
  }

  const body = (await request.json()) as UpdateTaskBody;
  const title = body.title?.trim();
  const status = body.status ?? task.status;
  const blockedReason = body.blockedReason?.trim() ?? "";

  if (!title) {
    return NextResponse.json({ error: "任务标题不能为空。" }, { status: 400 });
  }

  if (body.priority && !TASK_PRIORITIES.includes(body.priority)) {
    return NextResponse.json({ error: "优先级不合法。" }, { status: 400 });
  }

  if (body.status && !TASK_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "任务状态不合法。" }, { status: 400 });
  }

  if (status === "blocked" && !blockedReason) {
    return NextResponse.json({ error: "阻塞任务需要填写阻塞原因。" }, { status: 400 });
  }

  if (body.assigneeId) {
    const isMember = task.team.members.some((member) => member.userId === body.assigneeId);

    if (!isMember) {
      return NextResponse.json({ error: "负责人不属于当前团队。" }, { status: 400 });
    }
  }

  const dueDate = body.dueDate ? new Date(body.dueDate) : null;

  if (body.dueDate && Number.isNaN(dueDate?.getTime())) {
    return NextResponse.json({ error: "截止时间格式不正确。" }, { status: 400 });
  }

  const updatedTask = await prisma.task.update({
    where: {
      id: task.id,
    },
    data: {
      aiGenerated: false,
      assigneeId: body.assigneeId === undefined ? task.assigneeId : body.assigneeId || null,
      assigneeStatus:
        body.assigneeId === undefined
          ? task.assigneeStatus
          : body.assigneeId
            ? "confirmed"
            : "pending",
      blockedReason: status === "blocked" ? blockedReason : null,
      description:
        body.description === undefined ? task.description : body.description?.trim() || null,
      dueDate: body.dueDate === undefined ? task.dueDate : dueDate,
      dueDateStatus:
        body.dueDate === undefined ? task.dueDateStatus : dueDate ? "confirmed" : "pending",
      priority: body.priority ?? task.priority,
      status,
      title,
    },
    include: {
      assignee: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return NextResponse.json({ task: updatedTask }, { status: 200 });
}

export async function DELETE(_request: Request, { params }: TaskRouteProps) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const { taskId } = await params;
  const task = await getAuthorizedTask(taskId, session.userId);

  if (!task) {
    return NextResponse.json({ error: "未找到当前任务。" }, { status: 404 });
  }

  await prisma.task.delete({
    where: {
      id: task.id,
    },
  });

  return NextResponse.json({ success: true }, { status: 200 });
}
