import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

export async function getCurrentMembership() {
  const session = await getSessionFromCookies();

  if (!session) {
    return null;
  }

  return prisma.teamMember.findFirst({
    where: {
      userId: session.userId,
    },
    include: {
      team: {
        select: {
          id: true,
          name: true,
        },
      },
      user: {
        select: {
          email: true,
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      joinedAt: "asc",
    },
  });
}
