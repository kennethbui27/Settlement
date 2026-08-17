"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/currentuser";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getHouseholdBalances, simplifyBalances, } from "@/lib/balances";
import { cookies } from "next/headers";

export async function createHousehold(formData: FormData) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const name = formData.get("name");

  if (typeof name !== "string" || name.trim() === "") {
    return;
  }

  const household = await prisma.$transaction(async (tx) => {
    const newHousehold = await tx.household.create({
      data: {
        name: name.trim(),
      },
    });

    await tx.householdMember.create({
      data: {
        userId: user.id,
        householdId: newHousehold.id,
        role: "owner",
      },
    });

    return newHousehold;
  });

  const cookieStore = await cookies();

  cookieStore.set("activeHouseholdId", household.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  redirect("/dashboard");
}

export async function createHouseholdInvite(householdId: string) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const membership = await prisma.householdMember.findUnique({
    where: {
      userId_householdId: {
        userId: user.id,
        householdId,
      },
    },
  });

  if (!membership) {
    throw new Error("You are not a member of this household.");
  }

  const invite = await prisma.householdInvite.create({
    data: {
      token: crypto.randomUUID(),
      householdId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  redirect(`/household?invite=${invite.token}`);
}

export async function joinHousehold(token: string) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const invite = await prisma.householdInvite.findUnique({
    where: {
      token,
    },
  });

  if (!invite) {
    throw new Error("Invalid invite.");
  }

  if (invite.expiresAt < new Date()) {
    throw new Error("Invite has expired.");
  }

  await prisma.householdMember.upsert({
    where: {
      userId_householdId: {
        userId: user.id,
        householdId: invite.householdId,
      },
    },
    update: {},
    create: {
      userId: user.id,
      householdId: invite.householdId,
      role: "member",
    },
  });

  const cookieStore = await cookies();

  cookieStore.set(
    "activeHouseholdId",
    invite.householdId,
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    }
  );

  redirect("/dashboard");
}

export async function createExpense(
  prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const householdId = formData.get("householdId");
  const description = formData.get("description");
  const amountInput = formData.get("amount");
  const paidById = formData.get("paidById");
  const splitMethod = formData.get("splitMethod");
  const participantsInput = formData.get("participants");
  const exactAmountsInput = formData.get("exactAmounts");
  const percentagesInput = formData.get("percentages");

  if (
    typeof householdId !== "string" ||
    typeof description !== "string" ||
    typeof amountInput !== "string" ||
    typeof paidById !== "string" ||
    typeof splitMethod !== "string" ||
    typeof participantsInput !== "string" ||
    typeof exactAmountsInput !== "string" ||
    typeof percentagesInput !== "string"
  ) {
    return {
      error: "Invalid expense data.",
    };
  }

  if (description.trim() === "") {
    return {
      error: "Description is required.",
    };
  }

  if (
    !["equal", "exact", "percentage"].includes(
      splitMethod
    )
  ) {
    return {
      error: "Invalid split method.",
    };
  }

  let participantIds: string[];
  let exactAmounts: Record<string, string>;
  let percentages: Record<string, string>;

  try {
    participantIds = JSON.parse(participantsInput);
    exactAmounts = JSON.parse(exactAmountsInput);
    percentages = JSON.parse(percentagesInput);
  } catch {
    return {
      error: "Invalid split data.",
    };
  }

  if (
    !Array.isArray(participantIds) ||
    participantIds.length === 0
  ) {
    return {
      error: "Select at least one person.",
    };
  }

  if (
    participantIds.some(
      (participantId) =>
        typeof participantId !== "string"
    )
  ) {
    return {
      error: "Invalid participant.",
    };
  }

  // Prevent duplicate participant IDs.
  participantIds = [...new Set(participantIds)];

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (!membership) {
    return {
      error:
        "You are not a member of this household.",
    };
  }

  const householdMembers =
    await prisma.householdMember.findMany({
      where: {
        householdId,
      },
      select: {
        userId: true,
      },
    });

  const validUserIds = new Set(
    householdMembers.map(
      (member) => member.userId
    )
  );

  if (!validUserIds.has(paidById)) {
    return {
      error: "Invalid payer.",
    };
  }

  if (
    participantIds.some(
      (participantId) =>
        !validUserIds.has(participantId)
    )
  ) {
    return {
      error: "Invalid participant.",
    };
  }

  const amount = Number(amountInput);

  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return {
      error:
        "Expense amount must be greater than $0.",
    };
  }

  const totalCents = Math.round(
    amount * 100
  );

  const shares: {
    userId: string;
    amountCents: number;
  }[] = [];

  // Equal split
  if (splitMethod === "equal") {
    const baseShare = Math.floor(
      totalCents / participantIds.length
    );

    const remainder =
      totalCents % participantIds.length;

    for (
      let i = 0;
      i < participantIds.length;
      i++
    ) {
      shares.push({
        userId: participantIds[i],
        amountCents:
          baseShare +
          (i < remainder ? 1 : 0),
      });
    }
  }

  // Exact amounts
  if (splitMethod === "exact") {
    let exactTotalCents = 0;

    for (
      const participantId of participantIds
    ) {
      const value =
        exactAmounts[participantId];

      const amountNumber = Number(value);

      if (
        value === undefined ||
        value === "" ||
        !Number.isFinite(amountNumber) ||
        amountNumber < 0
      ) {
        return {
          error:
            "Enter a valid amount for every selected person.",
        };
      }

      const amountCents = Math.round(
        amountNumber * 100
      );

      exactTotalCents += amountCents;

      shares.push({
        userId: participantId,
        amountCents,
      });
    }

    if (
      exactTotalCents !== totalCents
    ) {
      return {
        error: `Exact amounts must add up to $${(
          totalCents / 100
        ).toFixed(2)}.`,
      };
    }
  }

  // Percentage split
  if (splitMethod === "percentage") {
    const percentageValues: {
      userId: string;
      percentage: number;
    }[] = [];

    for (
      const participantId of participantIds
    ) {
      const rawValue =
        percentages[participantId];

      const value = Number(rawValue);

      if (
        rawValue === undefined ||
        rawValue === "" ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 100
      ) {
        return {
          error:
            "Enter a valid percentage for every selected person.",
        };
      }

      percentageValues.push({
        userId: participantId,
        percentage: value,
      });
    }

    const percentageTotal =
      percentageValues.reduce(
        (total, entry) =>
          total + entry.percentage,
        0
      );

    if (
      Math.abs(
        percentageTotal - 100
      ) > 0.001
    ) {
      return {
        error:
          "Percentages must add up to 100%.",
      };
    }

    const calculatedShares =
      percentageValues.map((entry) => {
        const exactCents =
          (totalCents *
            entry.percentage) /
          100;

        return {
          userId: entry.userId,
          amountCents:
            Math.floor(exactCents),
          remainder:
            exactCents -
            Math.floor(exactCents),
        };
      });

    const allocatedCents =
      calculatedShares.reduce(
        (total, share) =>
          total + share.amountCents,
        0
      );

    let remainingCents =
      totalCents - allocatedCents;

    calculatedShares.sort(
      (a, b) =>
        b.remainder - a.remainder
    );

    for (
      let i = 0;
      i < calculatedShares.length &&
      remainingCents > 0;
      i++
    ) {
      calculatedShares[
        i
      ].amountCents += 1;

      remainingCents--;
    }

    for (
      const share of calculatedShares
    ) {
      shares.push({
        userId: share.userId,
        amountCents:
          share.amountCents,
      });
    }
  }

  // Permanent accounting safeguard:
  // Expense shares must always equal the expense.
  const shareTotalCents =
    shares.reduce(
      (total, share) =>
        total + share.amountCents,
      0
    );

  if (
    shareTotalCents !== totalCents
  ) {
    return {
      error:
        "The expense split does not match the expense total.",
    };
  }

  await prisma.$transaction(
    async (tx) => {
      const expense =
        await tx.expense.create({
          data: {
            description:
              description.trim(),
            amount:
              centsToDecimal(
                totalCents
              ),
            householdId,
            paidById,
            splitMethod,
          },
        });

      for (const share of shares) {
        await tx.expenseShare.create({
          data: {
            expenseId: expense.id,
            userId: share.userId,
            amount:
              centsToDecimal(
                share.amountCents
              ),
          },
        });
      }
    }
  );

  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/settle-up");

  redirect("/expenses");
}

function centsToDecimal(cents: number) {
  return (cents / 100).toFixed(2);
}

export async function confirmSettlement(
  householdId: string,
  fromUserId: string,
  toUserId: string,
  formData: FormData
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.id !== toUserId) {
    throw new Error(
      "Only the receiving member can confirm this settlement."
    );
  }

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (!membership) {
    throw new Error(
      "You are not a member of this household."
    );
  }

  const amountInput = formData.get("amount");

  if (typeof amountInput !== "string") {
    throw new Error("Invalid settlement amount.");
  }

  const amount = Number(amountInput);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid settlement amount.");
  }

  const amountCents = Math.round(amount * 100);

  const balances =
    await getHouseholdBalances(householdId);

  const settlements =
    simplifyBalances(balances);

  const currentSettlement = settlements.find(
    (settlement) =>
      settlement.fromUserId === fromUserId &&
      settlement.toUserId === toUserId
  );

  if (!currentSettlement) {
    throw new Error(
      "This settlement no longer exists."
    );
  }

  if (amountCents > currentSettlement.amountCents) {
    throw new Error(
      "Settlement amount cannot exceed the amount owed."
    );
  }

  await prisma.debtSettlement.create({
    data: {
      householdId,
      fromUserId,
      toUserId,
      amount: (amountCents / 100).toFixed(2),
    },
  });

    const updatedBalances =
    await getHouseholdBalances(householdId);

    const householdIsSettled =
    [...updatedBalances.values()].every(
        (balance) => balance === 0
    );

    if (householdIsSettled) {
    await prisma.expense.updateMany({
        where: {
        householdId,
        archived: false,
        },
        data: {
        archived: true,
        },
    });
    }

    revalidatePath("/dashboard");
    revalidatePath("/expenses");
    revalidatePath("/settle-up");
}

export async function deleteExpense(expenseId: string) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const expense = await prisma.expense.findFirst({
    where: {
      id: expenseId,
      household: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
    },
  });

  if (!expense) {
    throw new Error("Expense not found.");
  }

  const latestSettlement = await prisma.debtSettlement.findFirst({
    where: {
        householdId: expense.householdId,
    },
    orderBy: {
        createdAt: "desc",
    },
    });

    if (latestSettlement && expense.createdAt <= latestSettlement.createdAt) {
    throw new Error(
        "This expense cannot be deleted because the household has already confirmed a settlement after it was created."
    );
  }

  await prisma.expense.delete({
    where: {
      id: expenseId,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/expenses");

  redirect("/expenses");
}

export async function updateExpense(
  expenseId: string,
  prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const description = formData.get("description");
  const amountInput = formData.get("amount");
  const paidById = formData.get("paidById");
  const splitMethod = formData.get("splitMethod");
  const participantsInput = formData.get("participants");
  const exactAmountsInput = formData.get("exactAmounts");
  const percentagesInput = formData.get("percentages");

  if (
    typeof description !== "string" ||
    typeof amountInput !== "string" ||
    typeof paidById !== "string" ||
    typeof splitMethod !== "string" ||
    typeof participantsInput !== "string" ||
    typeof exactAmountsInput !== "string" ||
    typeof percentagesInput !== "string"
  ) {
    return {
      error: "Invalid expense data.",
    };
  }

  if (description.trim() === "") {
    return {
      error: "Description is required.",
    };
  }

  if (
    !["equal", "exact", "percentage"].includes(splitMethod)
  ) {
    return {
      error: "Invalid split method.",
    };
  }

  let participantIds: string[];
  let exactAmounts: Record<string, string>;
  let percentages: Record<string, string>;

  try {
    participantIds = JSON.parse(participantsInput);
    exactAmounts = JSON.parse(exactAmountsInput);
    percentages = JSON.parse(percentagesInput);
  } catch {
    return {
      error: "Invalid split data.",
    };
  }

  if (
    !Array.isArray(participantIds) ||
    participantIds.length === 0
  ) {
    return {
      error: "Select at least one person.",
    };
  }

  if (
    participantIds.some(
      (participantId) =>
        typeof participantId !== "string"
    )
  ) {
    return {
      error: "Invalid participant.",
    };
  }

  participantIds = [...new Set(participantIds)];

  const expense = await prisma.expense.findFirst({
    where: {
      id: expenseId,
      household: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
    },
  });

  if (!expense) {
    return {
      error: "Expense not found.",
    };
  }

  const latestSettlement =
    await prisma.debtSettlement.findFirst({
      where: {
        householdId: expense.householdId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

  if (
    latestSettlement &&
    expense.createdAt <= latestSettlement.createdAt
  ) {
    return {
      error:
        "This expense cannot be edited because the household has already confirmed a settlement after it was created.",
    };
  }

  const members =
    await prisma.householdMember.findMany({
      where: {
        householdId: expense.householdId,
      },
      select: {
        userId: true,
      },
    });

  const validUserIds = new Set(
    members.map((member) => member.userId)
  );

  if (!validUserIds.has(paidById)) {
    return {
      error: "Invalid payer.",
    };
  }

  if (
    participantIds.some(
      (participantId) =>
        !validUserIds.has(participantId)
    )
  ) {
    return {
      error: "Invalid participant.",
    };
  }

  const amount = Number(amountInput);

  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return {
      error:
        "Expense amount must be greater than $0.",
    };
  }

  const totalCents = Math.round(
    amount * 100
  );

  const shares: {
    userId: string;
    amountCents: number;
  }[] = [];

  // Equal
  if (splitMethod === "equal") {
    const baseShare = Math.floor(
      totalCents / participantIds.length
    );

    const remainder =
      totalCents % participantIds.length;

    for (
      let i = 0;
      i < participantIds.length;
      i++
    ) {
      shares.push({
        userId: participantIds[i],
        amountCents:
          baseShare +
          (i < remainder ? 1 : 0),
      });
    }
  }

  // Exact
  if (splitMethod === "exact") {
    let exactTotalCents = 0;

    for (
      const participantId of participantIds
    ) {
      const rawValue =
        exactAmounts[participantId];

      const amountNumber =
        Number(rawValue);

      if (
        rawValue === undefined ||
        rawValue === "" ||
        !Number.isFinite(amountNumber) ||
        amountNumber < 0
      ) {
        return {
          error:
            "Enter a valid amount for every selected person.",
        };
      }

      const amountCents =
        Math.round(amountNumber * 100);

      exactTotalCents += amountCents;

      shares.push({
        userId: participantId,
        amountCents,
      });
    }

    if (
      exactTotalCents !== totalCents
    ) {
      return {
        error: `Exact amounts must add up to $${(
          totalCents / 100
        ).toFixed(2)}.`,
      };
    }
  }

  // Percentage
  if (splitMethod === "percentage") {
    const percentageValues: {
      userId: string;
      percentage: number;
    }[] = [];

    for (
      const participantId of participantIds
    ) {
      const rawValue =
        percentages[participantId];

      const value =
        Number(rawValue);

      if (
        rawValue === undefined ||
        rawValue === "" ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 100
      ) {
        return {
          error:
            "Enter a valid percentage for every selected person.",
        };
      }

      percentageValues.push({
        userId: participantId,
        percentage: value,
      });
    }

    const percentageTotal =
      percentageValues.reduce(
        (total, entry) =>
          total + entry.percentage,
        0
      );

    if (
      Math.abs(
        percentageTotal - 100
      ) > 0.001
    ) {
      return {
        error:
          "Percentages must add up to 100%.",
      };
    }

    const calculatedShares =
      percentageValues.map((entry) => {
        const exactCents =
          (totalCents *
            entry.percentage) /
          100;

        return {
          userId: entry.userId,
          amountCents:
            Math.floor(exactCents),
          remainder:
            exactCents -
            Math.floor(exactCents),
        };
      });

    const allocatedCents =
      calculatedShares.reduce(
        (total, share) =>
          total + share.amountCents,
        0
      );

    let remainingCents =
      totalCents - allocatedCents;

    calculatedShares.sort(
      (a, b) =>
        b.remainder - a.remainder
    );

    for (
      let i = 0;
      i < calculatedShares.length &&
      remainingCents > 0;
      i++
    ) {
      calculatedShares[
        i
      ].amountCents += 1;

      remainingCents--;
    }

    for (
      const share of calculatedShares
    ) {
      shares.push({
        userId: share.userId,
        amountCents:
          share.amountCents,
      });
    }
  }

  const shareTotalCents =
    shares.reduce(
      (total, share) =>
        total + share.amountCents,
      0
    );

  if (
    shareTotalCents !== totalCents
  ) {
    return {
      error:
        "The expense split does not match the expense total.",
    };
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.expense.update({
        where: {
          id: expenseId,
        },
        data: {
          description:
            description.trim(),
          amount:
            centsToDecimal(
              totalCents
            ),
          paidById,
          splitMethod,
        },
      });

      await tx.expenseShare.deleteMany({
        where: {
          expenseId,
        },
      });

      for (const share of shares) {
        await tx.expenseShare.create({
          data: {
            expenseId,
            userId:
              share.userId,
            amount:
              centsToDecimal(
                share.amountCents
              ),
          },
        });
      }
    }
  );

  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath(`/expenses/${expenseId}`);
  revalidatePath("/settle-up");

  redirect(`/expenses/${expenseId}`);
}

export async function createRecurringExpense(
  formData: FormData
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const householdId = formData.get("householdId");
  const description = formData.get("description");
  const amountInput = formData.get("amount");
  const paidById = formData.get("paidById");
  const frequency = formData.get("frequency");
  const nextDueDateInput = formData.get("nextDueDate");

  const participantIds = formData
    .getAll("participants")
    .filter((id): id is string => typeof id === "string");

  if (
    typeof householdId !== "string" ||
    typeof description !== "string" ||
    typeof amountInput !== "string" ||
    typeof paidById !== "string" ||
    typeof frequency !== "string" ||
    typeof nextDueDateInput !== "string"
  ) {
    throw new Error("Invalid recurring expense data.");
  }

  if (description.trim() === "") {
    throw new Error("Description is required.");
  }

  if (participantIds.length === 0) {
    throw new Error("Select at least one participant.");
  }

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (!membership) {
    throw new Error(
      "You are not a member of this household."
    );
  }

  const householdMembers =
    await prisma.householdMember.findMany({
      where: {
        householdId,
      },
      select: {
        userId: true,
      },
    });

  const validUserIds = new Set(
    householdMembers.map((member) => member.userId)
  );

  if (!validUserIds.has(paidById)) {
    throw new Error(
      "The payer must be a member of the household."
    );
  }

  if (
    participantIds.some(
      (participantId) => !validUserIds.has(participantId)
    )
  ) {
    throw new Error("Invalid participant.");
  }

  const allowedFrequencies = [
    "weekly",
    "monthly",
    "yearly",
  ];

  if (!allowedFrequencies.includes(frequency)) {
    throw new Error("Invalid frequency.");
  }

  const nextDueDate = new Date(
    `${nextDueDateInput}T12:00:00`
  );

  if (Number.isNaN(nextDueDate.getTime())) {
    throw new Error("Invalid due date.");
  }

  let amount: string | null = null;
  let isVariable = true;

  if (amountInput.trim() !== "") {
    const amountNumber = Number(amountInput);

    if (
      !Number.isFinite(amountNumber) ||
      amountNumber <= 0
    ) {
      throw new Error("Invalid amount.");
    }

    const amountCents = Math.round(
      amountNumber * 100
    );

    amount = (amountCents / 100).toFixed(2);
    isVariable = false;
  }

  await prisma.recurringExpense.create({
    data: {
      description: description.trim(),
      amount,
      householdId,
      paidById,
      frequency,
      nextDueDate,
      isVariable,

      participants: {
        create: participantIds.map((userId) => ({
          userId,
        })),
      },
    },
  });

  revalidatePath("/recurring");

  redirect("/recurring");
}

export async function createExpenseFromRecurring(
  recurringExpenseId: string,
  formData: FormData
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const recurringExpense =
    await prisma.recurringExpense.findFirst({
      where: {
        id: recurringExpenseId,
        household: {
          members: {
            some: {
              userId: user.id,
            },
          },
        },
      },
      include: {
        participants: true,
      },
    });

  if (!recurringExpense) {
    throw new Error("Recurring expense not found.");
  }

  const now = new Date();

  if (recurringExpense.nextDueDate > now) {
    throw new Error("This recurring expense has already been added for the current billing cycle.");
  }

  const amountInput = formData.get("amount");

  if (typeof amountInput !== "string") {
    throw new Error("Invalid amount.");
  }

  const amountNumber = Number(amountInput);

  if (
    !Number.isFinite(amountNumber) ||
    amountNumber <= 0
  ) {
    throw new Error("Invalid amount.");
  }

  const participantIds =
    recurringExpense.participants.map(
      (participant) => participant.userId
    );

  if (participantIds.length === 0) {
    throw new Error(
      "Recurring expense has no participants."
    );
  }

  const totalCents = Math.round(amountNumber * 100);

  const baseShare = Math.floor(
    totalCents / participantIds.length
  );

  const remainder =
    totalCents % participantIds.length;

  await prisma.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: {
        description: recurringExpense.description,
        amount: (totalCents / 100).toFixed(2),
        householdId: recurringExpense.householdId,
        paidById: recurringExpense.paidById,
        splitMethod: "equal",
      },
    });

    for (let i = 0; i < participantIds.length; i++) {
      const shareCents =
        baseShare + (i < remainder ? 1 : 0);

      await tx.expenseShare.create({
        data: {
          expenseId: expense.id,
          userId: participantIds[i],
          amount: (shareCents / 100).toFixed(2),
        },
      });
    }

    await tx.recurringExpense.update({
      where: {
        id: recurringExpense.id,
      },
      data: {
        lastProcessedAt: new Date(),
        nextDueDate: getNextDueDate(
          recurringExpense.nextDueDate,
          recurringExpense.frequency
        ),
      },
    });
  });

  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/recurring");

  redirect("/recurring");
}

function getNextDueDate(
  currentDate: Date,
  frequency: string
) {
  const nextDate = new Date(currentDate);

  if (frequency === "weekly") {
    nextDate.setDate(
      nextDate.getDate() + 7
    );
  } else if (frequency === "monthly") {
    const originalDay =
      nextDate.getDate();

    // Move to the first day first so dates like
    // January 31 don't overflow into March.
    nextDate.setDate(1);

    nextDate.setMonth(
      nextDate.getMonth() + 1
    );

    // Find the last valid day of the target month.
    const lastDayOfTargetMonth =
      new Date(
        nextDate.getFullYear(),
        nextDate.getMonth() + 1,
        0
      ).getDate();

    nextDate.setDate(
      Math.min(
        originalDay,
        lastDayOfTargetMonth
      )
    );
  } else if (frequency === "yearly") {
    const originalMonth =
      nextDate.getMonth();

    nextDate.setFullYear(
      nextDate.getFullYear() + 1
    );

    // Handles February 29 in a leap year.
    if (
      nextDate.getMonth() !==
      originalMonth
    ) {
      nextDate.setDate(0);
    }
  } else {
    throw new Error(
      "Invalid frequency."
    );
  }

  return nextDate;
}

export async function deleteRecurringExpense(
  recurringExpenseId: string
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const recurringExpense =
    await prisma.recurringExpense.findFirst({
      where: {
        id: recurringExpenseId,
        household: {
          members: {
            some: {
              userId: user.id,
            },
          },
        },
      },
    });

  if (!recurringExpense) {
    throw new Error(
      "Recurring expense not found."
    );
  }

  await prisma.recurringExpense.delete({
    where: {
      id: recurringExpenseId,
    },
  });

  revalidatePath("/recurring");
  revalidatePath("/dashboard");

  redirect("/recurring");
}

export async function updateRecurringExpense(
  recurringExpenseId: string,
  formData: FormData
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const description = formData.get("description");
  const amountInput = formData.get("amount");
  const paidById = formData.get("paidById");
  const frequency = formData.get("frequency");
  const nextDueDateInput = formData.get("nextDueDate");

  const participantIds = formData
    .getAll("participants")
    .filter((id): id is string => typeof id === "string");

  if (
    typeof description !== "string" ||
    typeof amountInput !== "string" ||
    typeof paidById !== "string" ||
    typeof frequency !== "string" ||
    typeof nextDueDateInput !== "string"
  ) {
    throw new Error("Invalid recurring expense data.");
  }

  if (description.trim() === "") {
    throw new Error("Description is required.");
  }

  if (participantIds.length === 0) {
    throw new Error("Select at least one participant.");
  }

  const expense = await prisma.recurringExpense.findFirst({
    where: {
      id: recurringExpenseId,
      household: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
    },
  });

  if (!expense) {
    throw new Error("Recurring expense not found.");
  }

  const members = await prisma.householdMember.findMany({
    where: {
      householdId: expense.householdId,
    },
    select: {
      userId: true,
    },
  });

  const validUserIds = new Set(
    members.map((member) => member.userId)
  );

  if (!validUserIds.has(paidById)) {
    throw new Error("Invalid payer.");
  }

  if (
    participantIds.some(
      (participantId) => !validUserIds.has(participantId)
    )
  ) {
    throw new Error("Invalid participant.");
  }

  const allowedFrequencies = [
    "weekly",
    "monthly",
    "yearly",
  ];

  if (!allowedFrequencies.includes(frequency)) {
    throw new Error("Invalid frequency.");
  }

  const nextDueDate = new Date(
    `${nextDueDateInput}T12:00:00`
  );

  if (Number.isNaN(nextDueDate.getTime())) {
    throw new Error("Invalid due date.");
  }

  let amount: string | null = null;
  let isVariable = true;

  if (amountInput.trim() !== "") {
    const amountNumber = Number(amountInput);

    if (
      !Number.isFinite(amountNumber) ||
      amountNumber <= 0
    ) {
      throw new Error("Invalid amount.");
    }

    const amountCents = Math.round(
      amountNumber * 100
    );

    amount = (amountCents / 100).toFixed(2);
    isVariable = false;
  }

  await prisma.$transaction(async (tx) => {
    await tx.recurringExpense.update({
      where: {
        id: recurringExpenseId,
      },
      data: {
        description: description.trim(),
        amount,
        paidById,
        frequency,
        nextDueDate,
        isVariable,
      },
    });

    await tx.recurringExpenseParticipant.deleteMany({
      where: {
        recurringExpenseId,
      },
    });

    for (const participantId of participantIds) {
      await tx.recurringExpenseParticipant.create({
        data: {
          recurringExpenseId,
          userId: participantId,
        },
      });
    }
  });

  revalidatePath("/recurring");
  revalidatePath(`/recurring/${recurringExpenseId}`);
  revalidatePath("/dashboard");

  redirect(`/recurring/${recurringExpenseId}`);
}

export async function createReceipt(
  formData: FormData
) {
  const user =
    await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const householdId =
    formData.get("householdId");

  const merchant =
    formData.get("merchant");

  const paidById =
    formData.get("paidById");

  const itemsInput =
    formData.get("items");

  const taxInput =
    formData.get("tax");

  const tipInput =
    formData.get("tip");

  const feesInput =
    formData.get("fees");

  const discountInput =
    formData.get("discount");

  if (
    typeof householdId !== "string" ||
    typeof merchant !== "string" ||
    typeof paidById !== "string" ||
    typeof itemsInput !== "string" ||
    typeof taxInput !== "string" ||
    typeof tipInput !== "string" ||
    typeof feesInput !== "string" ||
    typeof discountInput !== "string"
  ) {
    throw new Error(
      "Invalid receipt data."
    );
  }

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (!membership) {
    throw new Error(
      "You are not a member of this household."
    );
  }

  const householdMembers =
    await prisma.householdMember.findMany({
      where: {
        householdId,
      },
      select: {
        userId: true,
      },
    });

  const validUserIds =
    new Set(
      householdMembers.map(
        (member) => member.userId
      )
    );

  if (!validUserIds.has(paidById)) {
    throw new Error(
      "Invalid payer."
    );
  }

  let parsedItems: {
    name: string;
    amount: string;
    participantIds: string[];
  }[];

  try {
    parsedItems =
      JSON.parse(itemsInput);
  } catch {
    throw new Error(
      "Invalid receipt items."
    );
  }

  if (
    !Array.isArray(parsedItems) ||
    parsedItems.length === 0
  ) {
    throw new Error(
      "Add at least one receipt item."
    );
  }

  const processedItems =
    parsedItems.map((item) => {
      if (
        typeof item.name !== "string" ||
        typeof item.amount !== "string" ||
        !Array.isArray(
          item.participantIds
        )
      ) {
        throw new Error(
          "Invalid receipt item."
        );
      }

      if (
        item.name.trim() === ""
      ) {
        throw new Error(
          "Every item needs a name."
        );
      }

      if (
        item.participantIds.length ===
        0
      ) {
        throw new Error(
          `${item.name} must have at least one participant.`
        );
      }

      if (
        item.participantIds.some(
          (participantId) =>
            typeof participantId !==
              "string" ||
            !validUserIds.has(
              participantId
            )
        )
      ) {
        throw new Error(
          "Invalid receipt participant."
        );
      }

      const amountNumber =
        Number(item.amount);

      if (
        !Number.isFinite(
          amountNumber
        ) ||
        amountNumber <= 0
      ) {
        throw new Error(
          `Invalid amount for ${item.name}.`
        );
      }

      return {
        name: item.name.trim(),
        amountCents:
          Math.round(
            amountNumber * 100
          ),
        participantIds:
          item.participantIds,
      };
    });

  function parseAdjustment(
    value: string,
    label: string
  ) {
    if (value.trim() === "") {
      return 0;
    }

    const number =
      Number(value);

    if (
      !Number.isFinite(number) ||
      number < 0
    ) {
      throw new Error(
        `Invalid ${label} amount.`
      );
    }

    return Math.round(
      number * 100
    );
  }

  const taxCents =
    parseAdjustment(
      taxInput,
      "tax"
    );

  const tipCents =
    parseAdjustment(
      tipInput,
      "tip"
    );

  const feesCents =
    parseAdjustment(
      feesInput,
      "fees"
    );

  const discountCents =
    parseAdjustment(
      discountInput,
      "discount"
    );

  const subtotalCents =
    processedItems.reduce(
      (total, item) =>
        total +
        item.amountCents,
      0
    );

  if (
    discountCents >
    subtotalCents +
      taxCents +
      feesCents +
      tipCents
  ) {
    throw new Error(
      "Discount cannot exceed the receipt total."
    );
  }

  const totalCents =
    subtotalCents +
    taxCents +
    feesCents +
    tipCents -
    discountCents;

  if (totalCents <= 0) {
    throw new Error(
      "Receipt total must be greater than zero."
    );
  }

  const shares =
    new Map<string, number>();

  for (
    const member of
    householdMembers
  ) {
    shares.set(
      member.userId,
      0
    );
  }

  // Itemized base shares
  for (
    const item of
    processedItems
  ) {
    const baseShare =
      Math.floor(
        item.amountCents /
          item.participantIds.length
      );

    const remainder =
      item.amountCents %
      item.participantIds.length;

    item.participantIds.forEach(
      (
        participantId,
        index
      ) => {
        const shareCents =
          baseShare +
          (index < remainder
            ? 1
            : 0);

        shares.set(
          participantId,
          (shares.get(
            participantId
          ) ?? 0) +
            shareCents
        );
      }
    );
  }

  const baseShares = new Map(shares);

  function distributeAdjustment(
  adjustmentCents: number,
  direction: 1 | -1
) {
  if (
    adjustmentCents === 0 ||
    subtotalCents === 0
  ) {
    return;
  }

  const eligibleShares = [...baseShares.entries()]
    .filter(([, shareCents]) => shareCents > 0)
    .map(([userId, shareCents]) => {
      const exactAmount =
        (shareCents * adjustmentCents) /
        subtotalCents;

      return {
        userId,
        cents: Math.floor(exactAmount),
        remainder:
          exactAmount - Math.floor(exactAmount),
      };
    });

  let allocated = eligibleShares.reduce(
    (total, entry) => total + entry.cents,
    0
  );

  let remaining =
    adjustmentCents - allocated;

  eligibleShares.sort(
    (a, b) => b.remainder - a.remainder
  );

  for (
    let i = 0;
    i < eligibleShares.length &&
    remaining > 0;
    i++
  ) {
    eligibleShares[i].cents += 1;
    remaining--;
  }

  for (const entry of eligibleShares) {
    shares.set(
      entry.userId,
      (shares.get(entry.userId) ?? 0) +
        entry.cents * direction
    );
  }
}

  // Distribute additions
  distributeAdjustment(taxCents, 1);

  distributeAdjustment(feesCents, 1);
  distributeAdjustment(tipCents, 1);

  // Distribute discount
  distributeAdjustment(discountCents, -1);

  // Final sanity check
  const finalShareTotal =
    [...shares.values()].reduce(
      (total, value) =>
        total + value,
      0
    );

  if (
    finalShareTotal !==
    totalCents
  ) {
    throw new Error(
      "Receipt shares do not match the receipt total."
    );
  }

  await prisma.$transaction(
    async (tx) => {
      const expense =
        await tx.expense.create({
          data: {
            householdId,
            paidById,
            description:
              merchant.trim() || "Receipt",
            amount:
              (totalCents / 100).toFixed(2), splitMethod: "itemized",
          },
        });

      await tx.receipt.create({
        data: {
          householdId,
          paidById,
          expenseId:
            expense.id,
          merchant:
            merchant.trim() ||
            null,
          subtotal:
            (subtotalCents / 100).toFixed(2),
          tax:
            (taxCents / 100).toFixed(2),
          tip:
            (tipCents / 100).toFixed(2),
          fees:
            (feesCents / 100).toFixed(2),
          discount:
            (discountCents /
              100).toFixed(2),
          total:
            (totalCents / 100).toFixed(2),
          items: {
            create:
              processedItems.map(
                (item) => ({
                  name: item.name,
                  amount:
                    (
                      item.amountCents /
                      100
                    ).toFixed(
                      2
                    ),

                  participants:
                    {
                      create:
                        item.participantIds.map(
                          (
                            userId
                          ) => ({
                            userId,
                          })
                        ),
                    },
                })
              ),
          },
        },
      });

      for (
        const [
          userId,
          shareCents,
        ] of shares
      ) {
        if (shareCents <= 0) {
          continue;
        }

        await tx.expenseShare.create({
          data: {
            expenseId:
              expense.id,
            userId,
            amount:
              (
                shareCents / 100
              ).toFixed(2),
          },
        });
      }
    }
  );

  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/settle-up");
  redirect("/expenses");
}

export async function switchHousehold(householdId: string) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (!membership) {
    throw new Error(
      "You are not a member of this household."
    );
  }

  const cookieStore = await cookies();

  cookieStore.set("activeHouseholdId", householdId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function leaveHousehold(
  householdId: string
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (!membership) {
    throw new Error(
      "You are not a member of this household."
    );
  }

  const memberCount =
    await prisma.householdMember.count({
      where: {
        householdId,
      },
    });

  if (
    membership.role === "owner" &&
    memberCount > 1
  ) {
    throw new Error(
      "The owner cannot leave while other members are still in the household."
    );
  }

  if (
    membership.role === "owner" &&
    memberCount === 1
  ) {
    await prisma.$transaction(async (tx) => {
        await tx.householdMember.delete({
        where: {
            userId_householdId: {
            userId: user.id,
            householdId,
            },
        },
        });

        await tx.household.delete({
        where: {
            id: householdId,
        },
        });
    });
  } else {
    await prisma.householdMember.delete({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });
  }

  const remainingHousehold =
    await prisma.household.findFirst({
      where: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

  const cookieStore = await cookies();

  if (remainingHousehold) {
    cookieStore.set(
      "activeHouseholdId",
      remainingHousehold.id,
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      }
    );
  } else {
    cookieStore.delete("activeHouseholdId");
  }

  revalidatePath("/dashboard");

  if (!remainingHousehold) {
    redirect("/create-household");
  }

  redirect("/dashboard");
}

export async function transferHouseholdOwnership(
  householdId: string,
  newOwnerUserId: string
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const currentMembership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (
    !currentMembership ||
    currentMembership.role !== "owner"
  ) {
    throw new Error(
      "Only the household owner can transfer ownership."
    );
  }

  if (newOwnerUserId === user.id) {
    throw new Error(
      "You are already the household owner."
    );
  }

  const newOwnerMembership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: newOwnerUserId,
          householdId,
        },
      },
    });

  if (!newOwnerMembership) {
    throw new Error(
      "The new owner must already be a member of the household."
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.householdMember.update({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
      data: {
        role: "member",
      },
    });

    await tx.householdMember.update({
      where: {
        userId_householdId: {
          userId: newOwnerUserId,
          householdId,
        },
      },
      data: {
        role: "owner",
      },
    });
  });

  revalidatePath("/household");

  redirect("/household");
}

export async function removeHouseholdMember(
  householdId: string,
  memberUserId: string
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const ownerMembership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (
    !ownerMembership ||
    ownerMembership.role !== "owner"
  ) {
    throw new Error(
      "Only the household owner can remove members."
    );
  }

  if (memberUserId === user.id) {
    throw new Error(
      "Use the leave household option instead."
    );
  }

  const targetMembership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: memberUserId,
          householdId,
        },
      },
    });

  if (!targetMembership) {
    throw new Error(
      "This user is not a member of the household."
    );
  }

  const balances =
    await getHouseholdBalances(householdId);

  const memberBalance =
    balances.get(memberUserId) ?? 0;

  if (memberBalance !== 0) {
    throw new Error(
      "This member cannot be removed until their balance is settled."
    );
  }

  await prisma.householdMember.delete({
    where: {
      userId_householdId: {
        userId: memberUserId,
        householdId,
      },
    },
  });

  revalidatePath("/household");
}

export async function renameHousehold(
  householdId: string,
  formData: FormData
) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const name = formData.get("name");

  if (typeof name !== "string" || name.trim() === "") {
    throw new Error("Household name is required.");
  }

  const membership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId,
        },
      },
    });

  if (
    !membership ||
    membership.role !== "owner"
  ) {
    throw new Error(
      "Only the household owner can rename the household."
    );
  }

  await prisma.household.update({
    where: {
      id: householdId,
    },
    data: {
      name: name.trim(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/household");
  revalidatePath("/expenses");
  revalidatePath("/recurring");
}