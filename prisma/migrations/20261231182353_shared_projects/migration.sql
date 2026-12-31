/*
  Shared projects (G-1): the storage behind separate projects that share one lot of supplies. Every
  change is an addition: no figure on an existing row is written, and the code already deployed runs
  beside it.

  1. A group, with its owner and name, and the group a project is in, if any. The project's key
     carries its owner, against an (id, userId) key on the group, so a project can never join
     another user's group.
  2. Deleting a group frees its projects. That key would clear both of its columns, and a project
     must keep its owner, so it names the one to clear: ON DELETE SET NULL ("groupId"). Prisma's
     schema has no words for the column list, so `check:migrations` cannot see it: a later migration
     that rebuilds this key has to name the column again.
  3. A need typed for a group's thread, bead or specialty item, once each, with the worked-out need
     it was typed against. It goes with the group and with the catalogue colour. A typed need of 0
     or below is refused, and so is a worked-out one below 0: null is unknown, and 0 is a colour no
     project uses. `check:migrations` cannot see these checks either.
  4. A mark on each supply line for a colour its project does not use. Every existing line reads
     in use.
*/

BEGIN;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "groupId" TEXT;

-- AlterTable
ALTER TABLE "ProjectBead" ADD COLUMN     "notInUse" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ProjectSpecialty" ADD COLUMN     "notInUse" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ProjectThread" ADD COLUMN     "notInUse" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ProjectGroup" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectGroupThread" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "typedNeed" INTEGER NOT NULL,
    "workedOutNeed" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectGroupThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectGroupBead" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "beadId" TEXT NOT NULL,
    "typedNeed" INTEGER NOT NULL,
    "workedOutNeed" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectGroupBead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectGroupSpecialty" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "specialtyItemId" TEXT NOT NULL,
    "typedNeed" INTEGER NOT NULL,
    "workedOutNeed" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectGroupSpecialty_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectGroup_userId_idx" ON "ProjectGroup"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectGroup_id_userId_key" ON "ProjectGroup"("id", "userId");

-- CreateIndex
CREATE INDEX "ProjectGroupThread_threadId_idx" ON "ProjectGroupThread"("threadId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectGroupThread_groupId_threadId_key" ON "ProjectGroupThread"("groupId", "threadId");

-- CreateIndex
CREATE INDEX "ProjectGroupBead_beadId_idx" ON "ProjectGroupBead"("beadId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectGroupBead_groupId_beadId_key" ON "ProjectGroupBead"("groupId", "beadId");

-- CreateIndex
CREATE INDEX "ProjectGroupSpecialty_specialtyItemId_idx" ON "ProjectGroupSpecialty"("specialtyItemId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectGroupSpecialty_groupId_specialtyItemId_key" ON "ProjectGroupSpecialty"("groupId", "specialtyItemId");

-- CreateIndex
CREATE INDEX "Project_groupId_idx" ON "Project"("groupId");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_groupId_userId_fkey" FOREIGN KEY ("groupId", "userId") REFERENCES "ProjectGroup"("id", "userId") ON DELETE SET NULL ("groupId") ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroupThread" ADD CONSTRAINT "ProjectGroupThread_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroupThread" ADD CONSTRAINT "ProjectGroupThread_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "Thread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroupBead" ADD CONSTRAINT "ProjectGroupBead_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroupBead" ADD CONSTRAINT "ProjectGroupBead_beadId_fkey" FOREIGN KEY ("beadId") REFERENCES "Bead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroupSpecialty" ADD CONSTRAINT "ProjectGroupSpecialty_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroupSpecialty" ADD CONSTRAINT "ProjectGroupSpecialty_specialtyItemId_fkey" FOREIGN KEY ("specialtyItemId") REFERENCES "SpecialtyItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Null is unknown; a typed need is 1 or more
ALTER TABLE "ProjectGroupThread" ADD CONSTRAINT "ProjectGroupThread_typedNeed_check" CHECK ("typedNeed" > 0);

ALTER TABLE "ProjectGroupThread" ADD CONSTRAINT "ProjectGroupThread_workedOutNeed_check" CHECK ("workedOutNeed" >= 0);

ALTER TABLE "ProjectGroupBead" ADD CONSTRAINT "ProjectGroupBead_typedNeed_check" CHECK ("typedNeed" > 0);

ALTER TABLE "ProjectGroupBead" ADD CONSTRAINT "ProjectGroupBead_workedOutNeed_check" CHECK ("workedOutNeed" >= 0);

ALTER TABLE "ProjectGroupSpecialty" ADD CONSTRAINT "ProjectGroupSpecialty_typedNeed_check" CHECK ("typedNeed" > 0);

ALTER TABLE "ProjectGroupSpecialty" ADD CONSTRAINT "ProjectGroupSpecialty_workedOutNeed_check" CHECK ("workedOutNeed" >= 0);

COMMIT;
