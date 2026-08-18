import CreateHouseholdForm from "@/components/createhouseholdform";

export default function CreateHouseholdPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-md rounded-xl border bg-white p-8">
        <h1 className="text-2xl font-bold">Create a household</h1>

        <p className="mt-2 text-gray-500">
          Create a household to start tracking shared expenses.
        </p>
        <CreateHouseholdForm />
      </div>
    </main>
  );
}