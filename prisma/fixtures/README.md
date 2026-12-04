# Catalogue fixtures

Each `.json` file here is one maker's catalogue, shipped with the app. The catalogue loader
(`prisma/catalogues/load-catalogues.ts`) applies every file in this folder to a database: on every
Vercel build, after the migrations (`prisma/migrate-deploy.ts`), and from `prisma/seed.ts` on a
fresh database. A seeded database and a deployed one therefore hold the same rows.

**Adding a catalogue means adding a file here.** The loader finds files by scanning the folder, so
it never needs editing. This folder is data and is **not** review-gated. The loader's own folder,
`prisma/catalogues/`, is gated (Beth's ruling D-52).

Provenance tags follow `docs/domain/README.md`.

## A fixture's shape

A fixture describes itself: its maker's brand name, its supply type and, for threads, the line each
colour belongs to. The names must match the app's brand and line names.

```json
{
  "brand": "Kreinik",
  "supplyType": "THREAD",
  "lines": [
    {
      "line": "Fine #8 Braid",
      "threads": [
        { "colorCode": "002", "colorName": "Gold", "hexColor": null, "colorFamily": null }
      ]
    }
  ]
}
```

- `line` is the line's exact name. For a brand with only one line (DMC), the line has no name:
  `""`.
- A thread may also carry `"discontinued": true` and a `"substituteNote"`.
- A bead fixture has `"supplyType": "BEAD"` and a flat `"beads"` list. Each bead has a
  `productCode`, a `colorName`, a `hexColor`, a `colorFamily` and, optionally, its `line` (plain
  text).
- `hexColor` and `colorFamily` are `null` when the maker publishes no colour value. **A stand-in
  colour is never invented** (D-42 ③). Such a row shows an empty swatch and files under
  "Unclassified".

The file is parsed with `prisma/catalogues/fixture-schema.ts`, which applies the app's own form
rules: codes and names are trimmed, and a colour is `#RRGGBB` or `null`. An unknown key is an
error. So is a code that appears twice in one line, or a line named twice.

## The loader's rules

- **It adds missing rows only.** It never updates or deletes a row. A second run adds nothing,
  because the unique indexes skip every row already there.
- **A correction in a fixture never reaches a database by itself.** A row already loaded keeps its
  old name or colour. A fix is a small targeted migration, or Beth's own edit in the app. The same
  goes for a discontinued mark: a mark on an existing row is a migration's job, so a colour Beth
  has unticked is never re-marked on the next deploy.
- **A catalogue colour deleted in the app comes back at the next deploy**, because to the loader it
  is a missing row (Beth's ruling D-54, 2026-12-04). To remove one for good, take it out of its
  fixture in a data PR too. A row Beth entered herself is never in a fixture, so it is never
  affected.
- **It never creates a brand or a line.** Those are made by migrations, `prisma/seed.ts`, or Beth
  in the app.
- **It never fails a build.** A fixture it cannot place is **skipped**, with one log line giving
  the reason, and the next file is tried. The reasons for a skip:
  - the file is not valid JSON;
  - the file fails the fixture schema (the log names the first field at fault);
  - no brand has the fixture's name (case is ignored, because brand names are unique only
    case-sensitively);
  - the only brands with that name are of another supply type;
  - more than one brand of the fixture's type has that name;
  - a line the fixture names does not exist under the brand (line names are compared exactly);
  - the database lookup or the write itself failed.

  At deploy the whole load also has a time limit, three minutes (`CATALOGUE_TIME_LIMIT_MS`): a
  database that has not answered by then is left, with a log line, so it cannot hold the build.
  Each fixture's transaction either finishes or is rolled back, and the next deploy adds whatever
  is still missing.

- **Everything is checked before anything is written.** Every file is parsed first. Then, for each
  fixture, the brand and every line are found before its one transaction opens, so a missing
  second line means nothing from that fixture is written.
- Every run logs `[catalogue] <maker>: <n> added, <m> already present` for each fixture, and the
  same line for each line, followed by the maker's total, when a fixture has more than one. A
  PR's preview build runs the loader against the preview copy of the data, so a skip is seen on
  the preview before anything merges.
- **Renaming a brand or line stops its fixture from loading.** The loader finds brands and lines by
  name, so after a rename in the app it skips that fixture, with a log line, until the fixture is
  renamed to match in a data PR. Rows already loaded are unaffected. If this ever becomes a
  problem, the fix is a stable key on brands and lines.

## The fixtures

### `dmc-threads.json` — DMC six-strand floss, 495 colours

- **Brand, type, line:** `DMC` · `THREAD` · `""` (DMC's one line: an 8 m skein, six-strand, cut
  at 24 inches — THR-008, THR-016).
- **Source:** `[in the app, origin unknown — treat as unverified]`. The 495 codes, names, colour
  values and families were in the repository before any source was recorded (maintenance ledger,
  2026-10-25). Two known faults are logged there: 868 never existed, and 967 is missing
  (2026-11-02).
- **Licence basis:** unknown, for the same reason.
- **Derivation:** none recorded. Item C-1 changed only the shape: it wrapped the rows in the brand,
  type and line, and added the seven marks below.
- **The seven discontinued marks** (D-51):
  `[from a cited source 2026-11-02 — Lord Libidan, studio-koekoek, Sirithre, not confirmed by Beth]`.
  Codes 504, 731, 776, 781, 806, 971 and 3773 are the same on every stitchers' list, which say they
  were "officially discontinued" in 2015
  (`https://lordlibidan.com/why-were-those-threads-discontinued/`,
  `https://studio-koekoek.com/discontinued-dmc-mouline-embroidery-floss/`,
  `https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`). Each
  carries the replacement every list gives: 504 → 3813, 731 → 732, 776 → 3326, 781 → 782,
  806 → 3760, 971 → 740, 3773 → 407, written `Usual swap: <code>`. 868 is not marked (D-51 ③).
  Nothing public from DMC lists these colours. The full source table is in
  `docs/process/build-plan.md`, Stage C.
- **On an existing database** these seven marks, and Beth's 3887 ("Usual swap: 3837 or 208", her
  own words — D-51 ⑤), were written by migration `20261204032216_catalogue_loader`, because the
  loader only inserts. The fixture carries them for a fresh database, where that migration runs
  before the seed and finds nothing to mark.
