/*
  Faster lookups, and three rules held by the database as well as the app. Nothing is written to any
  row. Read against a fresh copy of production on 2026-12-23: no row breaks a rule.

  1. Indexes for the lookups that run by the other side of a relation: a designer's or a series'
     charts, a location's or an app's projects, a brand's threads or fabrics, and the projects a
     thread, a bead or a specialty item is on.
  2. One name per user for storage locations and stitching apps, capitals ignored ("Bin 1" and
     "bin 1" are the same name, by Beth's word).
  3. A project is stitched over 1 or over 2, and a fabric's type, colour family and colour type come
     from the lists in src/types/fabric.ts, which Beth confirmed.

  Prisma's schema has no words for 2 and 3, so `check:migrations` cannot see them.
*/

BEGIN;

-- CreateIndex
CREATE INDEX "Chart_designerId_idx" ON "Chart"("designerId");

-- CreateIndex
CREATE INDEX "Chart_seriesId_idx" ON "Chart"("seriesId");

-- CreateIndex
CREATE INDEX "Project_storageLocationId_idx" ON "Project"("storageLocationId");

-- CreateIndex
CREATE INDEX "Project_stitchingAppId_idx" ON "Project"("stitchingAppId");

-- CreateIndex
CREATE INDEX "Thread_brandId_idx" ON "Thread"("brandId");

-- CreateIndex
CREATE INDEX "ProjectThread_threadId_idx" ON "ProjectThread"("threadId");

-- CreateIndex
CREATE INDEX "ProjectBead_beadId_idx" ON "ProjectBead"("beadId");

-- CreateIndex
CREATE INDEX "ProjectSpecialty_specialtyItemId_idx" ON "ProjectSpecialty"("specialtyItemId");

-- CreateIndex
CREATE INDEX "Fabric_brandId_idx" ON "Fabric"("brandId");

-- One name per user, capitals ignored
CREATE UNIQUE INDEX "StorageLocation_userId_name_key" ON "StorageLocation"("userId", lower("name"));

CREATE UNIQUE INDEX "StitchingApp_userId_name_key" ON "StitchingApp"("userId", lower("name"));

-- The values the app offers, and no others
ALTER TABLE "Project" ADD CONSTRAINT "Project_overCount_check" CHECK ("overCount" IN (1, 2));

ALTER TABLE "Fabric" ADD CONSTRAINT "Fabric_type_check" CHECK ("type" IN (
  'Aida', 'Linen', 'Lugana', 'Jobelan', 'Evenweave', 'Hardanger', 'Congress Cloth', 'Other'
));

ALTER TABLE "Fabric" ADD CONSTRAINT "Fabric_colorFamily_check" CHECK ("colorFamily" IN (
  'White', 'Cream', 'Blue', 'Green', 'Pink', 'Purple', 'Red', 'Yellow', 'Brown', 'Gray', 'Black',
  'Multi'
));

ALTER TABLE "Fabric" ADD CONSTRAINT "Fabric_colorType_check" CHECK ("colorType" IN (
  'White', 'Cream', 'Natural', 'Neutrals', 'Brights', 'Pastels', 'Dark', 'Hand-dyed', 'Overdyed'
));

COMMIT;
