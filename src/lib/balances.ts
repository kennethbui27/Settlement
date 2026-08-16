import { prisma } from "@/lib/prisma";

export async function getHouseholdBalances(householdId: string) {
  const expenses = await prisma.expense.findMany({
    where: {
      householdId,
    },
    include: {
      shares: true,
    },
  });

  const settlements = await prisma.debtSettlement.findMany({
    where: {
      householdId,
    },
  });

  const balances = new Map<string, number>();

  // Calculate balances created by expenses
  for (const expense of expenses) {
    const totalCents = Math.round(
      Number(expense.amount) * 100
    );

    balances.set(
      expense.paidById,
      (balances.get(expense.paidById) ?? 0) + totalCents
    );

    for (const share of expense.shares) {
      const shareCents = Math.round(
        Number(share.amount) * 100
      );

      balances.set(
        share.userId,
        (balances.get(share.userId) ?? 0) - shareCents
      );
    }
  }

  // Apply confirmed settlements
  for (const settlement of settlements) {
    const settlementCents = Math.round(
      Number(settlement.amount) * 100
    );

    balances.set(
      settlement.fromUserId,
      (balances.get(settlement.fromUserId) ?? 0) +
        settlementCents
    );

    balances.set(
      settlement.toUserId,
      (balances.get(settlement.toUserId) ?? 0) -
        settlementCents
    );
  }

  return balances;
}

export type Settlement = {
  fromUserId: string;
  toUserId: string;
  amountCents: number;
};

export function simplifyBalances(
  balances: Map<string, number>
): Settlement[] {
  const creditors: { userId: string; amount: number }[] = [];
  const debtors: { userId: string; amount: number }[] = [];

  for (const [userId, balance] of balances) {
    if (balance > 0) {
      creditors.push({
        userId,
        amount: balance,
      });
    }

    if (balance < 0) {
      debtors.push({
        userId,
        amount: -balance,
      });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements: Settlement[] = [];

  let creditorIndex = 0;
  let debtorIndex = 0;

  while (
    creditorIndex < creditors.length &&
    debtorIndex < debtors.length
  ) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];

    const amount = Math.min(
      creditor.amount,
      debtor.amount
    );

    if (amount > 0) {
      settlements.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amountCents: amount,
      });
    }

    creditor.amount -= amount;
    debtor.amount -= amount;

    if (creditor.amount === 0) {
      creditorIndex++;
    }

    if (debtor.amount === 0) {
      debtorIndex++;
    }
  }

  return settlements;
}