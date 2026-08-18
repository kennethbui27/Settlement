import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import EditRecurringForm from "@/components/editrecurringform";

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

       <EditRecurringForm
          recurringExpenseId={expense.id}
          description={expense.description}
          amount={
            expense.amount
              ? Number(expense.amount).toFixed(2)
              : ""
          }
          paidById={expense.paidById}
          frequency={expense.frequency}
          nextDueDate={dateValue}
          members={expense.household.members}
          selectedUserIds={expense.participants.map(
            (participant) => participant.userId
          )}
        />
      </div>
    </div>
  );
}