/*
  Beth's hand-entered 3884 joins DMC's (her ruling, 2026-12-13). She entered 3884 Medium Light
  Pewter under "Custom (Thread)" before DMC's list carried it; the deploy that loaded DMC's
  discontinued colours then added DMC's own 3884, because the catalogue loader matches codes within
  one line only. This moves every project line from her row to DMC's, keeping its stitch count,
  need and every other column, then deletes her row, as her 3887 was moved under DMC
  (`20261031120000_thread_lines` step 5).

  DMC's row is left exactly as the loader made it: its empty swatch stays, since the grey on hers
  was quick-add's stand-in, never a maker's colour value. A need is kept as it is, unknown or not:
  no skein maths here (Beth's ruling, 2026-10-31); re-entering the stitch count works it out from
  DMC's line.

  It changes nothing unless there is exactly one DMC thread brand, holding its one unnamed line;
  exactly one Custom 3884; exactly one DMC 3884 in that line; and no project holding both, since a
  project's thread is unique (the figures would need Beth's word). So it is safe on a fresh
  database, where none of these rows exist, and a second run finds no Custom 3884. Only 3884:
  Beth ruled on that colour alone.

  The move comes first because deleting a thread deletes its project lines with it
  (`ProjectThread.thread` cascades), and the delete happens only once her row has no project
  line left.
*/

BEGIN;

CREATE TEMPORARY TABLE "merge_3884" ON COMMIT DROP AS
WITH dmc_brand AS (
    SELECT b."id" FROM "SupplyBrand" b WHERE lower(b."name") = 'dmc' AND b."supplyType" = 'THREAD'
),
dmc_line AS (
    SELECT l."id" FROM "ThreadLine" l JOIN dmc_brand ON l."brandId" = dmc_brand."id" WHERE l."name" = ''
),
dmc_3884 AS (
    SELECT t."id" FROM "Thread" t JOIN dmc_line ON t."lineId" = dmc_line."id" WHERE t."colorCode" = '3884'
),
custom_3884 AS (
    SELECT t."id"
    FROM "Thread" t
    JOIN "SupplyBrand" b ON b."id" = t."brandId"
    WHERE b."name" = 'Custom (Thread)' AND b."supplyType" = 'THREAD' AND t."colorCode" = '3884'
)
SELECT c."id" AS "customId", d."id" AS "dmcId"
FROM custom_3884 c, dmc_3884 d
WHERE (SELECT count(*) FROM dmc_brand) = 1
  AND (SELECT count(*) FROM dmc_line) = 1
  AND (SELECT count(*) FROM custom_3884) = 1
  AND (SELECT count(*) FROM dmc_3884) = 1
  AND NOT EXISTS (
    SELECT 1
    FROM "ProjectThread" mine
    JOIN "ProjectThread" theirs ON theirs."projectId" = mine."projectId"
    WHERE mine."threadId" = c."id" AND theirs."threadId" = d."id"
  );

UPDATE "ProjectThread" pt
SET "threadId" = m."dmcId"
FROM "merge_3884" m
WHERE pt."threadId" = m."customId";

DELETE FROM "Thread" t
USING "merge_3884" m
WHERE t."id" = m."customId"
  AND NOT EXISTS (SELECT 1 FROM "ProjectThread" pt WHERE pt."threadId" = t."id");

COMMIT;
