/*
  DMC 868 never existed: DMC told stitchers it "does not, and has never existed" (maintenance
  ledger, 2026-11-02), and it is a near-copy of 869. Beth ruled it removed on 2026-12-12, and it has
  left `prisma/fixtures/dmc-threads.json` in the same change, so the loader never adds it back.

  A thread's project lines are deleted with it (`ProjectThread.thread` cascades), so the row goes
  only if no project line uses it; one that does stays, unmarked by the loader and editable. Safe
  on a database without it, such as a fresh one, where this finds nothing. The brand is found case
  aside and the line is DMC's one unnamed line, as the catalogue loader finds them.
*/

BEGIN;

DELETE FROM "Thread" AS t
USING "SupplyBrand" AS b, "ThreadLine" AS l
WHERE t."brandId" = b."id"
  AND t."lineId" = l."id"
  AND lower(b."name") = 'dmc'
  AND b."supplyType" = 'THREAD'
  AND l."name" = ''
  AND t."colorCode" = '868'
  AND NOT EXISTS (SELECT 1 FROM "ProjectThread" AS pt WHERE pt."threadId" = t."id");

COMMIT;
