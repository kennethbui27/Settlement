"use client";

import { useActionState } from "react";
import { confirmSettlement } from "@/app/actions";

type SettlementState = {
  error: string | null;
};

const initialState: SettlementState = {
  error: null,
};

export default function SettlementForm({
  householdId,
  fromUserId,
  toUserId,
  amountCents,
}: {
  householdId: string;
  fromUserId: string;
  toUserId: string;
  amountCents: number;
}) {
  const settlementAction = async (
    _prevState: SettlementState,
    formData: FormData
  ): Promise<SettlementState> => {
    return await confirmSettlement(
      householdId,
      fromUserId,
      toUserId,
      formData
    );
  };

  const [state, formAction, pending] = useActionState(
    settlementAction,
    initialState
  );

  return (
    <div>
      <form
        action={formAction}
        className="flex items-center gap-2"
      >
        <div className="flex items-center rounded-lg border px-3">
          <span className="text-gray-500">$</span>

          <input
            type="number"
            name="amount"
            min="0.01"
            max={(amountCents / 100).toFixed(2)}
            step="0.01"
            defaultValue={(amountCents / 100).toFixed(2)}
            className="w-24 px-2 py-2 outline-none"
            required
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Confirming..." : "Mark as Settled"}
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