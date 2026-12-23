/*
  Blanks the stitch counts Beth never typed (D-82, D-114). With no count entered, the chart form used
  to save width × height as the count and mark it approximate; the app now works that total out when
  it shows it (SES-003), so the saved copy goes.

  Only a marked copy is blanked. A count that equals width × height without the mark is a
  full-coverage chart's exact count, and a marked count that differs from width × height is her own
  estimate: both stay. Every total still reads the same, and code from before this change reads a
  blank count too, so the order of the deploy does not matter.
*/

BEGIN;

UPDATE "Chart"
SET "stitchCount" = 0,
    "stitchCountApproximate" = false
WHERE "stitchCountApproximate" = true
  AND "stitchCount" > 0
  AND "stitchCount" = "stitchesWide"::bigint * "stitchesHigh";

COMMIT;
