"use client";

import { useActionState } from "react";
import { joinHousehold } from "@/app/actions";

type JoinState = {
  error: string | null;
};

const initialState: JoinState = {
  error: null,
};

export default function JoinHouseholdForm({
  token,
}: {
  token: string;
}) {
  const joinAction = async (
    _prevState: JoinState
  ): Promise<JoinState> => {
    return await joinHousehold(token);
  };

  const [state, formAction, pending] = useActionState(
    joinAction,
    initialState
  );

  return (
    <div className="mt-8">
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-50"
        >
          {pending ? "Joining..." : "Join household"}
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