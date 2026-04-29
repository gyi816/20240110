import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/session";

export type CurrentUser = {
  email: string;
  id: string;
  name: string;
  teamName?: string;
  teamRole?: "member" | "owner";
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSessionFromCookies();

  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      memberships: {
        include: {
          team: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
        take: 1,
      },
    },
  });

  if (!user) {
    return null;
  }

  const primaryMembership = user.memberships[0];

  return {
    email: user.email,
    id: user.id,
    name: user.name,
    teamName: primaryMembership?.team.name,
    teamRole: primaryMembership?.role,
  };
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth");
  }

  return user;
}
