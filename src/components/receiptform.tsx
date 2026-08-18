"use client";

import { useActionState, useState } from "react";
import { createReceipt } from "@/app/actions";
import Image from "next/image";
import { createWorker } from "tesseract.js";

type Member = {
  id: string;
  name: string;
};

type ReceiptItem = {
  name: string;
  amount: string;
  participantIds: string[];
};

type ReceiptFormProps = {
  householdId: string;
  currentUserId: string;
  members: Member[];
};

export default function ReceiptForm({
  householdId,
  currentUserId,
  members,
}: ReceiptFormProps) {
  type ReceiptState = {
    error: string | null;
  };

  const [ocrError, setOcrError] = useState<string | null>(null);

  const initialState: ReceiptState = {
    error: null,
  };

  const [state, formAction, pending] = useActionState(
    async (
      _prevState: ReceiptState,
      formData: FormData
    ): Promise<ReceiptState> => {
      return await createReceipt(formData);
    },
    initialState
  );

  const [items, setItems] = useState<ReceiptItem[]>([
    {
      name: "",
      amount: "",
      participantIds: members.map((member) => member.id),
    },
  ]);

  const [receiptImage, setReceiptImage] =
    useState<string | null>(null);

  const [selectedFile, setSelectedFile] =
    useState<File | null>(null);

  const [ocrText, setOcrText] = useState("");
  const [isAnalyzing, setIsAnalyzing] =
    useState(false);

  const [tax, setTax] = useState("");
  const [tip, setTip] = useState("");
  const [fees, setFees] = useState("");
  const [discount, setDiscount] = useState("");

  const [scannedSubtotal, setScannedSubtotal] =
    useState("");

  const [scannedTotal, setScannedTotal] =
    useState("");

  function addItem() {
    setItems([
      ...items,
      {
        name: "",
        amount: "",
        participantIds: members.map(
          (member) => member.id
        ),
      },
    ]);
  }

  function removeItem(index: number) {
    setItems(
      items.filter(
        (_, itemIndex) => itemIndex !== index
      )
    );
  }

  function updateItem(
    index: number,
    field: "name" | "amount",
    value: string
  ) {
    const updatedItems = [...items];

    updatedItems[index] = {
      ...updatedItems[index],
      [field]: value,
    };

    setItems(updatedItems);
  }

  function toggleParticipant(
    itemIndex: number,
    userId: string
  ) {
    const updatedItems = [...items];
    const item = updatedItems[itemIndex];

    const isSelected =
      item.participantIds.includes(userId);

    updatedItems[itemIndex] = {
      ...item,
      participantIds: isSelected
        ? item.participantIds.filter(
            (id) => id !== userId
          )
        : [...item.participantIds, userId],
    };

    setItems(updatedItems);
  }

  function handleImageChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      setReceiptImage(null);
      return;
    }

    setSelectedFile(file);

    const imageUrl =
      URL.createObjectURL(file);

    setReceiptImage(imageUrl);
  }

  async function analyzeReceipt() {
    if (!selectedFile) {
      return;
    }

    setIsAnalyzing(true);
    setOcrError(null);

    let worker;

    try {
      worker = await createWorker("eng");

      const result =
        await worker.recognize(selectedFile);

      const text = result.data.text;

      setOcrText(text);

      const parsedItems =
        parseReceiptText(text);

      if (parsedItems.length > 0) {
        setItems(parsedItems);
      } else {
        setOcrError(
          "No receipt items could be detected. Try another image or enter the items manually."
        );
      }
    } catch (error) {
      console.error(
        "Failed to analyze receipt:",
        error
      );

      setOcrError(
        "Couldn’t scan the receipt. Try another image or enter the items manually."
      );
    } finally {
      if (worker) {
        await worker.terminate();
      }

      setIsAnalyzing(false);
    }
  }

  function parseReceiptText(text: string) {
    const ignoredWords = [
      "subtotal",
      "sub total",
      "tax",
      "total",
      "change",
      "cash",
      "visa",
      "mastercard",
      "amex",
      "balance",
      "amount due",
      "payment",
      "credit",
      "debit",
      "card",
      "tender",
      "savings",
      "tip",
      "gratuity",
      "service fee",
      "service charge",
      "delivery fee",
      "fee",
      "discount",
      "coupon",
      "promo",
    ];

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    setScannedSubtotal("");
    setScannedTotal("");
    setTax("");
    setTip("");
    setFees("");
    setDiscount("");

    for (const line of lines) {
      const subtotalMatch = line.match(
        /^sub\s*total\s*[:\-]?\s*\$?(\d+\.\d{2})$/i
      );

      if (subtotalMatch) {
        setScannedSubtotal(
          subtotalMatch[1]
        );
        continue;
      }

      const taxMatch = line.match(
        /^(?:sales\s+)?tax\s*[:\-]?\s*\$?(\d+\.\d{2})$/i
      );

      if (taxMatch) {
        setTax(taxMatch[1]);
        continue;
      }

      const tipMatch = line.match(
        /^(?:tip|gratuity)\s*[:\-]?\s*\$?(\d+\.\d{2})$/i
      );

      if (tipMatch) {
        setTip(tipMatch[1]);
        continue;
      }

      const feeMatch = line.match(
        /^(?:service\s+fee|service\s+charge|delivery\s+fee|fee)\s*[:\-]?\s*\$?(\d+\.\d{2})$/i
      );

      if (feeMatch) {
        setFees(feeMatch[1]);
        continue;
      }

      const discountMatch = line.match(
        /^(?:discount|coupon|promo)\s*[:\-]?\s*-?\$?(\d+\.\d{2})$/i
      );

      if (discountMatch) {
        setDiscount(
          discountMatch[1]
        );
        continue;
      }

      const totalMatch = line.match(
        /^(?:grand\s+)?total\s*[:\-]?\s*\$?(\d+\.\d{2})$/i
      );

      if (totalMatch) {
        setScannedTotal(totalMatch[1]);
      }
    }

    const parsedItems: ReceiptItem[] = [];

    for (const line of lines) {
      const lowerLine =
        line.toLowerCase();

      if (
        ignoredWords.some((word) =>
          lowerLine.startsWith(word)
        )
      ) {
        continue;
      }

      const match = line.match(
        /^(.*?)\s+\$?(\d+\.\d{2})(?:\s*[A-Za-z]*)?$/
      );

      if (!match) {
        continue;
      }

      const name = match[1]
        .replace(/[.\-_]{2,}/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const amount = match[2];

      if (
        !name ||
        name.length < 2 ||
        /^\d+$/.test(name)
      ) {
        continue;
      }

      parsedItems.push({
        name,
        amount,
        participantIds: members.map(
          (member) => member.id
        ),
      });
    }

    return parsedItems;
  }

  const calculatedSubtotal =
    items.reduce((total, item) => {
      const amount =
        Number(item.amount);

      return (
        total +
        (Number.isFinite(amount)
          ? amount
          : 0)
      );
    }, 0);

  const taxAmount =
    Number(tax) || 0;

  const tipAmount =
    Number(tip) || 0;

  const feesAmount =
    Number(fees) || 0;

  const discountAmount =
    Number(discount) || 0;

  const calculatedTotal =
    calculatedSubtotal +
    taxAmount +
    tipAmount +
    feesAmount -
    discountAmount;

  const subtotalMatches =
    scannedSubtotal !== "" &&
    Math.abs(
      calculatedSubtotal -
        Number(scannedSubtotal)
    ) < 0.01;

  const totalMatches =
    scannedTotal !== "" &&
    Math.abs(
      calculatedTotal -
        Number(scannedTotal)
    ) < 0.01;

  return (
    <form
      action={formAction}
      className="mt-8 rounded-xl border bg-white p-6"
    >
      <input
        type="hidden"
        name="householdId"
        value={householdId}
      />

      <input
        type="hidden"
        name="items"
        value={JSON.stringify(items)}
      />

      {/* Receipt image */}
      <div>
        <label
          htmlFor="receiptImage"
          className="text-sm font-medium"
        >
          Receipt image
        </label>

        <input
          id="receiptImage"
          name="receiptImage"
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />

        {receiptImage && (
          <div className="relative mt-4 h-80 w-full overflow-hidden rounded-lg border bg-gray-50">
            <Image
              src={receiptImage}
              alt="Receipt preview"
              fill
              unoptimized
              className="object-contain"
            />
          </div>
        )}

        {selectedFile && (
          <button
            type="button"
            onClick={analyzeReceipt}
            disabled={isAnalyzing}
            className="mt-4 rounded-lg bg-black px-5 py-3 text-sm font-medium text-white disabled:bg-gray-400"
          >
            {isAnalyzing
              ? "Analyzing Receipt..."
              : "Analyze Receipt"}
          </button>
          
        )}
        {ocrError && (
          <p className="mt-2 text-sm text-red-600">
            {ocrError}
          </p>
        )}

        {ocrText && (
          <div className="mt-4 rounded-lg border bg-gray-50 p-4">
            <p className="text-sm font-medium">
              Extracted text
            </p>

            <pre className="mt-3 whitespace-pre-wrap text-sm text-gray-600">
              {ocrText}
            </pre>
          </div>
        )}
      </div>

      {/* Merchant */}
      <div className="mt-6">
        <label
          htmlFor="merchant"
          className="text-sm font-medium"
        >
          Merchant
        </label>

        <input
          id="merchant"
          name="merchant"
          type="text"
          placeholder="H-E-B"
          className="mt-2 w-full rounded-lg border px-4 py-3"
        />
      </div>

      {/* Adjustments */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="tax"
            className="text-sm font-medium"
          >
            Tax
          </label>

          <input
            id="tax"
            name="tax"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={tax}
            onChange={(event) =>
              setTax(event.target.value)
            }
            className="mt-2 w-full rounded-lg border px-4 py-3"
          />
        </div>

        <div>
          <label
            htmlFor="tip"
            className="text-sm font-medium"
          >
            Tip
          </label>

          <input
            id="tip"
            name="tip"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={tip}
            onChange={(event) =>
              setTip(event.target.value)
            }
            className="mt-2 w-full rounded-lg border px-4 py-3"
          />
        </div>

        <div>
          <label
            htmlFor="fees"
            className="text-sm font-medium"
          >
            Fees
          </label>

          <input
            id="fees"
            name="fees"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={fees}
            onChange={(event) =>
              setFees(event.target.value)
            }
            className="mt-2 w-full rounded-lg border px-4 py-3"
          />
        </div>

        <div>
          <label
            htmlFor="discount"
            className="text-sm font-medium"
          >
            Discount
          </label>

          <input
            id="discount"
            name="discount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={discount}
            onChange={(event) =>
              setDiscount(event.target.value)
            }
            className="mt-2 w-full rounded-lg border px-4 py-3"
          />
        </div>
      </div>

      {/* Totals */}
      <div className="mt-6 rounded-lg bg-gray-50 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">
            Subtotal
          </span>

          <span className="font-medium">
            $
            {calculatedSubtotal.toFixed(
              2
            )}
          </span>
        </div>

        <div className="mt-2 flex justify-between">
          <span className="text-gray-500">
            Tax
          </span>

          <span>
            ${taxAmount.toFixed(2)}
          </span>
        </div>

        {feesAmount > 0 && (
          <div className="mt-2 flex justify-between">
            <span className="text-gray-500">
              Fees
            </span>

            <span>
              ${feesAmount.toFixed(2)}
            </span>
          </div>
        )}

        {tipAmount > 0 && (
          <div className="mt-2 flex justify-between">
            <span className="text-gray-500">
              Tip
            </span>

            <span>
              ${tipAmount.toFixed(2)}
            </span>
          </div>
        )}

        {discountAmount > 0 && (
          <div className="mt-2 flex justify-between">
            <span className="text-gray-500">
              Discount
            </span>

            <span>
              -$
              {discountAmount.toFixed(2)}
            </span>
          </div>
        )}

        <div className="mt-3 flex justify-between border-t pt-3">
          <span className="font-medium">
            Total
          </span>

          <span className="font-semibold">
            $
            {calculatedTotal.toFixed(
              2
            )}
          </span>
        </div>
      </div>

      {/* OCR subtotal check */}
      {scannedSubtotal && (
        <div
          className={`mt-4 rounded-lg border p-4 text-sm ${
            subtotalMatches
              ? "bg-green-50"
              : "bg-yellow-50"
          }`}
        >
          {subtotalMatches ? (
            <p>
              ✓ Item subtotal matches
              scanned subtotal of $
              {Number(
                scannedSubtotal
              ).toFixed(2)}
            </p>
          ) : (
            <div>
              <p className="font-medium">
                Item subtotal does not
                match.
              </p>

              <p className="mt-1">
                Scanned subtotal: $
                {Number(
                  scannedSubtotal
                ).toFixed(2)}
              </p>

              <p>
                Calculated subtotal: $
                {calculatedSubtotal.toFixed(
                  2
                )}
              </p>
            </div>
          )}
        </div>
      )}

      {/* OCR total check */}
      {scannedTotal && (
        <div
          className={`mt-4 rounded-lg border p-4 text-sm ${
            totalMatches
              ? "bg-green-50"
              : "bg-yellow-50"
          }`}
        >
          {totalMatches ? (
            <p>
              ✓ Receipt total matches
              scanned total of $
              {Number(
                scannedTotal
              ).toFixed(2)}
            </p>
          ) : (
            <div>
              <p className="font-medium">
                Receipt total does not
                match.
              </p>

              <p className="mt-1">
                Scanned total: $
                {Number(
                  scannedTotal
                ).toFixed(2)}
              </p>

              <p>
                Calculated total: $
                {calculatedTotal.toFixed(
                  2
                )}
              </p>

              <p className="mt-2 text-gray-600">
                Check the items,
                tax, fees, tip, or
                discount.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Paid by */}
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
          defaultValue={currentUserId}
          className="mt-2 w-full rounded-lg border bg-white px-4 py-3"
        >
          {members.map((member) => (
            <option
              key={member.id}
              value={member.id}
            >
              {member.name}
            </option>
          ))}
        </select>
      </div>

      {/* Receipt items */}
      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            Receipt items
          </h2>

          <button
            type="button"
            onClick={addItem}
            className="rounded-lg border px-4 py-2 text-sm font-medium"
          >
            + Add Item
          </button>
        </div>

        <div className="mt-4 space-y-6">
          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-lg border p-5"
            >
              <div className="grid grid-cols-[1fr_140px] gap-3">
                <input
                  type="text"
                  placeholder="Item name"
                  value={item.name}
                  onChange={(event) =>
                    updateItem(
                      index,
                      "name",
                      event.target.value
                    )
                  }
                  className="rounded-lg border px-4 py-3"
                  required
                />

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={item.amount}
                  onChange={(event) =>
                    updateItem(
                      index,
                      "amount",
                      event.target.value
                    )
                  }
                  className="rounded-lg border px-4 py-3"
                  required
                />
              </div>

              <div className="mt-4">
                <p className="text-sm font-medium">
                  Split this item
                  between
                </p>

                <div className="mt-3 flex flex-wrap gap-4">
                  {members.map(
                    (member) => (
                      <label
                        key={member.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={item.participantIds.includes(
                            member.id
                          )}
                          onChange={() =>
                            toggleParticipant(
                              index,
                              member.id
                            )
                          }
                        />

                        {member.name}
                      </label>
                    )
                  )}
                </div>
              </div>

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    removeItem(index)
                  }
                  className="mt-4 text-sm text-gray-500 underline"
                >
                  Remove item
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {state.error && (
        <p className="mt-4 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-8 w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save Receipt"}
      </button>
    </form>
  );
}