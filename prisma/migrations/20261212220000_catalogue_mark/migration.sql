/*
  The "from the list" mark on a thread or bead (D-85): true on a row its maker's catalogue names,
  whose code and brand then come from that list. Every existing row starts unmarked; the catalogue
  loader, which runs after the migrations at every deploy, marks each row a fixture names, Beth's
  own hand-entered 967 included once DMC's list carries it. Nothing below is visible to the code
  this replaces, which never names the new column.
*/

BEGIN;

-- AlterTable
ALTER TABLE "Bead" ADD COLUMN     "fromCatalogue" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Thread" ADD COLUMN     "fromCatalogue" BOOLEAN NOT NULL DEFAULT false;

COMMIT;
