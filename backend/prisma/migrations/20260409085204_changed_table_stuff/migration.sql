/*
  Warnings:

  - You are about to drop the column `seats` on the `Table` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[tableId]` on the table `Order` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `floorId` to the `Table` table without a default value. This is not possible if the table is not empty.
  - Added the required column `h` to the `Table` table without a default value. This is not possible if the table is not empty.
  - Added the required column `w` to the `Table` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TableShape" AS ENUM ('square', 'rect', 'round');

-- AlterTable
ALTER TABLE "Table" DROP COLUMN "seats",
ADD COLUMN     "floorId" INTEGER NOT NULL,
ADD COLUMN     "h" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "shape" "TableShape" NOT NULL DEFAULT 'square',
ADD COLUMN     "w" DOUBLE PRECISION NOT NULL;

-- CreateTable
CREATE TABLE "Floor" (
    "id" SERIAL NOT NULL,
    "label" TEXT NOT NULL,
    "restaurantId" INTEGER NOT NULL,

    CONSTRAINT "Floor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Order_tableId_key" ON "Order"("tableId");

-- AddForeignKey
ALTER TABLE "Floor" ADD CONSTRAINT "Floor_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Table" ADD CONSTRAINT "Table_floorId_fkey" FOREIGN KEY ("floorId") REFERENCES "Floor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
