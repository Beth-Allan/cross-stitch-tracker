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

- `line` is the line's exact name. A brand's only line has no name, `""`, and so does DMC's
  ordinary floss, which was its only line until Light Effects (THR-021) became its second.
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

### `dmc-threads.json` — DMC six-strand floss, 609 colours

- **Brand, type, line:** `DMC` · `THREAD` · `""` (DMC's unnamed line: an 8 m skein, six-strand, cut
  at 24 inches — THR-008, THR-016. DMC's other line, "Light Effects", is cut at 15 inches —
  THR-021 — and none of these colours is on it).
- **Source:** `[in the app, origin unknown — treat as unverified]`, for 495 of them. The codes,
  names, colour values and families were in the repository before any source was recorded
  (maintenance ledger, 2026-10-25), all but 967. The sixteen colours of 2013 and the 98
  variegated and Color Variations colours (below) have sources of their own.
- **The two known faults, corrected** (maintenance ledger, 2026-11-02; Beth's word, 2026-12-12):
  **868 removed**: DMC says it "does not, and has never existed" (Lord Libidan, Sirithre), and it
  repeated 869's name. Migration `20261212220100_remove_dmc_868` deletes the row where no project
  line uses it. **967 Very Light Apricot added** `[Beth, 2026-12-12]`, with the colour value
  `#FFDED5` she gave and no family, so it files under "Unclassified" until she gives one. On an
  existing database the loader matches it to the 967 she entered herself, which keeps its own
  name and colour. 868 is not a mistyped 967, so nothing moved one onto the other.
- **Licence basis:** unknown, for the same reason.
- **Derivation:** none recorded for the 495. Item C-1 changed only the shape: it wrapped the rows
  in the brand, type and line, and added the seven marks below. Item C-1d added the sixteen rows of
  2013 at the end, by hand from the sources below; item C-1h added the 98 variegated and Color
  Variations rows after them, the same way.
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
- **The sixteen colours of 2013, 3880–3895** (item C-1d; D-43 ④, D-51 ④ and ⑤). DMC sold them in
  2013 as a set and has since discontinued them. Each row carries `"discontinued": true`, a
  `substituteNote` and `hexColor` and `colorFamily` of `null`, since no source gives a colour
  value (D-42 ③), so they show an empty swatch and file under "Unclassified".
  - **Provenance:** `[from a cited source 2026-12-13 — Lord Libidan, studio-koekoek, Sirithre, ancoracrafts, not confirmed by Beth]`.
    All retrieved 2026-12-13. Nothing public from DMC lists these colours, so **neither
    replacement list can be checked with DMC**. Lord Libidan says DMC supplied both "direct from
    the DMC company", the newer one around 2023
    (`https://lordlibidan.com/discontinued-thread-replacement-update/`).
  - **The newer list** is the replacement column of
    `https://lordlibidan.com/full-list-of-discontinued-dmc-threads/` (its intro says "Last checked
    September 2025"). It writes 3884's swap, DMC 4, as **"04"**; the note writes `4`, the
    catalogue's code.
  - **The older list** is the same on
    `https://lordlibidan.com/why-were-those-threads-discontinued/`,
    `https://studio-koekoek.com/discontinued-dmc-mouline-embroidery-floss/` and the first choice
    of `https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`.
  - **The note** is `Usual swap: <newer> or <older>`, newer first (D-51 ⑤), or one code where the
    two lists agree (3883 → 722, 3885 → 312, 3889 → 445, 3893 → 543, 3894 → 907). They differ on
    the other eleven. Every code a note names is a colour in this fixture, which its test checks.
  - **The names disagree between sources.** The newer list repeats its replacement's name
    ("Dark Tin" for 3884), so the names are the 2013 review's
    (`https://ancoracrafts.com/review-new-dmc-floss-colors-10-2013/`), with two exceptions. **3887
    is Beth's "Very Dark Lavender"**, not the review's "Ultra Very Dark Lavender", so a fresh
    database matches production. **3890 Light Bright Turquoise and 3891 Dark Bright Turquoise**
    are Lord Libidan's, because the review leaves "the two turquoises" unnamed. **Those three repeat
    their own swap's name**: 208 is also Very Dark Lavender, 3846 Light Bright Turquoise and 3844
    Dark Bright Turquoise. A search by name finds both, told apart by the code and the mark.
  - **On an existing database** the loader adds the fifteen that are missing. It matches Beth's
    own 3887 and marks it as from the list, which locks its code and brand (C-1f), and leaves its
    name, swatch, discontinued mark and note as they are. It could not see Beth's own 3884,
    entered under "Custom (Thread)", since it matches codes within one line, so it added DMC's
    beside it; migration `20261213200000_merge_custom_3884` moves her row's project lines onto
    DMC's and deletes her row (D-103).
- **The variegated and Color Variations colours, 98 rows** (item C-1h; D-104 ④, ⑤ and ⑦). Beth
  stitches with both, and they behave as ordinary DMC floss (THR-019, THR-020), so they sit in
  DMC's unnamed line after the sixteen of 2013: 18 current variegated, then 20 older variegated,
  then 60 Color Variations. Every row has `hexColor` and `colorFamily` of `null`, since no source
  gives a colour value (D-42 ③), so they show an empty swatch and file under "Unclassified".
  **Nothing tells the two kinds apart but the number** and, for the variegated, the name: a
  search shows "DMC 4010 Winter Sky" like any other DMC colour. That follows from THR-020; a line
  of their own would be a new item.
  - **Provenance:** `[from a cited source 2026-12-13 — DMC (Internet Archive copies and live pack pages), Sirithre, studio-koekoek, Lord Libidan, not confirmed by Beth]`.
    All retrieved 2026-12-13.
  - **DMC's own lists**, no longer on dmc.com, read from the Internet Archive: the 18 variegated
    colours in "DMC Variegated Embroidery Floss Art. 117"
    (`https://web.archive.org/web/20211102203059/https://www.dmc.com/media/color_charts/DMC_Variegated_Floss_Breakdowns.pdf`)
    and under "Variegated" in the numerical list "Issued January 2021"
    (`https://web.archive.org/web/20210920145644/https://www.dmc.com/media/color_charts/DMC_Embroidery_Floss_Numerical_List_2021.pdf`);
    the 60 Color Variations in "DMC Color Variations® Embroidery Floss Art. 417F"
    (`https://web.archive.org/web/20211102202414/https://www.dmc.com/media/color_charts/DMC_Color_Variations_Floss_Breakdowns.pdf`).
    DMC's live 60-skein pack page (`https://www.dmc.com/US/en/products/60-skein-color-variations-pack`)
    prints the same numbers without names, 4235 twice and 4245 not at all.
  - **Names, two rules** (D-104, the planning session's). **The variegated names are the
    breakdown list's**, "Variegated" first, because it names all eighteen the same way; the
    numerical list calls 93 "Variegated Med Blue", the breakdown list "Variegated Cornflower
    Blue". **A Color Variations name is the 2021 list's unless a live DMC page prints another.**
    Five do: the 2021 list's 4066 "Fresh Cut Grass", 4211 "Amour", 4237 "Northern Lights" (4215's
    name again), 4250 "Amethyst Ripple" and 4255 "Royal Plum" are here **Amazon Moss**,
    **Azalea**, **Laguna Blue**, **Berry Parfait** and **Orchid**, as DMC's Amazon and Blue
    Lagoon packs print them
    (`https://www.dmc.com/US/en/products/dmc-color-variationsa-thread-amazon-pack`,
    `https://www.dmc.com/US/en/products/dmc-color-variationsa-thread-blue-lagoon-pack`) and
    Sirithre agrees. 4245 stays "Twilight", the 2021 list's, though Sirithre calls it "Mystical
    Midnight": no live DMC page names it. **Three repeat an ordinary colour's name**, each as
    DMC's own 2021 lists print both: 4135 and 3830 Terra Cotta, 4140 and 7 Driftwood, 4150 and
    3064 Desert Sand. A search by name finds both, told apart by the code.
  - **The 20 older variegated colours**, `"discontinued": true` and no note: each is on at least
    two of the three stitchers' lists and not on DMC's, and every list says there is no
    replacement. The lists are Sirithre
    (`https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`, dated
    2022-10-11 and since updated), Studio Koekoek
    (`https://studio-koekoek.com/discontinued-dmc-mouline-embroidery-floss/`, 2021-12-07) and Lord
    Libidan (`https://lordlibidan.com/full-list-of-discontinued-dmc-threads/`, "Last checked
    September 2025"). The names are Sirithre's, the only list that names them, with "Variegated"
    put first to match DMC's eighteen. **127** is Sirithre's "(Limited Edition) Dark Blue" without
    the bracket; Lord Libidan calls it "Variegated – Just Cross Stitch". Studio Koekoek omits 62
    and 127, so each rests on the other two.
  - **Left out: 49**, on Lord Libidan's list only.
  - **What stays unmarked though a list says otherwise.** Lord Libidan dates every variegated
    colour's end to 1996 (127's to 2013), yet DMC's 2021 lists name eighteen of them, so those
    eighteen are unmarked. All three stitchers' lists call 24 of the 60 Color Variations
    discontinued (between 2013 and 2015); DMC's 2021 list names all 60, and **Beth ruled them
    unmarked** (D-104 ⑤): she ticks Discontinued herself on any she cannot buy.
  - **DMC's terms** (`https://www.dmc.com/US/en/terms-and-conditions`, §1): "DMC Color Cards and
    other proprietary content are also protected by copyright. Reproduction without prior written
    consent of DMC is strictly prohibited, in particular in case of conversion cards." Its 2021
    numerical list adds: "DMC refers to its colors by number only. Names given to our colors are by
    the individual designer of a publication or chart." **Beth ruled the basis enough** (D-104 ⑦),
    told that the repository is public and that the 511 ordinary colours stand in the same place.
  - **On an existing database** the loader adds the 98 that are missing. A colour Beth typed under
    DMC herself is matched and keeps her name and her own Discontinued setting, so an older
    variegated colour she typed herself is not marked; one she typed under "Custom (Thread)" would get
    DMC's beside it (D-103).

### `dmc-light-effects-threads.json` — DMC Light Effects, 69 colours

- **Brand, type, line:** `DMC` · `THREAD` · `"Light Effects"` (an 8 m six-strand skein cut at 15
  inches — THR-021; the line is made by migration `20261213230000_dmc_light_effects_line` and the
  seed, item C-1i). Every row has `hexColor` and `colorFamily` of `null`, since no source gives a
  colour value (D-42 ③), so they show an empty swatch and file under "Unclassified".
- **A file of its own, not a second line in `dmc-threads.json`** (item C-1j). The loader skips a
  whole file when one of its lines is missing, and then unmarks every line no file covered, so a
  shared file would put DMC's 609 marks at the mercy of this one line. Two files for one brand are
  allowed: the loader claims one file per _line_, not per brand, and a test in
  `src/__tests__/catalogues/load-catalogues.test.ts` pins that the two load side by side and
  neither unmarks the other's rows. Because a one-line file is logged by its brand alone, a deploy
  prints two lines that differ only in their numbers: `[catalogue] DMC: <n> added, …` for this file
  first (it sorts first), then the same for `dmc-threads.json`.
- **Provenance:** `[from a cited source 2026-12-13 — DMC (Internet Archive copies and live pack pages), Sirithre, studio-koekoek, Lord Libidan, not confirmed by Beth]`.
  All retrieved 2026-12-13.
- **36 colours, unmarked: DMC's own list**, "Color Descriptions — DMC® Light Effects Floss Colors
  — Numerical listing of available colors" (2016), no longer on DMC's site, read from the Internet
  Archive
  (`https://web.archive.org/web/20161219103918/http://www.dmc-usa.com/~/media/Media/Conversion%20Charts/Light%20Effects%20Color%20Descriptions.ashx`).
  Names as it prints them, in its order (Precious Metals, Jewels, Antiques, Pearlescent,
  Fluorescent, Glow-in-the-Dark). **E940 is "Glow-in-the-Dark"**, the name the list prints beside it
  under its "Glow-in-the-Dark" heading. DMC's live 36-skein pack
  (`https://www.dmc.com/US/en/products/36-skein-light-effects-pack-2`) prints the same 36 codes,
  without names.
- **10 colours sold in packs, unmarked.** Six from DMC's live Tropical Glow pack, names as it
  prints them (`https://www.dmc.com/US/en/products/dmc-light-effects-tropical-glow-thread-pack`):
  E985 Lemon Zest, E987 Key Lime Splash, E995 Melon Blast, E1024 Tangerine Zing, E1026 Blueberry
  Blast, E1055 Raspberry Rush. Four from DMC's Fluorescent Collection pack, Art. LTE317WPK3, which
  marks them "Color available exclusively in this pack"
  (`https://web.archive.org/web/20140203072529/http://www.dmc-usa.com/Products/Needlework-Threads/Thread-Packs/Light-Effects-Fluorescent-Collection-Floss-Pack.aspx`;
  the 2016 capture is only a redirect): E1010 Tropical Pink, E1020 Bright Orange, E1040 Electric
  Blue, E1050 Luminous Lavender. **DMC's page prints "Bright Orange (1020)" and "Luminous Lavender
  (1050)" without the E**; the fixture writes E1020 and E1050, on DMC's own rule that the old
  numbers simply gained "an 'E' prefix in front of the color number" and as Sirithre writes them.
  **Lord Libidan's Light Effects page calls all ten discontinued**
  (`https://lordlibidan.com/what-happened-to-dmc-light-effect-threads/`, last modified
  2025-04-18); no other list does, and DMC still sells six. **Beth ruled them unmarked** (D-105):
  she ticks Discontinued herself on any she cannot buy.
- **12 older blends, `"discontinued": true`.** On neither DMC list; Lord Libidan dates them 2013.
  The names are DMC's own, as its archived pack pages print them: Blended Favorites, Art.
  LTE317WPK8
  (`https://web.archive.org/web/20140204030853/http://www.dmc-usa.com/Products/Needlework-Threads/Thread-Packs/Light-Effects-Blended-Favorites-Floss-Pack.aspx`),
  and Classical Blends, Art. LTE317WPK7
  (`https://web.archive.org/web/20140204231924/http://www.dmc-usa.com/Products/Needlework-Threads/Thread-Packs/Light-Effects-Classical-Blends-Floss-Pack.aspx`).
  **Six names were disputed** (C-1j trap ①): Lord Libidan gives E131 Carnivale Fun, E138
  Opalescent Rays, E140 Tropical Delight, E141 Holiday Sparkle, E146 Caribbean Ripples and E154
  All That Jazz. DMC's pages print E131 Holiday Sparkle, E138 Caribbean Ripples, E140 Carnivale
  Fun, E141 All That Jazz, E146 Tropical Delight and E154 Opalescent Rays, as Sirithre does, so the
  fixture uses DMC's. Studio Koekoek lists none of the twelve.
  - **The note is Sirithre's suggestion as her page prints it**
    (`https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`, dated
    2022-10-11, edited since), by one rule (D-104 ⑥): "Sirithre suggests <what the page prints>",
    or "Sirithre: no good match" for E133, where the page reads "No good match. There's Kreinik
    042L, but it's _also_ been discontinued, and is lighter." Brackets are kept whole and spelling
    as printed: E131 says "Aventurine", E144 and E146 "Adventurine", and E150 "(but no no
    variegation)". Only runs of spaces were made one.
  - **Every Kreinik colour a note names is a row of `kreinik-threads.json`** (3250, 5982, 044,
    3506, 033L, 024L, 002L, 1223, 007L, 9294), which its test checks. **E140's, 033L Royal Blast,
    has itself left Kreinik's chart** and is marked there (item C-1b); the note still shows as
    printed.
- **11 old numbers, `"discontinued": true`, note "Now sold as <E-number>"** (D-104 ③). DMC sold
  these metallics as 52xx before the E numbering, and Sirithre ("They were simply renumbered when
  DMC moved to adding the E at the beginning"), Studio Koekoek
  (`https://studio-koekoek.com/discontinued-dmc-mouline-embroidery-floss/`, 2021-12-07) and Lord
  Libidan (`https://lordlibidan.com/full-list-of-discontinued-dmc-threads/`, "Last checked
  September 2025") all give the same eleven: 5269 → E699, 5270 → E815, 5272 → E5200, 5279 → E301,
  5282 → E3821, 5283 → E168, 5284 → E3852, 5287 → E317, 5288 → E316, 5289 → E3837, 5290 → E3843.
  The names are Lord Libidan's, the only list that names them, without his "Variegated –". Every
  E-number a note names is an unmarked row of this file, which its test checks.
- **Left out** (a number only one list names stays out — D-104): **5291 → E3825**, Sirithre's only,
  and E3825 is on no DMC list; **E170, E305, E3868 and E3870**, Lord Libidan's only. **Lord
  Libidan's discontinued mark on E3821** ("Straw Gold") is not used, since DMC's list and today's
  36-skein pack both carry it.
- **DMC says nothing about which colours are discontinued**, in this line or any other: every mark
  here rests on the stitchers' lists and DMC's own lists leaving the colour out.
- **DMC's terms** (`https://www.dmc.com/US/en/terms-and-conditions`, §1): "DMC Color Cards and
  other proprietary content are also protected by copyright. Reproduction without prior written
  consent of DMC is strictly prohibited, in particular in case of conversion cards." **Beth ruled
  the basis enough** (D-104 ⑦), told that the repository is public and that DMC's ordinary colours
  stand in the same place.
- **On an existing database** the loader adds the 69 to the Light Effects line. Beth had typed no
  E-number or 52xx colour under any brand when C-1i read the `preview` copy (PR #240), so nothing
  is matched or doubled. One she types by hand under "Custom (Thread)" later would get DMC's beside
  it (D-103); hand-typing a DMC colour in the full form was paused until F-16c's line picker (D-104 ②), which lifted it on 2026-12-16.

### `weeks-dye-works-threads.json` — Weeks Dye Works six-strand floss, 364 colours

- **Brand, type, line:** `Weeks Dye Works` · `THREAD` · `""` (the brand's one, unnamed line: a 5-yard
  skein of six strands, cut at 24 inches — THR-009, THR-016). The brand and its line came with
  item F-16a's migration, so nothing is created for it.
- **Source:** `[from a cited source 2026-12-26 — Weeks Dye Works' own shop, not confirmed by Beth]`.
  `https://weeksdyeworks.com/products/product-category/embroidery-floss/6-strand-floss` and its
  pages 2 to 7 (`…/6-strand-floss/page/2` onward), "Showing 1–60 of 364 results", retrieved
  2026-12-26. The site's `robots.txt` allows these pages. **The page's own description says "358
  colors"; its list and its number filter both hold 364**, so the list is what is used.
- **Licence basis:** the site says "Copyright © 2026 Weeks Dye Works - All rights reserved." and
  nothing more specific was found. **Beth ruled the basis enough** (D-138 ①), told that the
  repository is public and that the session is not a lawyer. Only numbers and names are taken, no
  picture.
- **No colour value, so an empty swatch.** The maker publishes none, and Beth ruled the empty swatch
  right for this hand-dyed thread too (D-138 ②, extending D-42 ③). `hexColor` and `colorFamily` are
  `null` on every row, so all of them file under "Unclassified".
- **Derivation:** `scripts/build-weeks-dye-works-fixture.py`, run with any Python 3 on the seven
  pages saved from a browser or `curl`, in order:
  `python3 -I scripts/build-weeks-dye-works-fixture.py PAGE_1.html … PAGE_7.html`, then
  `npx prettier --write prisma/fixtures/weeks-dye-works-threads.json`. The shop's pages differ on
  every load, so no file hash is pinned: the script holds the list to 364 results, each page to the
  range it says it shows, and the numbers to the shop's own filter, and stops on any gap, extra or
  repeat. Its rules:
  - **A product's title is its number and name:** "6-Strand Floss – 1123 Cornsilk". The "NEW!" that
    opens some titles is the shop's and is dropped.
  - **A letter is part of the number:** 1122 Winter Wheat and 1122a Coquina are two colours.
  - **Names as printed**, curly apostrophes included ("Queen Anne’s Lace"), and the maker's own
    spelling ("Shepard’s Blue").
- **None is marked discontinued**, since the maker does not say which are (D-51). Beth can tick one.
- **Left out:** the shop's 2-strand and 3-strand floss, pearl cotton and wool, each a list of its own
  (D-136 ④: six-strand floss only).
- **On an existing database** the loader adds the colours that are missing. One Beth typed under
  Weeks Dye Works herself is matched by its number and keeps her name; one she typed under another
  brand would get the maker's beside it (D-103).

### `mill-hill-beads.json` — Mill Hill's beads, 540 rows in thirteen lines

- **Brand, type, lines:** `Mill Hill` · `BEAD` · each bead's `line` is its heading on the sheet, in
  Beth's words: Glass Seed (120), Antique Seed (73), Crayon Seed (10), Frosted Seed (36), Petite
  Seed (41), Pebble (20), Size 6 (36), Size 8 (25), Small Bugle (24), Medium Bugle (18), Large
  Bugle (12), Magnifica (119) — BEAD-001 — and Glow in the Dark (6), which the 2026 sheet added —
  BEAD-003. A bead's line is a label and a filter, never a length, so it is text on the bead, not
  a line row: nothing needs creating for it.
- **The brand must exist.** The loader never creates a brand, so the fixture expects a `BEAD`
  brand named "Mill Hill". `prisma/seed.ts` makes it on a fresh database; on a deployed one Beth
  makes it in the app (Supplies → Brands), and until she does the loader skips the file with
  `[catalogue] Mill Hill: skipped — no brand "Mill Hill"`.
- **Source:** `[from a cited source 2026-12-14 — Wichelt's Mill Hill sheets, 2026 and 2010, not confirmed by Beth]`
  (the line names are Beth's own: BEAD-001, BEAD-003).
  - **The 2026 sheet, used for every bead it prints:** Wichelt's "Glass Bead Inventory", "updated
    2026 ©2003, Mill Hill®", `https://www.wichelt.com/freegraphs/bead_inventory.pdf`, linked from
    wichelt.com as "Bead Inventory List" (300,988 bytes, sha256 `3d57e7fe…fddd`, made
    2026-06-18), retrieved 2026-12-14. **Why this one:** it is the maker's own and the newest; the
    plan knew only the 2010 sheet (`docs/process/build-plan.md`, Stage C sources table), and
    C-2's first act was to look for a newer one. `millhill.com` did not answer on 2026-12-14, as on
    2026-10-25; `millhillbeads.com` is a shop that links no sheet.
  - **The 2010 sheet, for the 22 beads the 2026 one dropped:** the same title, "update 2010
    ©2003, Mill Hill®", `http://www.millhillbeads.com/images/bead_inventory.pdf` over plain
    `http://` (`https://` has an expired certificate), 68,924 bytes, sha256 `f3c106d8…160ab6e`,
    the hash the plan recorded, retrieved 2026-12-14. The full hashes are in the script, which
    refuses any other file.
- **Licence basis:** the maker's own inventory sheet, published free for its customers. Only codes,
  names and headings are taken; no colour value (the sheet has none), so every row has an empty
  swatch and files under "Unclassified" (D-42 ③).
- **Derivation:** `scripts/build-mill-hill-fixture.py`, run with a Python that has `pdfplumber`
  (built with pdfplumber 0.11.8 in a virtual environment):
  `<venv>/bin/python -I scripts/build-mill-hill-fixture.py SHEET_2026.pdf SHEET_2010.pdf`, then
  `npx prettier --write prisma/fixtures/mill-hill-beads.json`. It reads text and word positions,
  never pixels, and stops on anything it cannot account for. Its rules:
  - **Line.** The sheet is four columns a page, read top to bottom, first page then second; a
    bead is in the line of the last heading read before it. A heading with no line in the script
    stops it. Each bead's line is then checked against the number ranges the sheet gives (glass
    seed 00xxx and 02xxx, crayon 02058–02069, glow 027xx, antique 03xxx, frosted 6xxxx, petite
    40xxx, 42xxx and 45xxx, pebble 05xxx, size 6 16xxx, size 8 18xxx, bugles 7xxxx, 8xxxx and
    9xxxx, Magnifica 10xxx); a disagreement stops it.
  - **Code.** Five digits as printed, leading zeros kept (`00020`). Codes are unique across the
    whole sheet, and the script stops on a code printed twice. **No economy pack or 7-gram pack
    is a row** (BEAD-002): the sheet prints only the regular number and explains the others ("begins
    with a '2' instead of a '0'", Magnifica 7 grams "begins with number 11").
  - **Marks are dropped, never kept in a name.** Beside the code: `»` (2026) or `≈` (2010), a
    smaller pack; `+`, a 250-bead pack; `×`, also sold in an economy pack. After the name, care
    marks from the sheet's legend: `•` "Colors may be affected by bleach or detergent over a time",
    `*` "Colors may be affected by excessive friction" and, new on the 2026 sheet, `~` "Colors may
    fade by sun". None means discontinued.
  - **Names as printed**, spelling and abbreviations kept, never expanded by guess: "Fr.",
    "Mt.", "Bril.", "Cr.", "Dk.", "Ant", "Opales.", "Opal Sm. Topaz", and the sheet's own slips,
    "Opal Autmn Green", "Christmas Green." and "True Green.Opal". A word printed far to the right of a
    name belongs to the legend beside the last column, not to the name. Where the two sheets name a
    bead differently, the 2026 name is used: 03013 "Stormy Blue Heath." (2010 "Stormy Blue H.")
    and 10048 "Opal. Tea Rose" (2010 "Opaline Tea Rose").
  - **Order:** by line as listed above, codes ascending within each.
- **The 22 beads off the 2026 sheet, marked discontinued** (Beth's rulings D-107 ②, "All 540 now,
  marked later", and D-111). Probably no longer made, though the sheet does not say so. Each
  carries `"discontinued": true` and no `substituteNote`, since Mill Hill names none; the script
  writes the mark. On a database that already had them, migration
  `20261215180000_bead_discontinued_mark` marks them, once (the loader never writes a mark to a row
  that exists). Glass Seed 02037 Sheer Cinnamon, 02043 Mt.
  Pomegranate, 02044 Allspice, 02057 Crystal Sea, 02075 Grenadine, 02083 Opaque Lt. Mauve, 02086
  Purple Electra, 02093 Opaque Autumn, 02094 Opaque Moss; Antique Seed 03040 Flat Black, 03052
  Desert Peach, 03060 Sage Blue, 03063 Blue Twilight; Frosted Seed 62035 Fr. Peppermint; Small
  Bugle 72003 Peach Creme, 72005 Dusty Rose, 72006 Ice Blue, 72008 Sea Breeze, 72009 Ice Lilac,
  72035 Peppermint; Magnifica 10056 Misty Pink, 10115 Purple. No bead moved line between the
  sheets, which the script checks. The 2026 sheet added seven: 02101 Purple and the six Glow in
  the Dark beads.
- **Read by eye** on the rendered sheets: the nine glass seed beads above on the 2010 sheet, the
  six Glow in the Dark beads, and the Magnifica columns of the 2026 sheet, with the legend's `~`.
- **"Royal Blue" is six beads,** in Glass Seed, Petite Seed, Small, Medium and Large Bugle and
  Magnifica, beside 02065 Cr. Royal Blue and 60020 Fr. Royal Blue: only the line tells them
  apart, which is why every bead label shows it ("Mill Hill · Small Bugle").
- **On a deployed database** the loader adds the beads that are missing. A bead Beth entered
  herself under Mill Hill with the same five-digit code, case and spaces aside, is matched and
  marked rather than doubled (D-85); its line is left as she set it. **A code typed any other way
  is not matched**: zeros count (the table above), so a hand-typed `20` or `2020` stays beside the
  list's `00020`, and so does an economy-pack `22020`. Such a bead is merged by a data PR with a
  `formerCodes` entry (above).

### `kreinik-threads.json` — Kreinik's three lines and the discontinued colours, 567 rows

- **Brand, type, lines:** `Kreinik` · `THREAD` · `"Blending Filament"` (111), `"Very Fine #4 Braid"`
  (204), `"Fine #8 Braid"` (220), and `"Size not listed"` (32). The three names are Beth's, verbatim
  (THR-012); the fourth line is C-1's (D-51 ②). One code may sit in several lines, the same colour
  in each (THR-014), and a finish letter is part of the code (THR-015).
- **Source:** `[from a cited source 2026-12-12 — Kreinik's own chart, not confirmed by Beth]`.
  `https://www.kreinik.com/PDF/Metallic_Color_Reference_Chart.pdf`, "updated January 2024",
  retrieved 2026-12-12 (sha256 `d3be321a…cd413`). Two archived copies of the same file, from the
  Internet Archive (an `id_` address serves the original bytes), both retrieved 2026-12-12:
  `https://web.archive.org/web/20221010095836id_/https://www.kreinik.com/PDF/Metallic_Color_Reference_Chart.pdf`
  (captured 2022-10-10, sha256 `b94f28f8…ee53`) and
  `https://web.archive.org/web/20210203192100id_/https://www.kreinik.com/PDF/Metallic_Color_Reference_Chart.pdf`
  (captured 2021-02-03, sha256 `49c5da03…391a`). The full hashes are in the script, which refuses
  any other file.
- **Licence basis:** the maker's own colour chart, published for its customers. Only codes, names
  and which sizes a colour comes in are taken; no picture, and no colour value (the chart has
  photographs only, D-42 ③), so every row has an empty swatch and files under "Unclassified".
- **Derivation:** `scripts/build-kreinik-fixture.py`, run with a Python that has `pdfplumber`
  (this file was built with pdfplumber 0.11.8 in a virtual environment; `-I` skips a `--user`
  install): `<venv>/bin/python -I scripts/build-kreinik-fixture.py TODAY.pdf ARCHIVE_2022.pdf ARCHIVE_2021.pdf`, then
  `npx prettier --write prisma/fixtures/kreinik-threads.json`. It reads text and word positions,
  never pixels, and stops on anything it cannot account for. Its rules:
  - **Which colours go in a line.** Page 2's matrices star each size a colour comes in. A colour
    goes into Blending Filament, Very Fine #4 Braid or Fine #8 Braid when its row stars the BF, #4
    or #8 column, read from the main matrices (Basic, HL, V, F and L colours) and the Japan matrix,
    which has braid columns but no BF (so 001J, 002J and 321J go into #4 and #8). A star belongs
    to the column whose heading it sits under; a star under no heading, two in one column or one
    belonging to no row stops the script. Cords, Micro Ice Chenille, Petite Facets and ribbons stay
    out, with no line to hold them, so no code ends in `C`.
  - **Names** come from page 1, each read from the words set under its number, from today's copy
    or, for a colour it no longer prints, the 2022 copy's. The tabled discontinued colours are on
    neither page 1 except 026L, 027L and 029L (2022, the same spelling as the table), so the rest
    take the table's name, as printed there. A name the chart
    wraps is rejoined: a line-end hyphen joins two halves of one word ("Mid-night" is Midnight),
    unless a capital follows it ("Lemon-Lime" keeps its hyphen). Two names are settled by hand,
    checked against the rendered page: 9295 is printed run together as "BlueHydrangea" and loads
    as **Blue Hydrangea**, and 033L, which page 1 prints both as a Holographic colour ("Royal
    Blast") and as a Facets yarn ("Royal"), takes the Holographic name, since the braids are
    Holographic thread. Every other name is as printed, including its spelling ("Lavendar-tric" and
    "Cat’s Eye" on page 1, "ChaChaVerde" in the table).
  - **The 36 discontinued colours** (D-51). Page 2's "Discontinued colors & suggested
    substitutions" table, read by word position in its two columns, holds 52 entries; leaving out
    the 13 cords, 2 Micro Ice Chenille and 2 Petite Facets keeps 35, and page 1's grey **9132 Lemon
    Grass**, which the table does not list, makes 36. None is starred on today's chart. A colour
    starred on an archived copy goes into the lines its newest starring copy gives: **026L Punchy
    Purple, 027L Orangeruptis and 029L Dyelectric Blue** into all three (both copies star them), and
    **9132** into Blending Filament and Fine #8 Braid (the 2021 copy; the 2022 copy prints its row
    as "discontinued", and D-51 lets the stars win). The other **32** go once each into "Size not
    listed": 031L Berry Red, 034 Confetti, 041 Confetti Pink, 042 Confetti Fuchsia, 043 Confetti
    Green, 056F Blueberry, 057F Grape, 070 Mardi Gras, 195 Sunburst, 235 Red Ember, 271 Plum, 393
    Silver Night, 664 Magenta Blue, 2094HL Heather Hi Lustre, 3240 Opal, 3508 Rhumba Green, 3509
    ChaChaVerde, 3540 Bolero Black, 4001 Green Tea, 4002 Spiced Chai, 4003 Ginseng Gold, 4004 Earl
    Grey, 4005 Sugar Cube, 4006 Rosehip, 4639 Light Aqua, 5002 Pixiedust, 5004 Love Potion, 5007
    Brocade, 5008 Leprechaun, 5525 Lemon, 5530 Rosemary Green and 9300 Orchid. All 36 carry
    `discontinued: true`.
  - **Each discontinued colour's note** follows one rule from the table: `= <code name>` becomes
    "Kreinik suggests <code name>", `= NM` becomes "Kreinik: no close match", and `= NM (…)` becomes
    "Kreinik: no close match (…)", all as printed. 9132 has no table entry, so it has no note.
  - **033L Royal Blast and 042L Optic Opal**, starred under BF, #4 and #8 on both archived copies,
    are on no size of today's chart and not in the table. They go into the three lines, marked,
    with the note "No longer on Kreinik's chart (gone since 2022); Kreinik names no substitute"
    (D-51, the C-1b session's call). The script lists every BF, #4 or #8 colour on the 2022 copy
    that today's chart neither stars nor tables, and stops if it finds any other.
  - **051F–055F**, the glow-in-the-dark colours, stay in the lines the matrix stars for them,
    marked, with the note "Temporarily discontinued (Kreinik, May 2026). Kreinik hopes to bring it
    back.", from the notice on `https://www.kreinik.com/store/shop-needlework/metallic-threads/color-card/`
    (2026-05-29): "temporarily discontinued … in all sizes", and "hope to bring them back in the
    future".
- **Read by eye** on the rendered pages (C-1b): 001 in all nine sizes, 556 and 5765 in #4, #8, #12
  and #16, 002HL, 001L, 001J, and the five archived rows and 9132's on both copies, which agree.
- **On a deployed database** the loader adds these rows. A colour Beth entered herself under one of
  the lines with the same code, case and spaces aside, is matched and marked rather than doubled
  (D-85).
