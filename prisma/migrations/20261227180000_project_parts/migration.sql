/*
  Parts (S-1): the storage behind one project made of several designs or sections, a month of a
  SAL or one design of a trio on one piece of fabric (VOC-011). Every change is an addition: no
  existing row is written, and the code already deployed runs beside it.

  1. A project's parts, how many she expects, and the parts' sum she last kept her own count
     against. A chart file can name the part it is the pattern for.
  2. Splits of a session between parts, and a part's ticks on the project's threads, beads and
     specialty items. Each carries the project's id into both of its keys, against an
     (id, projectId) key on the row it points at, so a split or a tick can never join two
     projects. Those five keys can fail on no existing row, since id is unique already.
  3. A part takes its splits and ticks when it goes, never the session; a file pointing at it
     stays on the chart with its part cleared. A supply row takes its ticks.
  4. A size, a count of parts or a split is null when unknown, never 0: a check refuses 0 and
     below. Prisma's schema has no words for these checks, so `check:migrations` cannot see them.
*/

BEGIN;

-- AlterTable
ALTER TABLE "ChartFile" ADD COLUMN     "partId" TEXT;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "partsExpected" INTEGER,
ADD COLUMN     "partsSumKept" INTEGER;

-- CreateTable
CREATE TABLE "ProjectPart" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "stitchCount" INTEGER,
    "stitchesWide" INTEGER,
    "stitchesHigh" INTEGER,
    "finishedAt" TIMESTAMP(3),
    "finishDate" TIMESTAMP(3),
    "pictureKey" TEXT,
    "thumbnailKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StitchSessionPart" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "partId" TEXT NOT NULL,
    "stitches" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StitchSessionPart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectPartThread" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "partId" TEXT NOT NULL,
    "projectThreadId" TEXT NOT NULL,
    "stitchCount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPartThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectPartBead" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "partId" TEXT NOT NULL,
    "projectBeadId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPartBead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectPartSpecialty" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "partId" TEXT NOT NULL,
    "projectSpecialtyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPartSpecialty_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectPart_projectId_idx" ON "ProjectPart"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPart_id_projectId_key" ON "ProjectPart"("id", "projectId");

-- CreateIndex
CREATE INDEX "StitchSessionPart_partId_idx" ON "StitchSessionPart"("partId");

-- CreateIndex
CREATE UNIQUE INDEX "StitchSessionPart_sessionId_partId_key" ON "StitchSessionPart"("sessionId", "partId");

-- CreateIndex
CREATE INDEX "ProjectPartThread_projectThreadId_idx" ON "ProjectPartThread"("projectThreadId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPartThread_partId_projectThreadId_key" ON "ProjectPartThread"("partId", "projectThreadId");

-- CreateIndex
CREATE INDEX "ProjectPartBead_projectBeadId_idx" ON "ProjectPartBead"("projectBeadId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPartBead_partId_projectBeadId_key" ON "ProjectPartBead"("partId", "projectBeadId");

-- CreateIndex
CREATE INDEX "ProjectPartSpecialty_projectSpecialtyId_idx" ON "ProjectPartSpecialty"("projectSpecialtyId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPartSpecialty_partId_projectSpecialtyId_key" ON "ProjectPartSpecialty"("partId", "projectSpecialtyId");

-- CreateIndex
CREATE INDEX "ChartFile_partId_idx" ON "ChartFile"("partId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectBead_id_projectId_key" ON "ProjectBead"("id", "projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectSpecialty_id_projectId_key" ON "ProjectSpecialty"("id", "projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectThread_id_projectId_key" ON "ProjectThread"("id", "projectId");

-- CreateIndex
CREATE UNIQUE INDEX "StitchSession_id_projectId_key" ON "StitchSession"("id", "projectId");

-- AddForeignKey
ALTER TABLE "ChartFile" ADD CONSTRAINT "ChartFile_partId_fkey" FOREIGN KEY ("partId") REFERENCES "ProjectPart"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPart" ADD CONSTRAINT "ProjectPart_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StitchSessionPart" ADD CONSTRAINT "StitchSessionPart_sessionId_projectId_fkey" FOREIGN KEY ("sessionId", "projectId") REFERENCES "StitchSession"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StitchSessionPart" ADD CONSTRAINT "StitchSessionPart_partId_projectId_fkey" FOREIGN KEY ("partId", "projectId") REFERENCES "ProjectPart"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPartThread" ADD CONSTRAINT "ProjectPartThread_partId_projectId_fkey" FOREIGN KEY ("partId", "projectId") REFERENCES "ProjectPart"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPartThread" ADD CONSTRAINT "ProjectPartThread_projectThreadId_projectId_fkey" FOREIGN KEY ("projectThreadId", "projectId") REFERENCES "ProjectThread"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPartBead" ADD CONSTRAINT "ProjectPartBead_partId_projectId_fkey" FOREIGN KEY ("partId", "projectId") REFERENCES "ProjectPart"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPartBead" ADD CONSTRAINT "ProjectPartBead_projectBeadId_projectId_fkey" FOREIGN KEY ("projectBeadId", "projectId") REFERENCES "ProjectBead"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPartSpecialty" ADD CONSTRAINT "ProjectPartSpecialty_partId_projectId_fkey" FOREIGN KEY ("partId", "projectId") REFERENCES "ProjectPart"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectPartSpecialty" ADD CONSTRAINT "ProjectPartSpecialty_projectSpecialtyId_projectId_fkey" FOREIGN KEY ("projectSpecialtyId", "projectId") REFERENCES "ProjectSpecialty"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;


-- Null is unknown; 0 and below are refused
ALTER TABLE "Project" ADD CONSTRAINT "Project_partsExpected_check" CHECK ("partsExpected" > 0);

ALTER TABLE "Project" ADD CONSTRAINT "Project_partsSumKept_check" CHECK ("partsSumKept" > 0);

ALTER TABLE "ProjectPart" ADD CONSTRAINT "ProjectPart_stitchCount_check" CHECK ("stitchCount" > 0);

ALTER TABLE "ProjectPart" ADD CONSTRAINT "ProjectPart_stitchesWide_check" CHECK ("stitchesWide" > 0);

ALTER TABLE "ProjectPart" ADD CONSTRAINT "ProjectPart_stitchesHigh_check" CHECK ("stitchesHigh" > 0);

ALTER TABLE "StitchSessionPart" ADD CONSTRAINT "StitchSessionPart_stitches_check" CHECK ("stitches" > 0);

ALTER TABLE "ProjectPartThread" ADD CONSTRAINT "ProjectPartThread_stitchCount_check" CHECK ("stitchCount" > 0);

COMMIT;
