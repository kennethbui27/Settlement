"use client";

import { useActionState } from "react";
import { deleteExpense } from "@/app/actions";

type DeleteState = {
  error: string | null;
};

const initialState: DeleteState = {
  error: null,
};

export default function DeleteExpenseForm({
  expenseId,
}: {
  expenseId: string;
}) {
  const deleteAction = async (
    _prevState: DeleteState,
    _formData: FormData
  ): Promise<DeleteState> => {
    const result = await deleteExpense(expenseId);

    return result ?? { error: null };
  };

  const [state, formAction, pending] = useActionState(
    deleteAction,
    initialState
  );

  return (
    <form action={formAction} className="mt-8">
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {pending ? "Deleting..." : "Delete expense"}
      </button>

      {state.error && (
        <p className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}