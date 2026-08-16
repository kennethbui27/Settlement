import Link from "next/link";
import { redirect } from "next/navigation";
import BalanceCard from "@/components/balancecard";
import RecentExpenses from "@/components/recentexpenses";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { getHouseholdBalances, simplifyBalances, } from "@/lib/balances";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const household = await getActiveHousehold(user.id);
  if (!household) {
    redirect("/create-household");
  }

  const householdData = await prisma.household.findUnique({
    where: {
      id: household.id,
    },
    include: {
      members: {
        include: {
          user: true,
        },
      },
      expenses: {
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
        include: {
          paidBy: true,
        },
      },
    },
  });
  if (!householdData) {
    redirect("/create-household");
  }

  const balances = await getHouseholdBalances(householdData.id);
  const settlements = simplifyBalances(balances);

  const userBalanceCents = balances.get(user.id) ?? 0;

  const owedToYouCents = Math.max(userBalanceCents, 0);
  const youOweCents = Math.max(-userBalanceCents, 0);

  const memberNames = new Map(
    householdData.members.map((member) => [
      member.user.id,
      member.user.name,
    ])
  );

  return (
    <div className="p-10">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              {householdData.name}
            </h1>

            <p className="mt-1 text-gray-500">
              Shared expenses, simplified.
            </p>
          </div>

          <Link
            href="/expenses/new"
            className="rounded-lg bg-black px-5 py-3 text-white"
          >
            + Add Expense
          </Link>
        </div>

        {/* Balance Cards */}
        <div className="mt-8 grid grid-cols-3 gap-6">
          <BalanceCard
            title="Your balance"
            amount={`${userBalanceCents >= 0 ? "+" : "-"}$${(
              Math.abs(userBalanceCents) / 100
            ).toFixed(2)}`}
            message={
              userBalanceCents === 0
                ? "You're all settled up."
                : userBalanceCents > 0
                  ? "You're owed money."
                  : "You owe money."
            }
          />

          <BalanceCard
            title="You owe"
            amount={`$${(youOweCents / 100).toFixed(2)}`}
          />

          <BalanceCard
            title="You're owed"
            amount={`$${(owedToYouCents / 100).toFixed(2)}`}
          />
        </div>

        {/* Settlement Preview */}
        <div className="mt-8 rounded-xl border bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                Settle Up
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Current optimized household payments.
              </p>
            </div>

            <Link
              href="/settle-up"
              className="text-sm font-medium underline"
            >
              View all
            </Link>
          </div>

          <div className="mt-6 space-y-4">
            {settlements.length === 0 ? (
              <p className="text-gray-500">
                Everyone is settled up.
              </p>
            ) : (
              settlements
                .slice(0, 3)
                .map((settlement, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between"
                  >
                    <p className="text-sm">
                      <span className="font-medium">
                        {memberNames.get(
                          settlement.fromUserId
                        )}
                      </span>

                      {" owes "}

                      <span className="font-medium">
                        {memberNames.get(
                          settlement.toUserId
                        )}
                      </span>
                    </p>

                    <span className="font-semibold">
                      $
                      {(
                        settlement.amountCents / 100
                      ).toFixed(2)}
                    </span>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Recent Expenses */}
        <RecentExpenses 
          expenses={householdData.expenses.map((expense) => ({
            id: expense.id,
            description: expense.description,
            amount: Number(expense.amount),
            paidByName: expense.paidBy.name,
          }))}
        />
      </div>
    </div>
  );
}