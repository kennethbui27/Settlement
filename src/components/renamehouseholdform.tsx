"use client";

import { useActionState } from "react";
import { renameHousehold } from "@/app/actions";

type RenameState = {
  error: string | null;
};

const initialState: RenameState = {
  error: null,
};

export default function RenameHouseholdForm({
  householdId,
  currentName,
}: {
  householdId: string;
  currentName: string;
}) {
  const renameAction = async (
    _prevState: RenameState,
    formData: FormData
  ): Promise<RenameState> => {
    return await renameHousehold(
      householdId,
      formData
    );
  };

  const [state, formAction, pending] =
    useActionState(renameAction, initialState);

  return (
    <div>
      <form
        action={formAction}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          name="name"
          defaultValue={currentName}
          required
          className="rounded-lg border px-3 py-2"
        />

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Saving..." : "Rename"}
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