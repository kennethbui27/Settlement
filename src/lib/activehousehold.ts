import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function getActiveHousehold(userId: string) {
  const cookieStore = await cookies();

  const activeHouseholdId =
    cookieStore.get("activeHouseholdId")?.value;

  // If the user already selected a household,
  // make sure they still belong to it.
  if (activeHouseholdId) {
    const household = await prisma.household.findFirst({
      where: {
        id: activeHouseholdId,
        members: {
          some: {
            userId,
          },
        },
      },
    });

    if (household) {
      return household;
    }
  }

  // Otherwise use their first household.
  const household = await prisma.household.findFirst({
    where: {
      members: {
        some: {
          userId,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  return household;
}