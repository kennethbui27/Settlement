import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import {
  getHouseholdBalances,
  simplifyBalances,
} from "@/lib/balances";
import { confirmSettlement } from "@/app/actions";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function SettleUpPage() {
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

  const balances = await getHouseholdBalances(household.id);
  const settlements = simplifyBalances(balances);

  const memberNames = new Map(
    household.members.map((member) => [
      member.user.id,
      member.user.name,
    ])
  );

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold">Settle Up</h1>

        <p className="mt-2 text-gray-500">
          Optimized payments for {household.name}.
        </p>

        <div className="mt-8 rounded-xl border bg-white p-6">
          {settlements.length === 0 ? (
            <p className="text-gray-500">
              Everyone is settled up.
            </p>
          ) : (
            <div className="space-y-5">
              {settlements.map((settlement, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between border-b pb-5 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p>
                      <span className="font-medium">
                        {memberNames.get(settlement.fromUserId)}
                      </span>

                      {" owes "}

                      <span className="font-medium">
                        {memberNames.get(settlement.toUserId)}
                      </span>
                    </p>

                    <p className="mt-1 text-lg font-semibold">
                      ${(settlement.amountCents / 100).toFixed(2)}
                    </p>
                  </div>

                  {settlement.toUserId === user.id && (
                    <form
                      action={confirmSettlement.bind(
                        null,
                        household.id,
                        settlement.fromUserId,
                        settlement.toUserId
                      )}
                      className="flex items-center gap-2"
                    >
                      <div className="flex items-center rounded-lg border px-3">
                        <span className="text-gray-500">$</span>

                        <input
                          type="number"
                          name="amount"
                          min="0.01"
                          max={(settlement.amountCents / 100).toFixed(2)}
                          step="0.01"
                          defaultValue={(
                            settlement.amountCents / 100
                          ).toFixed(2)}
                          className="w-24 px-2 py-2 outline-none"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
                      >
                        Mark as Settled
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}