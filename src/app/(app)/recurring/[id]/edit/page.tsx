import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { updateRecurringExpense } from "@/app/actions";

export default async function EditRecurringExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const expense = await prisma.recurringExpense.findFirst({
    where: {
      id,
      household: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
    },
    include: {
      household: {
        include: {
          members: {
            include: {
              user: true,
            },
          },
        },
      },
      participants: true,
    },
  });

  if (!expense) {
    notFound();
  }

  const selectedUserIds = new Set(
    expense.participants.map(
      (participant) => participant.userId
    )
  );

  const dateValue = expense.nextDueDate
    .toISOString()
    .split("T")[0];

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold">
          Edit recurring expense
        </h1>

        <p className="mt-2 text-gray-500">
          {expense.household.name}
        </p>

        <form
          action={updateRecurringExpense.bind(
            null,
            expense.id
          )}
          className="mt-8 rounded-xl border bg-white p-6"
        >
          <div>
            <label
              htmlFor="description"
              className="text-sm font-medium"
            >
              Description
            </label>

            <input
              id="description"
              name="description"
              type="text"
              required
              defaultValue={expense.description}
              className="mt-2 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div className="mt-6">
            <label
              htmlFor="amount"
              className="text-sm font-medium"
            >
              Amount
            </label>

            <input
              id="amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={
                expense.amount
                  ? Number(expense.amount).toFixed(2)
                  : ""
              }
              className="mt-2 w-full rounded-lg border px-4 py-3"
            />

            <p className="mt-2 text-xs text-gray-500">
              Leave blank if the amount changes each time.
            </p>
          </div>

          <div className="mt-6">
            <label
              htmlFor="paidById"
              className="text-sm font-medium"
            >
              Usually paid by
            </label>

            <select
              id="paidById"
              name="paidById"
              defaultValue={expense.paidById}
              className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
            >
              {expense.household.members.map((member) => (
                <option
                  key={member.id}
                  value={member.user.id}
                >
                  {member.user.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6">
            <p className="text-sm font-medium">
              Split between
            </p>

            <div className="mt-3 space-y-3">
              {expense.household.members.map((member) => (
                <label
                  key={member.id}
                  className="flex items-center gap-3"
                >
                  <input
                    type="checkbox"
                    name="participants"
                    value={member.user.id}
                    defaultChecked={selectedUserIds.has(
                      member.user.id
                    )}
                    className="h-4 w-4"
                  />

                  <span>{member.user.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <label
              htmlFor="frequency"
              className="text-sm font-medium"
            >
              Frequency
            </label>

            <select
              id="frequency"
              name="frequency"
              defaultValue={expense.frequency}
              className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="mt-6">
            <label
              htmlFor="nextDueDate"
              className="text-sm font-medium"
            >
              Next due date
            </label>

            <input
              id="nextDueDate"
              name="nextDueDate"
              type="date"
              required
              defaultValue={dateValue}
              className="mt-2 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <button
            type="submit"
            className="mt-6 w-full rounded-lg bg-black px-5 py-3 font-medium text-white"
          >
            Save changes
          </button>
        </form>
      </div>
    </div>
  );
}