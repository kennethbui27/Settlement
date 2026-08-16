import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { createRecurringExpense } from "@/app/actions";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function NewRecurringExpensePage() {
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
      members: {
        include: {
          user: true,
        },
      },
    },
  });

  if (!household) {
    redirect("/create-household");
  }

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold">
          Add recurring expense
        </h1>

        <p className="mt-2 text-gray-500">
          Add a repeating bill for {household.name}.
        </p>

        <form
          action={createRecurringExpense}
          className="mt-8 rounded-xl border bg-white p-6"
        >
          <input
            type="hidden"
            name="householdId"
            value={household.id}
          />

          {/* Description */}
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
              placeholder="Internet"
              className="mt-2 w-full rounded-lg border px-4 py-3"
            />
          </div>

          {/* Amount */}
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
              placeholder="80.00"
              className="mt-2 w-full rounded-lg border px-4 py-3"
            />

            <p className="mt-2 text-xs text-gray-500">
              Leave blank if the amount changes each time.
            </p>
          </div>

          {/* Paid By */}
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
              defaultValue={user.id}
              className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
            >
              {household.members.map((member) => (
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
            {household.members.map((member) => (
            <label
                key={member.id}
                className="flex items-center gap-3"
            >
                <input
                type="checkbox"
                name="participants"
                value={member.user.id}
                defaultChecked
                className="h-4 w-4"
                />

                <span>
                {member.user.name}
                </span>
            </label>
            ))}
        </div>
        </div>

          {/* Frequency */}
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
              defaultValue="monthly"
              className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          {/* Next Due Date */}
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
              className="mt-2 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <button
            type="submit"
            className="mt-6 w-full rounded-lg bg-black px-5 py-3 font-medium text-white"
          >
            Add recurring expense
          </button>
        </form>
      </div>
    </div>
  );
}