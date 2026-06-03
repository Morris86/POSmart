/*
  Warnings:

  - You are about to drop the column `menuItemId` on the `MenuItemOption` table. All the data in the column will be lost.
  - You are about to drop the column `optionGroupId` on the `MenuItemOption` table. All the data in the column will be lost.
  - You are about to drop the column `menuItemId` on the `MenuItemOptionGroup` table. All the data in the column will be lost.
  - You are about to drop the column `totalCost` on the `Order` table. All the data in the column will be lost.
  - Added the required column `basePrice` to the `OrderItem` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `OrderItem` table without a default value. This is not possible if the table is not empty.
  - Added the required column `totalPrice` to the `OrderItem` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "MenuItem" DROP CONSTRAINT "MenuItem_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "MenuItemOption" DROP CONSTRAINT "MenuItemOption_menuItemId_fkey";

-- DropForeignKey
ALTER TABLE "MenuItemOption" DROP CONSTRAINT "MenuItemOption_optionGroupId_fkey";

-- DropForeignKey
ALTER TABLE "MenuItemOptionGroup" DROP CONSTRAINT "MenuItemOptionGroup_menuItemId_fkey";

-- DropIndex
DROP INDEX "Table_number_key";

-- AlterTable
ALTER TABLE "MenuItem" ALTER COLUMN "categoryId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "MenuItemOption" DROP COLUMN "menuItemId",
DROP COLUMN "optionGroupId";

-- AlterTable
ALTER TABLE "MenuItemOptionGroup" DROP COLUMN "menuItemId";

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "totalCost",
ADD COLUMN     "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "tax" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "total" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "basePrice" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "totalPrice" DOUBLE PRECISION NOT NULL;

-- CreateTable
CREATE TABLE "OrderItemOption" (
    "id" SERIAL NOT NULL,
    "orderItemId" INTEGER NOT NULL,
    "menuItemOptionId" INTEGER,
    "name" TEXT NOT NULL,
    "priceChange" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "OrderItemOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_UngroupedOptions" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_UngroupedOptions_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_MenuItemGroups" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_MenuItemGroups_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_GroupContainsItems" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_GroupContainsItems_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_GroupedOptions" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_GroupedOptions_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_UngroupedOptions_B_index" ON "_UngroupedOptions"("B");

-- CreateIndex
CREATE INDEX "_MenuItemGroups_B_index" ON "_MenuItemGroups"("B");

-- CreateIndex
CREATE INDEX "_GroupContainsItems_B_index" ON "_GroupContainsItems"("B");

-- CreateIndex
CREATE INDEX "_GroupedOptions_B_index" ON "_GroupedOptions"("B");

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "MenuCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItemOption" ADD CONSTRAINT "OrderItemOption_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItemOption" ADD CONSTRAINT "OrderItemOption_menuItemOptionId_fkey" FOREIGN KEY ("menuItemOptionId") REFERENCES "MenuItemOption"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UngroupedOptions" ADD CONSTRAINT "_UngroupedOptions_A_fkey" FOREIGN KEY ("A") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UngroupedOptions" ADD CONSTRAINT "_UngroupedOptions_B_fkey" FOREIGN KEY ("B") REFERENCES "MenuItemOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MenuItemGroups" ADD CONSTRAINT "_MenuItemGroups_A_fkey" FOREIGN KEY ("A") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MenuItemGroups" ADD CONSTRAINT "_MenuItemGroups_B_fkey" FOREIGN KEY ("B") REFERENCES "MenuItemOptionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GroupContainsItems" ADD CONSTRAINT "_GroupContainsItems_A_fkey" FOREIGN KEY ("A") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GroupContainsItems" ADD CONSTRAINT "_GroupContainsItems_B_fkey" FOREIGN KEY ("B") REFERENCES "MenuItemOptionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GroupedOptions" ADD CONSTRAINT "_GroupedOptions_A_fkey" FOREIGN KEY ("A") REFERENCES "MenuItemOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GroupedOptions" ADD CONSTRAINT "_GroupedOptions_B_fkey" FOREIGN KEY ("B") REFERENCES "MenuItemOptionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
