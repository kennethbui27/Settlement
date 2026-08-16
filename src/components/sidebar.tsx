import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { getActiveHousehold } from "@/lib/activehousehold";
import { switchHousehold } from "@/app/actions";

export default async function Sidebar() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const households = await prisma.household.findMany({
    where: {
      members: {
        some: {
          userId: user.id,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  const activeHousehold =
    await getActiveHousehold(user.id);

  return (
    <aside className="w-64 shrink-0 border-r bg-white p-6">
      <div className="flex min-h-[calc(100vh-3rem)] flex-col">
        {/* Logo */}
        <h1 className="text-2xl font-bold">
          Settlement
        </h1>

        {/* Households */}
        {households.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium uppercase text-gray-400">
              Household
            </p>

            <div
              className={
                households.length >= 4
                  ? "max-h-[7.5rem] space-y-2 overflow-y-auto pr-1"
                  : "space-y-2"
              }
            >
              {households.map((household) => {
                const isActive =
                  household.id === activeHousehold?.id;

                return (
                  <form
                    key={household.id}
                    action={switchHousehold.bind(
                      null,
                      household.id
                    )}
                  >
                    <button
                      type="submit"
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                        isActive
                          ? "bg-gray-100 font-medium"
                          : "text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {household.name}
                    </button>
                  </form>
                );
              })}
            </div>
          </div>
        )}

        {/* Create Household */}
        <Link
          href="/create-household"
          className="mt-4 block w-full rounded-lg border px-3 py-2 text-center text-sm font-medium hover:bg-gray-50"
        >
          + Create household
        </Link>

        {/* Navigation */}
        <nav className="mt-10 space-y-2">
          <Link
            href="/dashboard"
            className="block w-full rounded-lg px-4 py-3 text-left text-gray-600 hover:bg-gray-100"
          >
            Dashboard
          </Link>

          <Link
            href="/expenses"
            className="block w-full rounded-lg px-4 py-3 text-left text-gray-600 hover:bg-gray-100"
          >
            Expenses
          </Link>

          <Link
            href="/recurring"
            className="block w-full rounded-lg px-4 py-3 text-left text-gray-600 hover:bg-gray-100"
          >
            Recurring
          </Link>

          <Link
            href="/settle-up"
            className="block w-full rounded-lg px-4 py-3 text-left text-gray-600 hover:bg-gray-100"
          >
            Settle Up
          </Link>

          <Link
            href="/household"
            className="block w-full rounded-lg px-4 py-3 text-left text-gray-600 hover:bg-gray-100"
          >
            Household
          </Link>
        </nav>

        {/* Account */}
        <Link
          href="/account"
          className="mt-auto block rounded-xl border p-4 transition hover:bg-gray-50"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {user.name}
              </p>

              <p className="mt-1 truncate text-xs text-gray-500">
                {user.email}
              </p>
            </div>

            <span className="shrink-0 text-gray-400">
              ›
            </span>
          </div>
        </Link>
      </div>
    </aside>
  );
}