import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { joinHousehold } from "@/app/actions";

export default async function JoinHouseholdPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const invite = await prisma.householdInvite.findUnique({
    where: {
      token,
    },
    include: {
      household: true,
    },
  });

  if (!invite) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-md rounded-xl border bg-white p-8 text-center">
          <h1 className="text-2xl font-bold">Invalid invite</h1>

          <p className="mt-2 text-gray-500">
            This household invite does not exist.
          </p>
        </div>
      </main>
    );
  }

  if (invite.expiresAt < new Date()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-md rounded-xl border bg-white p-8 text-center">
          <h1 className="text-2xl font-bold">Invite expired</h1>

          <p className="mt-2 text-gray-500">
            Ask a household member to generate a new invite.
          </p>
        </div>
      </main>
    );
  }

  const existingMembership =
    await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: user.id,
          householdId: invite.householdId,
        },
      },
    });

  if (existingMembership) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-md rounded-xl border bg-white p-8">
        <h1 className="text-2xl font-bold">
          Join {invite.household.name}
        </h1>

        <p className="mt-2 text-gray-500">
          You&apos;ve been invited to join this household on Settlement.
        </p>

        <form
          action={joinHousehold.bind(null, token)}
          className="mt-8"
        >
          <button
            type="submit"
            className="w-full rounded-lg bg-black px-5 py-3 font-medium text-white"
          >
            Join household
          </button>
        </form>
      </div>
    </main>
  );
}