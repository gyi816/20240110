import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

type CreateTeamBody = {
  name?: string;
};

export async function POST(request: Request) {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const body = (await request.json()) as CreateTeamBody;
  const name = body.name?.trim();

  if (!name) {
    return NextResponse.json({ error: "团队名称不能为空。" }, { status: 400 });
  }

  const existingMembership = await prisma.teamMember.findFirst({
    where: {
      userId: session.userId,
    },
  });

  if (existingMembership) {
    return NextResponse.json({ error: "当前账号已加入团队。" }, { status: 409 });
  }

  const team = await prisma.$transaction(async (tx) => {
    const createdTeam = await tx.team.create({
      data: {
        name,
        ownerId: session.userId,
      },
    });

    await tx.teamMember.create({
      data: {
        role: "owner",
        teamId: createdTeam.id,
        userId: session.userId,
      },
    });

    return createdTeam;
  });

  return NextResponse.json({ team }, { status: 201 });
}
