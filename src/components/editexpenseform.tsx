"use client";

import {
  useActionState,
  useState,
} from "react";

import {
  updateExpense,
} from "@/app/actions";

type Member = {
  id: string;
  name: string;
};

type ExistingShare = {
  userId: string;
  amount: number;
};

type EditExpenseFormProps = {
  expenseId: string;
  description: string;
  amount: number;
  paidById: string;
  splitMethod: string;
  members: Member[];
  shares: ExistingShare[];
};

const initialState = {
  error: null as string | null,
};

export default function EditExpenseForm({
  expenseId,
  description,
  amount,
  paidById,
  splitMethod:
    initialSplitMethod,
  members,
  shares,
}: EditExpenseFormProps) {
  const updateExpenseWithId =
    updateExpense.bind(
      null,
      expenseId
    );

  const [
    state,
    formAction,
    isPending,
  ] = useActionState(
    updateExpenseWithId,
    initialState
  );

  const [
    splitMethod,
    setSplitMethod,
  ] = useState(
    initialSplitMethod ||
      "equal"
  );

  const [
    amountInput,
    setAmountInput,
  ] = useState(
    amount.toFixed(2)
  );

  const [
    selectedIds,
    setSelectedIds,
  ] = useState<string[]>(
    shares.map(
      (share) =>
        share.userId
    )
  );

  const [
    exactAmounts,
    setExactAmounts,
  ] = useState<
    Record<string, string>
  >(() => {
    const values: Record<
      string,
      string
    > = {};

    for (
      const share of shares
    ) {
      values[
        share.userId
      ] =
        share.amount.toFixed(2);
    }

    return values;
  });

  const [
    percentages,
    setPercentages,
  ] = useState<
    Record<string, string>
  >(() => {
    const values: Record<
      string,
      string
    > = {};

    if (amount > 0) {
      for (
        const share of shares
      ) {
        values[
          share.userId
        ] = (
          (share.amount /
            amount) *
          100
        ).toFixed(2);
      }
    }

    return values;
  });

  function toggleParticipant(
    userId: string
  ) {
    setSelectedIds(
      (current) =>
        current.includes(
          userId
        )
          ? current.filter(
              (id) =>
                id !==
                userId
            )
          : [
              ...current,
              userId,
            ]
    );
  }

  const totalAmount =
    Number(amountInput) || 0;

  const exactTotal =
    selectedIds.reduce(
      (total, userId) =>
        total +
        (Number(
          exactAmounts[
            userId
          ]
        ) || 0),
      0
    );

  const percentageTotal =
    selectedIds.reduce(
      (total, userId) =>
        total +
        (Number(
          percentages[
            userId
          ]
        ) || 0),
      0
    );

  const exactDifference =
    totalAmount -
    exactTotal;

  const exactIsValid =
    Math.abs(
      exactDifference
    ) < 0.005;

  const percentageIsValid =
    Math.abs(
      percentageTotal -
        100
    ) < 0.001;

  const splitIsValid =
    selectedIds.length > 0 &&
    (
      splitMethod ===
        "equal" ||
      (
        splitMethod ===
          "exact" &&
        exactIsValid
      ) ||
      (
        splitMethod ===
          "percentage" &&
        percentageIsValid
      )
    );

  return (
    <form
      action={formAction}
      className="mt-8 rounded-xl border bg-white p-6"
    >
      <input
        type="hidden"
        name="splitMethod"
        value={splitMethod}
      />

      <input
        type="hidden"
        name="participants"
        value={JSON.stringify(
          selectedIds
        )}
      />

      <input
        type="hidden"
        name="exactAmounts"
        value={JSON.stringify(
          exactAmounts
        )}
      />

      <input
        type="hidden"
        name="percentages"
        value={JSON.stringify(
          percentages
        )}
      />

      <div>
        <label
          htmlFor="description"
          className="text-sm font-medium"
        >
          Description
        </label>

        <input
          id="description"
          name="description"
          type="text"
          required
          defaultValue={
            description
          }
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />
      </div>

      <div className="mt-6">
        <label
          htmlFor="amount"
          className="text-sm font-medium"
        >
          Amount
        </label>

        <input
          id="amount"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          required
          value={
            amountInput
          }
          onChange={(
            event
          ) =>
            setAmountInput(
              event.target.value
            )
          }
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />
      </div>

      <div className="mt-6">
        <label
          htmlFor="paidById"
          className="text-sm font-medium"
        >
          Paid by
        </label>

        <select
          id="paidById"
          name="paidById"
          defaultValue={
            paidById
          }
          className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
        >
          {members.map(
            (member) => (
              <option
                key={
                  member.id
                }
                value={
                  member.id
                }
              >
                {
                  member.name
                }
              </option>
            )
          )}
        </select>
      </div>

      <div className="mt-6">
        <p className="text-sm font-medium">
          Split method
        </p>

        <div className="mt-3 flex gap-3">
          {[
            "equal",
            "exact",
            "percentage",
          ].map(
            (method) => (
              <button
                key={
                  method
                }
                type="button"
                onClick={() =>
                  setSplitMethod(
                    method
                  )
                }
                className={`rounded-lg border px-4 py-2 text-sm ${
                  splitMethod ===
                  method
                    ? "bg-black text-white"
                    : "bg-white"
                }`}
              >
                {method ===
                "equal"
                  ? "Equal"
                  : method ===
                      "exact"
                    ? "Exact amounts"
                    : "Percentage"}
              </button>
            )
          )}
        </div>
      </div>

      <div className="mt-6">
        <p className="text-sm font-medium">
          Split between
        </p>

        <div className="mt-3 space-y-4">
          {members.map(
            (member) => {
              const selected =
                selectedIds.includes(
                  member.id
                );

              return (
                <div
                  key={
                    member.id
                  }
                  className="flex items-center gap-4"
                >
                  <label className="flex flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={
                        selected
                      }
                      onChange={() =>
                        toggleParticipant(
                          member.id
                        )
                      }
                    />

                    <span>
                      {
                        member.name
                      }
                    </span>
                  </label>

                  {selected &&
                    splitMethod ===
                      "exact" && (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={
                          exactAmounts[
                            member
                              .id
                          ] ??
                          ""
                        }
                        onChange={(
                          event
                        ) =>
                          setExactAmounts(
                            {
                              ...exactAmounts,
                              [member.id]:
                                event
                                  .target
                                  .value,
                            }
                          )
                        }
                        className="w-28 rounded-lg border px-3 py-2"
                      />
                    )}

                  {selected &&
                    splitMethod ===
                      "percentage" && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          placeholder="0"
                          value={
                            percentages[
                              member
                                .id
                            ] ??
                            ""
                          }
                          onChange={(
                            event
                          ) =>
                            setPercentages(
                              {
                                ...percentages,
                                [member.id]:
                                  event
                                    .target
                                    .value,
                              }
                            )
                          }
                          className="w-24 rounded-lg border px-3 py-2"
                        />

                        <span>
                          %
                        </span>
                      </div>
                    )}
                </div>
              );
            }
          )}
        </div>

        {splitMethod ===
          "exact" &&
          totalAmount >
            0 &&
          !exactIsValid && (
            <p className="mt-4 text-sm text-red-600">
              {exactDifference >
              0
                ? `Splits are $${exactDifference.toFixed(
                    2
                  )} short of the $${totalAmount.toFixed(
                    2
                  )} total.`
                : `Splits are $${Math.abs(
                    exactDifference
                  ).toFixed(
                    2
                  )} over the $${totalAmount.toFixed(
                    2
                  )} total.`}
            </p>
          )}

        {splitMethod ===
          "percentage" &&
          !percentageIsValid && (
            <p className="mt-4 text-sm text-red-600">
              Percentages must
              add up to
              100%. Currently{" "}
              {percentageTotal.toFixed(
                2
              )}
              %.
            </p>
          )}

        {selectedIds.length ===
          0 && (
          <p className="mt-4 text-sm text-red-600">
            Select at least one
            person.
          </p>
        )}
      </div>

      {state.error && (
        <div className="mt-6 rounded-lg border p-4">
          <p className="text-sm text-red-600">
            {state.error}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={
          !splitIsValid ||
          totalAmount <=
            0 ||
          isPending
        }
        className="mt-8 w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending
          ? "Saving..."
          : "Save changes"}
      </button>
    </form>
  );
}