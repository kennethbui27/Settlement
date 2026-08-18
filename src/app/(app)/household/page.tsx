import { redirect } from "next/navigation";
import RenameHouseholdForm from "@/components/renamehouseholdform";
import RemoveMemberForm from "@/components/removememberform";
import TransferOwnershipForm from "@/components/transferownershipform";
import CreateInviteForm from "@/components/createinviteform";
import LeaveHouseholdForm from "@/components/leavehouseholdform";
import { getActiveHousehold } from "@/lib/activehousehold";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";

export default async function HouseholdPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const { invite } = await searchParams;

  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const activeHousehold = await getActiveHousehold(user.id);

  if (!activeHousehold) {
    redirect("/create-household");
  }

  const household = await prisma.household.findUnique({
    where: {
      id: activeHousehold.id,
    },
    include: {
      members: {
        include: {
          user: true,
        },
      },
    },
  });

  if (!household) {
    redirect("/create-household");
  }

  const currentMembership = household.members.find(
    (member) => member.userId === user.id
  );

  if (!currentMembership) {
    redirect("/dashboard");
  }

  const isOwner = currentMembership.role === "owner";
  const hasOtherMembers = household.members.length > 1;

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold">
          Household
        </h1>

        <p className="mt-2 text-gray-500">
          Manage {household.name}.
        </p>

        {/* Household Information */}
        <div className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Household information
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500">
                Name
              </p>

              {isOwner ? (
                <RenameHouseholdForm
                  householdId={household.id}
                  currentName={household.name}
                />
              ) : (
                <p className="mt-1 font-medium">
                  {household.name}
                </p>
              )}
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Your role
              </p>

              <p className="mt-1 font-medium capitalize">
                {currentMembership.role}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Members
              </p>

              <p className="mt-1 font-medium">
                {household.members.length}
              </p>
            </div>
          </div>
        </div>

        {/* Members */}
        <div className="mt-8 rounded-xl border bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                Members
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                View and manage household members.
              </p>
            </div>

            <CreateInviteForm householdId={household.id} />
          </div>

          {invite && (
            <div className="mt-5 rounded-lg border bg-gray-50 p-4">
              <p className="text-sm font-medium">
                Invite link
              </p>

              <p className="mt-2 break-all text-sm text-gray-600">
                {`http://localhost:3000/join/${invite}`}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                This link expires in 7 days.
              </p>
            </div>
          )}

          <div className="mt-6 divide-y">
            {household.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">
                    {member.user.name}
                  </p>

                  <p className="text-sm text-gray-500">
                    {member.user.email}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500 capitalize">
                    {member.role}
                  </span>

                  {isOwner &&
                    member.userId !== user.id && (
                      <RemoveMemberForm
                        householdId={household.id}
                        memberUserId={member.userId}
                      />
                    )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Transfer Ownership */}
        {isOwner && hasOtherMembers && (
          <div className="mt-8 rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">
              Transfer ownership
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Choose another member to become the household owner.
              You will become a regular member.
            </p>

            <div className="mt-5 space-y-3">
              {household.members
                .filter(
                  (member) => member.userId !== user.id
                )
                .map((member) => (
                  <TransferOwnershipForm
                    householdId={household.id}
                    newOwnerUserId={member.userId}
                  />
                ))}
            </div>
          </div>
        )}

        {/* Leave Household */}
        <div className="mt-8 rounded-xl border p-6">
          <h2 className="text-lg font-semibold">
            Leave household
          </h2>

          {isOwner && hasOtherMembers ? (
            <p className="mt-2 text-sm text-gray-500">
              Transfer ownership before leaving this household.
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-gray-500">
                {isOwner
                  ? "Leaving will permanently delete this household because you are the only member."
                  : "You will lose access to this household and its expenses."}
              </p>

              <LeaveHouseholdForm householdId={household.id} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}