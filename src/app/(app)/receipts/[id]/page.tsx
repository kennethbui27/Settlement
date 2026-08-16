import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentuser";
import { prisma } from "@/lib/prisma";

export default async function ReceiptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const receipt = await prisma.receipt.findFirst({
    where: {
      id,
      household: {
        members: {
          some: {
            userId: user.id,
          },
        },
      },
    },
    include: {
      household: true,
      paidBy: true,
      items: {
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  });

  if (!receipt) {
    notFound();
  }

  return (
    <div className="px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-gray-500">
          {receipt.household.name}
        </p>

        <div className="mt-2 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              {receipt.merchant || "Receipt"}
            </h1>

            <p className="mt-2 text-gray-500">
              Paid by {receipt.paidBy.name}
            </p>
          </div>

          <p className="text-3xl font-bold">
            ${Number(receipt.total ?? 0).toFixed(2)}
          </p>
        </div>

        <div className="mt-8 space-y-4">
          {receipt.items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">
                  {item.name}
                </h2>

                <span className="font-medium">
                  ${Number(item.amount).toFixed(2)}
                </span>
              </div>

              <div className="mt-3">
                <p className="text-sm text-gray-500">
                  Split between
                </p>

                <p className="mt-1 text-sm">
                  {item.participants
                    .map(
                      (participant) =>
                        participant.user.name
                    )
                    .join(", ")}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-sm text-gray-400">
          Added {receipt.createdAt.toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}