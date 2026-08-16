import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deleteRecurringExpense } from "@/app/actions";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";

export default async function RecurringExpenseDetailPage({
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
      household: true,
      paidBy: true,
      participants: {
        include: {
          user: true,
        },
      },
    },
  });

  if (!expense) {
    notFound();
  }

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm text-gray-500">
          {expense.household.name}
        </p>

        <div className="mt-2 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              {expense.description}
            </h1>

            <p className="mt-2 text-gray-500">
              Usually paid by {expense.paidBy.name}
            </p>
          </div>

          <p className="text-3xl font-bold">
            {expense.isVariable || expense.amount === null
              ? "Variable"
              : `$${Number(expense.amount).toFixed(2)}`}
          </p>
        </div>

        <div className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Recurring details
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-500">
                Frequency
              </p>

              <p className="mt-1 font-medium capitalize">
                {expense.frequency}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Next due date
              </p>

              <p className="mt-1 font-medium">
                {expense.nextDueDate.toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Split between
          </h2>

          <div className="mt-4 space-y-3">
            {expense.participants.map((participant) => (
              <div
                key={participant.id}
                className="flex items-center justify-between"
              >
                <span>{participant.user.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <Link
            href={`/recurring/${expense.id}/edit`}
            className="rounded-lg border px-4 py-2 text-sm font-medium"
          >
            Edit recurring expense
          </Link>

          <form
            action={deleteRecurringExpense.bind(
              null,
              expense.id
            )}
          >
            <button
              type="submit"
              className="rounded-lg border px-4 py-2 text-sm font-medium"
            >
              Delete recurring expense
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}