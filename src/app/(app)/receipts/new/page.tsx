import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";
import ReceiptForm from "@/components/receiptform";
import { getActiveHousehold } from "@/lib/activehousehold";

export default async function NewReceiptPage() {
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

  const members = household.members.map((member) => ({
    id: member.user.id,
    name: member.user.name,
  }));

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold">
          Add receipt
        </h1>

        <p className="mt-2 text-gray-500">
          Add and split receipt items for {household.name}.
        </p>

        <ReceiptForm
          householdId={household.id}
          currentUserId={user.id}
          members={members}
        />
      </div>
    </div>
  );
}