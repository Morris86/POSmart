/*
  Warnings:

  - The values [CASHIER,MANAGER] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `groupId` on the `MenuItemOption` table. All the data in the column will be lost.
  - You are about to drop the column `priceModifier` on the `MenuItemOption` table. All the data in the column will be lost.
  - Added the required column `description` to the `MenuItem` table without a default value. This is not possible if the table is not empty.
  - Added the required column `priceDelta` to the `MenuItemOption` table without a default value. This is not possible if the table is not empty.
  - Made the column `address` on table `Restaurant` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `x` to the `Table` table without a default value. This is not possible if the table is not empty.
  - Added the required column `y` to the `Table` table without a default value. This is not possible if the table is not empty.
  - Added the required column `password` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('OWNER', 'SERVER');
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "MenuItemOption" DROP CONSTRAINT "MenuItemOption_groupId_fkey";

-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN     "description" TEXT NOT NULL,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "MenuItemOption" DROP COLUMN "groupId",
DROP COLUMN "priceModifier",
ADD COLUMN     "menuItemId" INTEGER,
ADD COLUMN     "optionGroupId" INTEGER,
ADD COLUMN     "priceDelta" DOUBLE PRECISION NOT NULL;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "totalCost" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "Restaurant" ALTER COLUMN "address" SET NOT NULL;

-- AlterTable
ALTER TABLE "Table" ADD COLUMN     "x" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "y" DOUBLE PRECISION NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "password" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "MenuItemOption" ADD CONSTRAINT "MenuItemOption_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItemOption" ADD CONSTRAINT "MenuItemOption_optionGroupId_fkey" FOREIGN KEY ("optionGroupId") REFERENCES "MenuItemOptionGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
