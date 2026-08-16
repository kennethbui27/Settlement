import Link from "next/link";
import { redirect } from "next/navigation";
import { createExpenseFromRecurring } from "@/app/actions";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function RecurringPage() {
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
      recurringExpenses: {
        orderBy: {
          nextDueDate: "asc",
        },
        include: {
          paidBy: true,
          participants: {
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

  const now = new Date();

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              Recurring Expenses
            </h1>

            <p className="mt-2 text-gray-500">
              Manage repeating household bills for {household.name}.
            </p>
          </div>

          <Link
            href="/recurring/new"
            className="rounded-lg bg-black px-5 py-3 text-white"
          >
            + Add Recurring Expense
          </Link>
        </div>

        {/* Recurring Expenses */}
        <div className="mt-8 space-y-4">
          {household.recurringExpenses.length === 0 ? (
            <div className="rounded-xl border bg-white p-8 text-center">
              <p className="text-gray-500">
                No recurring expenses yet.
              </p>
            </div>
          ) : (
            household.recurringExpenses.map((expense) => {
              const isDue = expense.nextDueDate <= now;

              return (
                <div
                  key={expense.id}
                  className="rounded-xl border bg-white p-6"
                >
                  {/* Clickable recurring expense info */}
                  <Link
                    href={`/recurring/${expense.id}`}
                    className="block"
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
                        {expense.isVariable ||
                        expense.amount === null
                          ? "Variable"
                          : `$${Number(
                              expense.amount
                            ).toFixed(2)}`}
                      </p>
                    </div>

                    <div className="mt-5 flex gap-8 text-sm">
                      <div>
                        <p className="text-gray-500">
                          Frequency
                        </p>

                        <p className="mt-1 font-medium capitalize">
                          {expense.frequency}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-500">
                          Next due
                        </p>

                        <p className="mt-1 font-medium">
                          {expense.nextDueDate.toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5">
                      <p className="text-sm text-gray-500">
                        Split between
                      </p>

                      <p className="mt-1 text-sm font-medium">
                        {expense.participants
                          .map(
                            (participant) =>
                              participant.user.name
                          )
                          .join(", ")}
                      </p>
                    </div>
                  </Link>

                  {/* Add bill to expenses */}
                  <form
                    action={createExpenseFromRecurring.bind(
                      null,
                      expense.id
                    )}
                    className="mt-6 flex items-end gap-3 border-t pt-5"
                  >
                    <div className="flex-1">
                      <label
                        htmlFor={`amount-${expense.id}`}
                        className="text-sm font-medium"
                      >
                        Bill amount
                      </label>

                      <input
                        id={`amount-${expense.id}`}
                        name="amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        disabled={!isDue}
                        defaultValue={
                          expense.amount
                            ? Number(
                                expense.amount
                              ).toFixed(2)
                            : ""
                        }
                        placeholder={
                          expense.isVariable
                            ? "Enter this month's amount"
                            : "0.00"
                        }
                        className="mt-2 w-full rounded-lg border px-4 py-3 disabled:bg-gray-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!isDue}
                      className={`rounded-lg px-5 py-3 text-sm font-medium ${
                        isDue
                          ? "bg-black text-white"
                          : "cursor-not-allowed bg-gray-200 text-gray-500"
                      }`}
                    >
                      {isDue
                        ? "Add to Expenses"
                        : "Not Due Yet"}
                    </button>
                  </form>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}