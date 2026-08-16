-- CreateTable
CREATE TABLE "RecurringExpenseParticipant" (
    "id" TEXT NOT NULL,
    "recurringExpenseId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "RecurringExpenseParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecurringExpenseParticipant_recurringExpenseId_userId_key" ON "RecurringExpenseParticipant"("recurringExpenseId", "userId");

-- AddForeignKey
ALTER TABLE "RecurringExpenseParticipant" ADD CONSTRAINT "RecurringExpenseParticipant_recurringExpenseId_fkey" FOREIGN KEY ("recurringExpenseId") REFERENCES "RecurringExpense"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringExpenseParticipant" ADD CONSTRAINT "RecurringExpenseParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
