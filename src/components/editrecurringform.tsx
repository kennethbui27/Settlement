"use client";

import { useActionState } from "react";
import { updateRecurringExpense } from "@/app/actions";

type EditState = {
  error: string | null;
};

const initialState: EditState = {
  error: null,
};

type Member = {
  id: string;
  user: {
    id: string;
    name: string;
  };
};

export default function EditRecurringForm({
  recurringExpenseId,
  description,
  amount,
  paidById,
  frequency,
  nextDueDate,
  members,
  selectedUserIds,
}: {
  recurringExpenseId: string;
  description: string;
  amount: string;
  paidById: string;
  frequency: string;
  nextDueDate: string;
  members: Member[];
  selectedUserIds: string[];
}) {
  const updateAction = async (
    _prevState: EditState,
    formData: FormData
  ): Promise<EditState> => {
    return await updateRecurringExpense(
      recurringExpenseId,
      formData
    );
  };

  const [state, formAction, pending] = useActionState(
    updateAction,
    initialState
  );

  const selectedIds = new Set(selectedUserIds);

  return (
    <form
      action={formAction}
      className="mt-8 rounded-xl border bg-white p-6"
    >
      <div>
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>

        <input
          id="description"
          name="description"
          type="text"
          required
          defaultValue={description}
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />
      </div>

      <div className="mt-6">
        <label htmlFor="amount" className="text-sm font-medium">
          Amount
        </label>

        <input
          id="amount"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          defaultValue={amount}
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />

        <p className="mt-2 text-xs text-gray-500">
          Leave blank if the amount changes each time.
        </p>
      </div>

      <div className="mt-6">
        <label htmlFor="paidById" className="text-sm font-medium">
          Usually paid by
        </label>

        <select
          id="paidById"
          name="paidById"
          defaultValue={paidById}
          className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
        >
          {members.map((member) => (
            <option key={member.id} value={member.user.id}>
              {member.user.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        <p className="text-sm font-medium">Split between</p>

        <div className="mt-3 space-y-3">
          {members.map((member) => (
            <label
              key={member.id}
              className="flex items-center gap-3"
            >
              <input
                type="checkbox"
                name="participants"
                value={member.user.id}
                defaultChecked={selectedIds.has(member.user.id)}
                className="h-4 w-4"
              />

              <span>{member.user.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <label htmlFor="frequency" className="text-sm font-medium">
          Frequency
        </label>

        <select
          id="frequency"
          name="frequency"
          defaultValue={frequency}
          className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
        >
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      <div className="mt-6">
        <label htmlFor="nextDueDate" className="text-sm font-medium">
          Next due date
        </label>

        <input
          id="nextDueDate"
          name="nextDueDate"
          type="date"
          required
          defaultValue={nextDueDate}
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />
      </div>

      {state.error && (
        <p className="mt-4 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}