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

- **The list is the truth for a colour's code and brand** (Beth's ruling D-85, 2026-12-06). The
  loader matches each line's rows to its fixture by code (below). A colour no row matches is added;
  a row that matches is left as it is, except that its code takes the list's spelling. Every
  matched row carries the "from the list" mark (`fromCatalogue`), and the app reads it: such a
  colour's code and brand show greyed out, unchangeable, in the edit form, and `updateThread` and `updateBead`
  refuse a change to either (C-1f). A colour Beth entered herself stays editable. A second run
  changes nothing.
- **A correction is made in the list.** Fix the code in the fixture, in a data PR, and the next
  deploy moves the existing row to it rather than adding a second, so its project lines go with
  it:
  - a code that differs only in case or spaces needs nothing more: the match finds the row;
  - any other change of code adds the old one as `"formerCodes": ["<old code>"]` on the corrected
    colour. A row that still has the old code is moved; if a row already has the new code, that
    row is matched instead and the old one keeps its project lines, unmarked. A former code may
    not also be a code, or another colour's former code, in the same line.

  A colour two different numbers name (DMC's 868 and 967, say) is two colours: take one out and
  add the other, never a former code. Only a code moves. A row already loaded keeps its name,
  colour value and discontinued mark, so a correction to those is a small targeted migration or
  Beth's own edit in the app, and a colour she has unticked is never re-marked. A colour filed
  under the wrong brand or line is moved by a migration too, alongside the fixture change.

- **A colour the list no longer names loses its mark** and can be edited in the app like one Beth
  entered herself. So does every marked row in a line or bead brand no fixture covers on that run:
  a colour moved to another brand in the app, or a line whose fixture was removed or skipped (a
  renamed brand or line, below). A covered line whose write failed keeps its marks. The log says
  `[catalogue] <n> threads outside every list unmarked` (or beads). The loader never deletes a
  row.
- **A catalogue colour deleted in the app comes back at the next deploy**, because to the loader it
  is a missing row (Beth's ruling D-54, 2026-12-04). To remove one for good, take it out of its
  fixture in a data PR, with a migration deleting the row if no project line uses it (as
  `20261212220100_remove_dmc_868` does). A row Beth entered herself is never in a fixture, so it
  is never affected, unless a fixture later lists its code: then it is matched and marked rather
  than doubled (her own 967, D-85).
- **A colour two rows match is left alone.** If a line holds two rows the match cannot tell apart
  (`b5200` and `B 5200`, say), neither is changed or marked, nothing is added, and the log says
  `[catalogue] <maker>: "<code>" left alone — 2 rows match it (<codes>)`, for a person to sort out
  (the maker and the line, for a fixture with several lines). If one row holds the list's exact
  code and the other is a near-duplicate (`Ecru` and `ecru`), the exact one is matched and the
  other left as it is.
- **One file per line, and per bead brand.** Each run unmarks what a file does not name, so two
  files over one thread line, or one bead brand, would undo each other's marks. The second file
  in name order is skipped, with the log line `line "<name>" is claimed by an earlier fixture in
this run` (or `its beads are claimed`). Split a maker across files by line, never within one.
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
  - a file earlier in name order already claims one of its lines, or its bead brand;
  - the database lookup or the write itself failed.

  At deploy the whole load also has a time limit, three minutes (`CATALOGUE_TIME_LIMIT_MS`): a
  database that has not answered by then is left, with a log line, so it cannot hold the build.
  Each fixture's transaction either finishes or is rolled back, and the next deploy adds whatever
  is still missing.

- **Everything is checked before anything is written.** Every file is parsed first. Then, for each
  fixture, the brand and every line are found before its one transaction opens, so a missing
  second line means nothing from that fixture is written.
- Every run logs `[catalogue] <maker>: <n> added, <m> already present` for each fixture, and the
  same line for each line, followed by the maker's total, when a fixture has more than one. The
  line adds `<n> moved` when a row's code was corrected, `<n> marked as from the list` when rows
  gained the mark, and `<n> no longer on the list` when rows lost it. A
  PR's preview build runs the loader against the preview copy of the data, so a skip is seen on
  the preview before anything merges.
- **Renaming a brand or line stops its fixture from loading.** The loader finds brands and lines by
  name, so after a rename in the app it skips that fixture, with a log line, until the fixture is
  renamed to match in a data PR. Rows already loaded stay, but lose the mark until then, since
  no fixture covers their line. If this ever becomes a
  problem, the fix is a stable key on brands and lines.

## How a code is matched

The loader compares codes **case aside and with every space removed**, and nothing else
(`prisma/catalogues/reconcile.ts`, D-85). So a hand-typed `BLANC` matches DMC's `Blanc`, `b 5200`
matches `B5200`, and `002 hl` matches Kreinik's `002HL`. A fixture may not hold two codes in one
line that would match as one; the schema refuses it.

Each difference was adopted only after every list was searched for two real codes it would join
(2026-12-12: DMC's 495 codes, and every code on Kreinik's chart, the one C-1b reads):

| Candidate       | Verdict      | Why                                                                                                                                                                                                                                                                                                                            |
| --------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Case            | **ignored**  | No list holds two codes that differ only in case. DMC's lettered codes are `Blanc`, `B5200`, `White` and `Ecru`; Kreinik's letters are finishes (`HL`, `J`, `L`, `F`, `V`, `C`, …) printed in capitals.                                                                                                                        |
| Inner spaces    | **ignored**  | No code in either list contains a space, so removing them can only join a typed code to its own colour.                                                                                                                                                                                                                        |
| Leading zeros   | **rejected** | The chart's text holds `1`, `01` and `001`, and `5`, `05` and `005`, which its jumbled extraction could not rule out as separate numbers, and Kreinik's codes keep their zeros (`002`, `001J`, THR-015). Dropping zeros could join two colours, so Beth ruled that zeros count (2026-12-12). DMC's 1–35 have no zeros to drop. |
| A finish letter | **rejected** | A finish letter is part of the code (THR-015): `002` and `002HL` are two colours.                                                                                                                                                                                                                                              |

A list added later is searched the same way before it loads: a code in it that would match another
code in the same line under these rules fails the fixture schema.

## The fixtures

### `dmc-threads.json` — DMC six-strand floss, 495 colours

- **Brand, type, line:** `DMC` · `THREAD` · `""` (DMC's one line: an 8 m skein, six-strand, cut
  at 24 inches — THR-008, THR-016).
- **Source:** `[in the app, origin unknown — treat as unverified]`. The codes, names, colour
  values and families were in the repository before any source was recorded (maintenance ledger,
  2026-10-25), all but 967.
- **The two known faults, corrected** (maintenance ledger, 2026-11-02; Beth's word, 2026-12-12):
  **868 removed**: DMC says it "does not, and has never existed" (Lord Libidan, Sirithre), and it
  repeated 869's name. Migration `20261212220100_remove_dmc_868` deletes the row where no project
  line uses it. **967 Very Light Apricot added** `[Beth, 2026-12-12]`, with the colour value
  `#FFDED5` she gave and no family, so it files under "Unclassified" until she gives one. On an
  existing database the loader matches it to the 967 she entered herself, which keeps its own
  name and colour. 868 is not a mistyped 967, so nothing moved one onto the other.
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
