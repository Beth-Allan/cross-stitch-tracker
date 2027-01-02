/*
  Clears the join time of every project that shares no longer (G-17). Stopping sharing deleted the
  group, whose key clears `groupId` alone, so each project kept the time it had joined, and a piece
  of fabric lists its projects by that time. Stopping now clears it.

  Data only, and an order is all it changes. A project that shares keeps its time. Code from before
  this change already meets projects without one, so it runs as well after this as before.

  The rows are held in id order first, as the app's saves hold them. The update alone would take them
  in any order and could deadlock with a save of a piece two of them are on, and a migration that
  fails stops every later deploy.
*/

BEGIN;

SELECT "id" FROM "Project"
WHERE "groupId" IS NULL
  AND "groupJoinedAt" IS NOT NULL
ORDER BY "id"
FOR NO KEY UPDATE;

UPDATE "Project"
SET "groupJoinedAt" = NULL
WHERE "groupId" IS NULL
  AND "groupJoinedAt" IS NOT NULL;

COMMIT;
