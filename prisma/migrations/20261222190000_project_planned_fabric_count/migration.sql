/*
  A project's own fabric count, for the count Beth settles before she picks the piece of fabric
  (D-79, D-113). Nullable, and nothing is written: every existing project has no count of its own
  and keeps working out its needs from its fabric, or 14, exactly as before.
*/

BEGIN;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "plannedFabricCount" INTEGER;

COMMIT;
