"use client";

import { useActionState } from "react";
import { transferHouseholdOwnership } from "@/app/actions";

type TransferState = {
  error: string | null;
};

const initialState: TransferState = {
  error: null,
};

export default function TransferOwnershipForm({
  householdId,
  newOwnerUserId,
}: {
  householdId: string;
  newOwnerUserId: string;
}) {
  const transferAction = async (
    _prevState: TransferState
  ): Promise<TransferState> => {
    return await transferHouseholdOwnership(
      householdId,
      newOwnerUserId
    );
  };

  const [state, formAction, pending] = useActionState(
    transferAction,
    initialState
  );

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border px-3 py-1.5 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Transferring..." : "Make owner"}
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