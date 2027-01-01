/*
  The link between a project and its piece of fabric moves onto the project (G-4), so that a piece
  can later hold several projects.

  1. `Project.fabricId`, with a key that clears it when the piece is deleted, as the old link went
     with the piece.
  2. A trigger that copies every write of the old column onto the new one. The code already deployed
     goes on writing the old column until this PR's deployment is live, and for as long as it takes
     if that deployment fails. `schema.prisma` has no words for a trigger, so `check:migrations`
     cannot see it. It goes when the old column does (G-5).
  3. Every existing link, copied. Last, because creating the trigger locks "Fabric" against writes
     until this commits: a link saved before the lock is copied here, one saved after it is copied
     by the trigger, and none falls between.

  The old column keeps its links, and nothing in the new code writes it.
*/

BEGIN;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "fabricId" TEXT;

-- CreateIndex
CREATE INDEX "Project_fabricId_idx" ON "Project"("fabricId");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_fabricId_fkey" FOREIGN KEY ("fabricId") REFERENCES "Fabric"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The old column falls behind once the new code moves a piece, so a clear takes the piece off the
-- one project that column named and no other: a chart deleted later clears it too, through its key.
CREATE FUNCTION "copy_old_fabric_link"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."linkedProjectId" IS NULL THEN
    UPDATE "Project" SET "fabricId" = NULL
    WHERE "id" = OLD."linkedProjectId" AND "fabricId" = NEW."id";
  ELSE
    UPDATE "Project" SET "fabricId" = NULL
    WHERE "fabricId" = NEW."id" AND "id" <> NEW."linkedProjectId";

    UPDATE "Project" SET "fabricId" = NEW."id" WHERE "id" = NEW."linkedProjectId";
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER "Fabric_old_link_added" AFTER INSERT ON "Fabric"
FOR EACH ROW WHEN (NEW."linkedProjectId" IS NOT NULL)
EXECUTE FUNCTION "copy_old_fabric_link"();

CREATE TRIGGER "Fabric_old_link_changed" AFTER UPDATE OF "linkedProjectId" ON "Fabric"
FOR EACH ROW WHEN (OLD."linkedProjectId" IS DISTINCT FROM NEW."linkedProjectId")
EXECUTE FUNCTION "copy_old_fabric_link"();

UPDATE "Project" SET "fabricId" = "Fabric"."id"
FROM "Fabric" WHERE "Fabric"."linkedProjectId" = "Project"."id";

COMMIT;
