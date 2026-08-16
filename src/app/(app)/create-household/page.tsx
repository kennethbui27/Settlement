import { createHousehold } from "@/app/actions";

export default function CreateHouseholdPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-md rounded-xl border bg-white p-8">
        <h1 className="text-2xl font-bold">Create a household</h1>

        <p className="mt-2 text-gray-500">
          Create a household to start tracking shared expenses.
        </p>

        <form action={createHousehold} className="mt-8">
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

          <button
            type="submit"
            className="mt-6 w-full rounded-lg bg-black px-5 py-3 font-medium text-white"
          >
            Create household
          </button>
        </form>
      </div>
    </main>
  );
}