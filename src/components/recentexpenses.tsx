import Link from "next/link";

type RecentExpense = {
  id: string;
  description: string;
  amount: number;
  paidByName: string;
};

type RecentExpensesProps = {
  expenses: RecentExpense[];
};

export default function RecentExpenses({
  expenses,
}: RecentExpensesProps) {
  return (
    <div className="mt-8 rounded-xl border bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Recent Expenses
        </h2>

        <Link
          href="/expenses"
          className="text-sm font-medium underline"
        >
          View all
        </Link>
      </div>

      <div className="mt-6">
        {expenses.length === 0 ? (
          <p className="text-gray-500">
            No expenses yet.
          </p>
        ) : (
          <div className="space-y-4">
            {expenses.map((expense) => (
              <Link
                key={expense.id}
                href={`/expenses/${expense.id}`}
                className="flex items-center justify-between rounded-lg p-3 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium">
                    {expense.description}
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Paid by {expense.paidByName}
                  </p>
                </div>

                <p className="font-semibold">
                  ${expense.amount.toFixed(2)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}