import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function ExpensesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const activeHousehold = await getActiveHousehold(user.id);

  if (!activeHousehold) {
    redirect("/create-household");
  }

  const household = await prisma.household.findUnique({
    where: {
      id: activeHousehold.id,
    },
    include: {
      expenses: {
        where: {
          archived: false,
        },
        orderBy: {
          createdAt: "desc",
        },
        include: {
          paidBy: true,
          shares: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  });

  if (!household) {
    redirect("/create-household");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Expenses</h1>

            <p className="mt-2 text-gray-500">
              {household.name}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/receipts/new"
              className="rounded-lg border bg-white px-5 py-3 font-medium"
            >
              + Add Receipt
            </Link>

            <Link
              href="/expenses/new"
              className="rounded-lg bg-black px-5 py-3 text-white"
            >
              + Add Expense
            </Link>
          </div>
        </div>

        <div className="mt-8 space-y-4">
          {household.expenses.length === 0 ? (
            <div className="rounded-xl border bg-white p-8 text-center">
              <p className="text-gray-500">
                No expenses yet.
              </p>
            </div>
          ) : (
            household.expenses.map((expense) => (
              <Link
                key={expense.id}
                href={`/expenses/${expense.id}`}
                className="block rounded-xl border bg-white p-6 transition hover:bg-gray-50"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {expense.description}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      Paid by {expense.paidBy.name}
                    </p>
                  </div>

                  <p className="text-xl font-bold">
                    ${Number(expense.amount).toFixed(2)}
                  </p>
                </div>

                <div className="mt-5 border-t pt-4">
                  <p className="text-sm font-medium">
                    Split between
                  </p>

                  <div className="mt-3 space-y-2">
                    {expense.shares.map((share) => (
                      <div
                        key={share.id}
                        className="flex justify-between text-sm"
                      >
                        <span className="text-gray-600">
                          {share.user.name}
                        </span>

                        <span>
                          ${Number(share.amount).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-4 text-xs text-gray-400">
                  {expense.createdAt.toLocaleDateString()}
                </p>
              </Link>
            ))
          )}
        </div>
      </div>
    </main>
  );
}