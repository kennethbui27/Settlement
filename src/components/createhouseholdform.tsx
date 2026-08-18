"use client";

import { useActionState } from "react";
import { createHousehold } from "@/app/actions";

type CreateHouseholdState = {
  error: string | null;
};

const initialState: CreateHouseholdState = {
  error: null,
};

export default function CreateHouseholdForm() {
  const [state, formAction, pending] = useActionState(
    createHousehold,
    initialState
  );

  return (
    <form action={formAction} className="mt-8">
      <label
        htmlFor="name"
        className="text-sm font-medium"
      >
        Household name
      </label>

      <input
        id="name"
        name="name"
        type="text"
        required
        placeholder="West Campus House"
        className="mt-2 w-full rounded-lg border px-4 py-3"
      />

      {state.error && (
        <p className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Creating..." : "Create household"}
      </button>
    </form>
  );
}