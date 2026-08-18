"use client";

import { useActionState } from "react";
import { deleteRecurringExpense } from "@/app/actions";

type DeleteRecurringState = {
  error: string | null;
};

const initialState: DeleteRecurringState = {
  error: null,
};

export default function DeleteRecurringForm({
  recurringExpenseId,
}: {
  recurringExpenseId: string;
}) {
  const deleteAction = async (
    _prevState: DeleteRecurringState
  ): Promise<DeleteRecurringState> => {
    return await deleteRecurringExpense(recurringExpenseId);
  };

  const [state, formAction, pending] = useActionState(
    deleteAction,
    initialState
  );

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Deleting..." : "Delete"}
        </button>
      </form>

      {state.error && (
        <p className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
    </div>
  );
}