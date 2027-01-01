/*
  The old link between a piece of fabric and its project goes (G-5). `Project.fabricId` has been the
  link since 20270101180000_project_fabric, and that migration's trigger copied across whatever the
  deployment before it still wrote here.

  Nothing is copied again: this column has been out of date since the first piece moved after that
  deployment. The code live while this runs has no name for the column, so no read or write of it
  fails.

  The triggers and their function go first: the triggers name the column, so it cannot be dropped
  under them. `schema.prisma` has no words for either, so `check:migrations` cannot see them go.

  Dropping the key needs both tables to itself, and the app's saves reach them in either order: an
  edit holds the project first, a new piece the fabric. Taking one and waiting for the other could
  deadlock with a save, and a migration that fails stops every later deploy. So it takes both at
  once or neither, and tries again.
*/

BEGIN;

DO $$
BEGIN
  LOOP
    BEGIN
      LOCK TABLE "Project", "Fabric" IN ACCESS EXCLUSIVE MODE NOWAIT;
      EXIT;
    EXCEPTION WHEN lock_not_available THEN
      PERFORM pg_sleep(0.1);
    END;
  END LOOP;
END;
$$;

DROP TRIGGER "Fabric_old_link_added" ON "Fabric";
DROP TRIGGER "Fabric_old_link_changed" ON "Fabric";
DROP FUNCTION "copy_old_fabric_link"();

-- DropForeignKey
ALTER TABLE "Fabric" DROP CONSTRAINT "Fabric_linkedProjectId_fkey";

-- DropIndex
DROP INDEX "Fabric_linkedProjectId_key";

-- AlterTable
ALTER TABLE "Fabric" DROP COLUMN "linkedProjectId";

COMMIT;
