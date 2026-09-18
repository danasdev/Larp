/*
  Warnings:

  - Added the required column `pinLookup` to the `Team` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL DEFAULT '#F5B301',
    "emblem" TEXT,
    "pinHash" TEXT NOT NULL,
    "pinLookup" TEXT NOT NULL,
    "pinUpdatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "maxMembers" INTEGER NOT NULL DEFAULT 6,
    "cohortId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Team_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Team" ("code", "cohortId", "color", "createdAt", "description", "emblem", "id", "maxMembers", "name", "pinHash", "pinUpdatedAt", "status", "updatedAt") SELECT "code", "cohortId", "color", "createdAt", "description", "emblem", "id", "maxMembers", "name", "pinHash", "pinUpdatedAt", "status", "updatedAt" FROM "Team";
DROP TABLE "Team";
ALTER TABLE "new_Team" RENAME TO "Team";
CREATE UNIQUE INDEX "Team_code_key" ON "Team"("code");
CREATE UNIQUE INDEX "Team_pinLookup_key" ON "Team"("pinLookup");
CREATE INDEX "Team_cohortId_idx" ON "Team"("cohortId");
CREATE INDEX "Team_status_idx" ON "Team"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
