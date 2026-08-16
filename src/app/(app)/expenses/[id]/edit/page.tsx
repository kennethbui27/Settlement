import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import EditExpenseForm from "@/components/editexpenseform";

export default async function EditExpensePage({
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
      household: {
        include: {
          members: {
            include: {
              user: true,
            },
          },
        },
      },
      shares: true,
    },
  });

  if (!expense) {
    notFound();
  }

  const members = expense.household.members.map(
    (member) => ({
      id: member.user.id,
      name: member.user.name,
    })
  );

  const shares = expense.shares.map((share) => ({
    userId: share.userId,
    amount: Number(share.amount),
  }));

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold">
          Edit expense
        </h1>

        <p className="mt-2 text-gray-500">
          Update {expense.description}.
        </p>

        <EditExpenseForm
          expenseId={expense.id}
          description={expense.description}
          amount={Number(expense.amount)}
          paidById={expense.paidById}
          splitMethod={expense.splitMethod}
          members={members}
          shares={shares}
        />
      </div>
    </div>
  );
}