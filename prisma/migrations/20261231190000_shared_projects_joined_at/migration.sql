/*
  Shared projects (G-1), after its review: when a project joined its group, and a tighter key. An
  addition again: no project is in a group yet, so no row can fail the check or the key.

  1. `groupJoinedAt` gives a group's projects their order, and tells a need typed before a project
     joined from one typed after. It could not be filled in later, so a group without it is refused.
     Deleting a group clears `groupId` alone and leaves this behind, where it says nothing.
  2. A group with projects in it cannot be handed to another owner: the key would have carried the
     new owner onto every project. It still names the one column a delete clears.

  The key holds a project and its group to one owner. It refuses another user's group to a write of
  `groupId`; a write that changes the project's owner as well, which Prisma's `connect` does by
  itself, satisfies it.
*/

BEGIN;

ALTER TABLE "Project" ADD COLUMN     "groupJoinedAt" TIMESTAMP(3);

ALTER TABLE "Project" ADD CONSTRAINT "Project_groupJoinedAt_check" CHECK ("groupId" IS NULL OR "groupJoinedAt" IS NOT NULL);

ALTER TABLE "Project" DROP CONSTRAINT "Project_groupId_userId_fkey";

ALTER TABLE "Project" ADD CONSTRAINT "Project_groupId_userId_fkey" FOREIGN KEY ("groupId", "userId") REFERENCES "ProjectGroup"("id", "userId") ON DELETE SET NULL ("groupId") ON UPDATE RESTRICT;

COMMIT;
