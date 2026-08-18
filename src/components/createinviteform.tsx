"use client";

import { useActionState } from "react";
import { createHouseholdInvite } from "@/app/actions";

type InviteState = {
  error: string | null;
};

const initialState: InviteState = {
  error: null,
};

export default function CreateInviteForm({
  householdId,
}: {
  householdId: string;
}) {
  const createInviteAction = async (
    _prevState: InviteState
  ): Promise<InviteState> => {
    return await createHouseholdInvite(householdId);
  };

  const [state, formAction, pending] = useActionState(
    createInviteAction,
    initialState
  );

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Generating..." : "Generate Invite Link"}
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