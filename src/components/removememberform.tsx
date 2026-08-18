"use client";

import { useActionState } from "react";
import { removeHouseholdMember } from "@/app/actions";

type RemoveState = {
  error: string | null;
};

const initialState: RemoveState = {
  error: null,
};

export default function RemoveMemberForm({
  householdId,
  memberUserId,
}: {
  householdId: string;
  memberUserId: string;
}) {
  const removeAction = async (
    _prevState: RemoveState
  ): Promise<RemoveState> => {
    return await removeHouseholdMember(
      householdId,
      memberUserId
    );
  };

  const [state, formAction, pending] = useActionState(
    removeAction,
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
          {pending ? "Removing..." : "Remove"}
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