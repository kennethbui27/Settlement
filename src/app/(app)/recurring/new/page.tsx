import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import CreateRecurringForm from "@/components/createrecurringform";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function NewRecurringExpensePage() {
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

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold">
          Add recurring expense
        </h1>

        <p className="mt-2 text-gray-500">
          Add a repeating bill for {household.name}.
        </p>

        <CreateRecurringForm
          householdId={household.id}
          members={household.members}
          currentUserId={user.id}
        />
      </div>
    </div>
  );
}