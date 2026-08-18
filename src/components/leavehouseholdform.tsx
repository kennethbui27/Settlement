"use client";

import { useActionState } from "react";
import { leaveHousehold } from "@/app/actions";

type LeaveState = {
  error: string | null;
};

const initialState: LeaveState = {
  error: null,
};

export default function LeaveHouseholdForm({
  householdId,
}: {
  householdId: string;
}) {
  const leaveAction = async (
    _prevState: LeaveState
  ): Promise<LeaveState> => {
    return await leaveHousehold(householdId);
  };

  const [state, formAction, pending] = useActionState(
    leaveAction,
    initialState
  );

  return (
    <div className="mt-5">
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Leaving..." : "Leave household"}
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