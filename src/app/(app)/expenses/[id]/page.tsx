import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { deleteExpense } from "@/app/actions";
import Link from "next/link";

export default async function ExpenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const expense = await prisma.expense.findFirst({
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
      paidBy: true,
      household: true,
      receipt: true,
      shares: {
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
    <main className="min-h-screen bg-gray-50 px-6 py-10">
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
              Paid by {expense.paidBy.name}
            </p>
          </div>

          <p className="text-3xl font-bold">
            ${Number(expense.amount).toFixed(2)}
          </p>
        </div>

        <div className="mt-4">
          <p className="text-sm text-gray-500">
            Split method
          </p>

          <p className="mt-1 font-medium">
            {expense.splitMethod === "equal"
              ? "Equal"
              : expense.splitMethod === "exact"
                ? "Exact amounts"
                : expense.splitMethod === "percentage"
                  ? "Percentage"
                  : expense.splitMethod === "itemized"
                    ? "Itemized receipt"
                    : "Custom"}
          </p>
        </div>

        <div className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Split details
          </h2>

          <div className="mt-4 space-y-3">
            {expense.shares.map((share) => (
              <div
                key={share.id}
                className="flex items-center justify-between"
              >
                <span>{share.user.name}</span>

                <span className="font-medium">
                  ${Number(share.amount).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 text-sm text-gray-400">
          Added {expense.createdAt.toLocaleDateString()}
        </p>

        {expense.receipt && (
          <Link
            href={`/receipts/${expense.receipt.id}`}
            className="mt-6 inline-block rounded-lg border px-4 py-2 text-sm font-medium"
          >
            View Itemized Receipt
          </Link>
        )}

        <form action={deleteExpense.bind(null, expense.id)} className="mt-8">
          <button
            type="submit"
            className="rounded-lg border px-4 py-2 text-sm font-medium"
          >
            Delete expense
          </button>
        </form>

        <Link
          href={`/expenses/${expense.id}/edit`}
          className="rounded-lg border px-4 py-2 text-sm font-medium"
        >
          Edit expense
        </Link>
      </div>
    </main>
  );
}