-- AlterTable
ALTER TABLE "Receipt" ADD COLUMN     "discount" DECIMAL(10,2),
ADD COLUMN     "fees" DECIMAL(10,2),
ADD COLUMN     "tip" DECIMAL(10,2);
