import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { getCurrentUser } from "@/lib/currentuser";
import { getActiveHousehold } from "@/lib/activehousehold";
import Link from "next/link";

export default async function AccountPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const activeHousehold = await getActiveHousehold(user.id);

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold">
          Account
        </h1>

        <p className="mt-2 text-gray-500">
          Manage your Settlement account.
        </p>

        <div className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Profile
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <p className="text-sm text-gray-500">
                Name
              </p>

              <p className="mt-1 font-medium">
                {user.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Email
              </p>

              <p className="mt-1 font-medium">
                {user.email}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Active household
              </p>

              <p className="mt-1 font-medium">
                {activeHousehold?.name ?? "None"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Account management
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Manage your profile, password, email addresses,
            and account security through Clerk.
          </p>

          <Link
            href="/account/profile"
            className="mt-5 inline-block rounded-lg border px-4 py-2 text-sm font-medium"
          >
            Manage account
          </Link>
        </div>

        <div className="mt-8 rounded-xl border p-6">
          <h2 className="text-lg font-semibold">
            Sign out
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Sign out of Settlement on this device.
          </p>

          <SignOutButton redirectUrl="/">
            <button
              type="button"
              className="mt-5 rounded-lg border px-4 py-2 text-sm font-medium"
            >
              Sign out
            </button>
          </SignOutButton>
        </div>
      </div>
    </div>
  );
}