-- AlterTable
ALTER TABLE "User" ADD COLUMN     "neonAuthUserId" TEXT,
ALTER COLUMN "name" SET NOT NULL,
ALTER COLUMN "email" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_neonAuthUserId_key" ON "User"("neonAuthUserId");
