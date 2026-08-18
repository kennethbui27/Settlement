"use client";

import { useActionState } from "react";
import { createExpenseFromRecurring } from "@/app/actions";

type AddRecurringState = {
  error: string | null;
};

const initialState: AddRecurringState = {
  error: null,
};

export default function AddRecurringExpenseForm({
  recurringExpenseId,
  defaultAmount,
}: {
  recurringExpenseId: string;
  defaultAmount: string | null;
}) {
  const addAction = async (
    _prevState: AddRecurringState,
    formData: FormData
  ): Promise<AddRecurringState> => {
    return await createExpenseFromRecurring(
      recurringExpenseId,
      formData
    );
  };

  const [state, formAction, pending] = useActionState(
    addAction,
    initialState
  );

  return (
    <div>
      <form action={formAction} className="flex items-center gap-2">
        <input
          type="number"
          name="amount"
          min="0.01"
          step="0.01"
          defaultValue={defaultAmount ?? ""}
          required
          className="w-28 rounded-lg border px-3 py-2"
        />

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Adding..." : "Add to expenses"}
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