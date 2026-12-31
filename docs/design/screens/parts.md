# Parts — design canon (layout only)

**What this is:** how a project's parts look and work, as Beth picked them at `/design-session DS-7`
(rulings **D-140**, **D-141** and **D-142**, 2026-12-27). It is the spec the Stage S screens are built from
(hard rule 4) and it supersedes DesignOS's SAL list (`ChartDetail.tsx`, `FilesTab`).

**Layout only.** The drawings use the app's colours and type as they stood in December 2026. DS-1
has not run, so a colour or a typeface named here is today's, and DS-1 may change it. Where things
sit, what they say and what they do are canon.

**What is ruled and what is not.** A heading that carries a label (1A, 8B) is Beth's pick. "As
drawn" means she saw that one drawing and accepted it ("9 looks good"). A bare question number,
(5) or (8), is a drawing with no label that her answer to that question accepted: D-140 ⑤ and
D-141 ② say how. **Question 6 is the exception:** she answered about files only and said nothing
of its other two drawings, and silence is not a ruling, so both are calls 15 and 16. Anything
under "The session's calls" or "Not drawn" was never put to her by itself: build the call as
written, show it on the preview, and treat her word there as the ruling. The rules behind the numbers (which total
wins, what "so far" means, how a finish tops up) are S-0's in `docs/process/build-plan.md`, never
restated here.

## The drawings

Two private pages hold every drawing Beth saw, picked or not:

- "Parts: second look", questions 7 to 14: https://claude.ai/artifact/GsKA3u31PfoUH4saupeoGc (slug
  `807f751b-a5a7-42f8-b295-8735e65b8c79`)
- "Parts: first look", questions 1 to 6: https://claude.ai/artifact/VZm9UpWmAjKQRyfsUdtamr (slug
  `e752e3a1-775d-47e4-b806-7b902f7c4b65`)

A third, "Caught up on a SAL" (F-37; D-176), holds the two bars of §9 and the one she did not pick, a single
bar with stripes: https://claude.ai/artifact/Lh6j4DqS6Nkx6Cj7qYvwrD (slug `9f76e9de-c1d8-494b-8f09-46ee698a6d76`). Its
drawings are on its one page, from `mock-c.js`.

A fourth, "Getting stitches into a part" (F-38; D-177), holds the logging box's question both ways and the Parts card's
line: https://claude.ai/artifact/R168byFHWKymwVdTFtSL51 (slug `c25e7d6f-89de-46c4-b618-fd9ee2b835ec`). Its drawings are
on its one page too, from `mock-d.js`.

Each drawing is one address of the second page's `mock.html`, which draws the first look's screens
too. This file names a drawing by what follows the `#`, for example `s=project&v=tab`. Two more
parts of the address apply to every drawing: `d=` picks the example project (`twelve`, a set of
twelve months; `sal`, a SAL with 3 of 12 parts in; `trio`, three designs with no expected number)
and the frame's width is the reader's to set (Beth saw 390, 820 and 1280). How the pages are
fetched, edited and looked at is in `docs/process/work-log/notes.md`, "Design drawings".

**Read the drawing before building its screen.** The words below say what was picked and what each
state reads; the drawing carries the spacing, the sizes and the class names, which were copied from
the app's own components.

| Not picked, still on the pages     | Address                                       |
| ---------------------------------- | --------------------------------------------- |
| 1B parts as a card on the Overview | `s=project&v=card`                            |
| 2B parts as picture tiles          | `s=project&v=tiles`                           |
| 3B a part opens as a box           | `s=partbox`                                   |
| 4A logging by tapping the part     | `s=log&v=chips`                               |
| 6 files matched in name order      | `s=match`                                     |
| 7B a line in Stitching Progress    | `s=overview&v=line`                           |
| 8A a small photo on the row        | `s=photo&v=thumb`                             |
| 10A a part beside each file        | `s=files&v=byfile`                            |
| 13B other screens stay quiet       | `s=elsewhere&v=gallery&st=quiet`, `whatsnext` |
| 14B a line in the Completed card   | `s=stats&v=overview&st=line`                  |

## 1. The project's page

**1A: parts get a tab of their own.** `s=project&v=tab`

- The tabs read Overview, Parts, Supplies, Sessions. The hero is unchanged, but for a SAL with parts still to come (§9).
- **"Last stitched" strip**, between the hero and the tabs: a card with the label "Last stitched",
  the part's name, its line as a row shows it (§2) with its percentage, and two buttons, "Open
  pattern" and "Log Stitches". Call ①. A part with no file has no "Open pattern" (D-171).
- A project with no parts keeps today's three tabs and has no strip. Call ②.

## 2. The Parts tab

**2A: rows.** `s=project&v=tab`

- **Header:** on the left, the count: "12 parts", or "3 of 12 in" while fewer are entered than
  expected, then "· 2 finished" once any are. On the right, "Select", "Add pattern files" (D-169, §7) and "Add part".
- **The list:** one card, a row per part, in the parts' own order. A row holds:
  - a square with the part's number; a finished part's square is tinted and holds a tick (call ③)
  - its name, and under it one line:

    | The part                              | The line reads                       |
    | ------------------------------------- | ------------------------------------ |
    | has a size, nothing logged            | "2,700 stitches"                     |
    | sized by width × height, no count yet | "2,700 stitches (approx.)"           |
    | has a size and stitches logged        | "1,674 of 2,700 stitches"            |
    | has no size, nothing logged           | "No stitch count yet"                |
    | has no size, stitches logged          | "620 stitches · no stitch count yet" |
    | is finished, with a date              | "Finished Jan 28, 2026"              |
    | is finished, no date                  | "Finished · no date"                 |

  - its progress: a thin bar and a percentage from 640px up, the percentage alone on a phone, and
    neither for a part with no size. A finished part reads 100%.
  - its pattern: a file button that opens it, or a dashed "+ File" where it has none. Where it has
    several (D-169), the button opens the first (§7)
  - a chevron: the row opens where it is (§3)
- **Under the list**, while fewer parts are in than expected: a dashed box, "9 more to come". Call ④.
- **Empty** (`s=project&v=empty`): "No parts yet", "Add the months, windows or designs this project
  is stitched in.", and an "Add parts" button.
- **8B: rows keep their numbers and ticks.** A part's picture never shows on its row.

## 3. One part, open

**3A: it opens where it is.** `s=project&v=inplace`, with `st=wxh`, `uncounted`, `finished`,
`nodate`

The row unfolds into a panel and the rest of the list stays around it. On the left, the part's
picture, or a dashed "Add picture". On the right, its progress bar and percentage (none without a
size), then five lines:

| Line     | Reads                                                                                                                                                                                                          |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size     | "2,700 stitches". From width × height: "2,700 stitches (approx.)", "from 45w × 60h", and an "Add exact count" link. With none: "No stitch count yet" and "Add a size".                                         |
| Stitched | "1,674 stitches · 62%". With no size: "620 stitches" and "No percentage until it has a size". Finished: "2,700 · 100%", and where its sessions fell short, "2,480 logged in sessions, 220 untracked" (call ⑤). |
| Finished | "Not yet", the date with a "Change date" link, or "Finished, no date" with an "Add date" link.                                                                                                                 |
| Pattern  | each file's name, which opens it, and an "Add file" link under them (D-169).                                                                                                                                   |
| Colours  | "9 of the project's 24", and three links: "Same as February" (the part before; absent on the first), "All colours", "Choose".                                                                                  |

Under them: "Mark finished", or "Undo finish" on a finished part; "Edit"; "Move"; and, apart at the
far end, "Remove part".

**Moving a part (D-147; not drawn, Beth picked it from a description).** "Move" opens a box that asks
where the part goes and lists the places, one to pick: "First", then "After January", "After
February" and so on. S-2c's own calls, for her to see on its preview: the box's words, "Move March"
and "Where should it go?"; beside each place, the number the part would have there; the place it is
already in left out; and no "Move" on a project's only part.

**8B: the finished photo shows here.** `s=photo&v=plain`. An open part's picture is shown large, with
a "Change photo" link under it. **A part keeps one picture** (D-141 ⑩): the designer's until she
swaps it for her finished photo.

S-9's own calls, for her to see on its preview: the whole picture shows, never cut to fit, with a plain band beside
a tall one; "Add picture" and "Change photo" on the open part open the device's own file box and what she picks is
the part's straight away ("Edit" and "Mark finished" wait while it uploads), while in Edit nothing changes until "Save"; Edit shows the picture small and whole (D-174), with a cross
that takes it off; a picture that cannot be shown says "The picture couldn't be loaded just now."; where the part
has a picture, the finish step says "It takes the place of the picture this part has now." before "You can add or
change it later."; a photo that cannot be saved stops the finish and says why; "Remove part" says the picture goes too.

S-17's own calls, for her to see on its preview: the "Remove part" box says each thing that is true of that part, and
"Everything else on the project stays as it is." only when nothing else changes. "The 420 stitches logged for it stay on
the project."; where the project's total comes from its parts, "The project's total goes from 3,000 to 2,000 stitches.",
ending ", its width × height." where it falls back to that; where every expected part was in, "2 of the project's colours
go back to “so far” until every part is in, and skeins you have for them don't count as kitted until then."; and where
the part was the last one with no figure for a colour, "1 of the project's colours is no longer “so far”."

**Editing, as drawn (9).** `s=after&v=edit`. "Edit" turns the panel into a form, in place: Name ·
Size, as width × height · Stitch count, with "Leave empty to work it out from width × height. Add the
exact count any time, even after it's finished." · Pattern: "Upload a file" and "Pick from this
chart's files" (D-169 lists the files it has above them, each with a cross that takes it off) · Picture (optional): "Add picture" · Colours: "Same as January", "All colours",
"Choose", and "None chosen yet. Leave this until you have the key if you like." Then "Save",
"Cancel", and "Remove part" at the far end. Every field can wait.

## 4. Adding parts

- **From a saved project (5).** `s=project&v=empty`. A project ticked SAL has the Parts tab from the
  start, showing the empty state. Any other project has "Add parts" in its ⋯ menu, above "Delete
  Project", and looks exactly as it does today until she uses it. Call ②.
- **Several at once (6; call ⑮).** `s=add`. A box, "Add parts": "How many" · "Name them", one of "Months"
  (with "Starting with" and a month), "Part 1, 2, 3" or "My own" · "Names", a numbered box per part,
  filled in from the pattern and each one changeable, with "Change any name here. Sizes, files and
  pictures come after." The button counts: "Add 12 parts".
- **Straight after (9).** `s=after&v=added`. The rows are in, each waiting for its size and its
  file. A note above them: "12 parts added. Open one to give it a size, a pattern and its colours. Do
  it now, or whenever you have them." Nothing has to be filled in before she can stitch and log.
- **One more, the month after (9).** `s=after&v=next`. "Add part" opens a box that says "Part 4 of
  12": Name, filled in with the next one in the pattern · Pattern (optional): "Add this part's
  file" · Size (optional): width × height, or a count · Colours, one of "Same as Part 3" (chosen),
  "All the project's colours", "I'll choose later".
- **From the chart form (5).** `s=form`. SAL is one of four cards beside Paper Chart, Digital and
  Kit. Ticking it shows "Parts expected" under the cards, a short number box, with "How many parts it
  will have when it is all released. Leave empty if you don't know. You add the parts themselves on
  the project's page, after saving." Call ⑥.
- **Stitches done before the app** (D-168; not drawn, Beth picked it from a description). On the chart form,
  under Total Stitch Count, on any chart, new or edited: "Starting Stitches", the words the project's page
  already uses, with "Stitches you'd already done before adding this project to the app." under it. S-7's own
  words, for her to see on its preview: "Starting stitches must be 0 or more, or left empty".
  An Unstarted, Kitting or Kitted project with stitches done shows the Stitching Progress card first on its page, or straight after the Parts card where it has parts (§9).

## 5. A part's colours

**As drawn (9).** `s=after&v=colours`, and `&st=counts`

"Choose" opens a box, "February's colours": "Tick the project's colours this part uses." (call ⑦)

- Three shortcuts: "Same as January", "All colours", "None".
- The project's colours as a tick list: tick box, swatch, number, name.
- "A colour not on the project yet": a search by number or name, with "It joins the project's
  Supplies list too, so you never enter a colour twice."
- At the foot: "5 of 24 ticked", "Cancel", "Done".
- **Where the pattern gives stitches per colour for each part** (`st=counts`): each ticked colour has
  a stitches box at the end of its row, and the box says "Type the stitches where the pattern gives
  them for this part. Leave a box empty where it doesn't." Call ⑧.

S-10's own calls, for her to see on its preview: the list runs threads by number, then beads, then specialty items, and
names the brand beside each only where the project has more than one; the box's shortcuts only fill in the ticks,
and "Done" saves, while "Same as February" and "All colours" on the open part save at once, and in Edit everything
waits for "Save"; "Same as" is left off where the part before has no colours, so one tap never empties a part, and "Add
part" then starts on "I'll choose later"; a part with none reads "None of the project's 24"; a project with no colours reads "No colours on the project yet", and "Add part" then asks nothing about them; "Remove part" says "Its colour ticks go too, and the colours stay on the
project's Supplies list."

S-10b's own calls, for her to see on its preview: on the Supplies tab, removing a colour that parts use asks "Remove DMC 310?" and says "This takes it
off the project, and off the parts that use it: January and February. This cannot be undone."; a colour no part uses goes
in one tap. The Supplies page's delete box adds "and from every part it's ticked for" where a part uses the item. Where she typed stitches for the colour on those parts, both boxes add "The 680 stitches
you typed for it there go too." (S-17).

S-10c's own calls, for her to see on its preview: the search has the Supplies tab's Thread, Beads and Specialty buttons above it,
which the drawing leaves out, because a new colour has to be made as one of the three; it is that tab's own search, brand headings
and "Create" included; a colour joins the project the moment it is picked, in Edit too, and stays there on "Cancel", while its tick
waits for "Done" or "Save"; the box then says "415 Pearl Gray is on the project's Supplies list now, and ticked here."; one already
on the project reads "On the project" in the list, and picking it only ticks it; a project with no colours still offers "Choose"; the
foot of the box stays in view while the rest scrolls.

S-11's own calls, for her to see on its preview: beads and specialty items get no stitches box, because no skeins are worked
out from them; "Same as February", on the open part and in Edit, opens the box, ticks already changed, when it would take away stitches she
typed, and saves nothing until "Done"; the Supplies tab's Stitches column shows the parts' sum where she has typed no count for the
whole project, a count typed there wins, and typing 0, or the parts' own sum again, leaves it to the parts; there a need reads "2 sk so far" with the reason under the colour's name;
"Remove part" says "The stitches you typed for them go as well, so any skeins worked out from their stitches change."

## 6. Finishing

- **One part (8).** `s=finish`. "Mark finished" turns the open part's panel into "Finish March":
  "Finish date (optional)", filled in with today, "Clear it if you don't remember the day." ·
  "Finished photo (optional)", "Add finished photo", "You can add or change it later." Then "Mark
  finished" and "Cancel". The date and the photo are asked together and either can be skipped.
- **Several in one step (6; call ⑯).** `s=project&v=select`. "Select" puts a tick box on every row and
  takes away the file buttons and chevrons. The header becomes a bar: "3 selected" · "Finish date
  (optional)" · "Cancel" · "Mark 3 finished". A finished part has no tick box (D-167).
- **After the last part she expects** (D-167; not drawn, Beth picked it from a description). A box: "Every part is
  finished", "Mark Twelve Months finished too?", "Finish date (optional)" filled in with the latest of the parts'
  dates (where none has one, any date the project already has), "Mark project finished" and "Not now". It asks once, at that moment, after one part or several, and
  never on a project already Finished or FFO. "Not now" changes nothing.
- **Undo:** "Undo finish" on the open part (§3). A finished part with no date reads so, with "Add
  date".
- **S-6's own calls, for her to see on its preview:** "Change date" beside a date; a "Clear date" button by
  the box, and once it is empty the words "No date. It will read “Finished · no date”."; changing a date
  later asks "When March was finished"; undoing a finish drops its date without asking; and the "Remove
  part" box saying what goes: "Its 220 untracked stitches go with it. The project's progress can drop further,
  since its stitches may then count for another part.", or the second sentence alone, "can drop", for a part with none untracked. Where a part is finished, the bar of §11 ends "The
  project's progress can change, since a finished part already counts in full." in place of "Only the part
  changes."
- **S-6b's own calls, for her to see on its preview:** "Select" starts with nothing ticked and no date, and is
  left off once every part is finished; a line under the bar reads "No date. They will read “Finished · no
  date”.", or "Every part you tick gets this date."; the box's empty date reads "No date. You can add one later
  from the project's edit page."; and if a picked part was removed or finished in another tab, none is changed:
  "The parts have changed. Reload the page and pick again." A box left open while the project moved on
  elsewhere is refused the same way: "This project has changed. Reload the page and look again."

## 7. Pattern files

**A part can have several files (D-169).** Beth ruled it at `/work-item S-8`, after the drawings, which
show one. The open part lists them all and each opens with a tap; the row's button opens the first,
which is the one added to the chart first: the app keeps no record of when a file was given to a part.
A file belongs to one part at a time, so giving it to another moves it.

S-8's own calls, for her to see on its preview: "+ File" and "Add file" open the device's own file box,
and what she picks is the part's straight away, while in Edit nothing changes until "Save"; "Pick from
this chart's files" opens a list, a file that is another part's marked "January's"; a file that uploads
but is not given to its part says so, "feb.pdf is saved in Working Copies on the Overview, but it isn't
February's yet."; and "Remove part" says "Its file stays in Working Copies on the Overview."

**10B: a file beside each part.** `s=files&v=bypart`

She adds every file she has in one go and points each at its part; nothing is renamed. The button
"Add pattern files" that opens the box sits beside "Select" on the Parts tab (D-169). The box,
"Add pattern files": "Pick each part's file from the ones you just added." · "Add more files" ·
the parts as a list, each with a picker of the files just added, reading "Choose a file" and
standing out until one is picked. **Where a file's name says which part it is, that part's picker
is filled in as a guess she can change**, as 10B drew it and its question said. Nothing is matched
for her: D-140 ⑥ ruled matching by name alone out. Under the list:
"5 files added, 3 not given to a part yet. A file you give to no part stays with the chart's other
files." Then "Cancel" and "Save".

S-8b's own calls, for her to see on its preview: the button opens the device's own file box, and the box
above follows with what she picked; a part takes one file each time, and one that has some already says
"Has 2 files" and does not stand out; picking a file for a second part empties the first one's picker; a
picker already filled in stays so when a file added later names the same part; a file picked twice is listed once; once
every file is given, the line under the list reads "5 files added, each given to a part."; and when a file
fails to upload the others are saved, and the box stays open with that one: "july.pdf: Upload failed.
Please try again. Everything else is saved." The guess also leaves out the file's type and any accents, takes
"Flower Border" over "Flower" when a name holds both, and guesses nothing for a file that names two parts.

A part's file is one tap away in three places: its row's file button (§2), the "Pattern" line of
the open part (§3), and "Open pattern" on the "Last stitched" strip (§1). The chart's own list of
files is the "Working Copies" card at the foot of the Overview, and a part's file is still listed
there: the project's page has no Files tab.

## 8. Logging

**4B: a box beside each part.** `s=log&v=rows&st=one` and `&st=two`

On a project with parts, the Log Stitches box's "Stitch Count" becomes a list, and there is no
separate count to fill in:

- a row per part, its name with a number box at the end: the last part she stitched first (call ⑭),
  then the unfinished ones in order, three in all
- a last row, "Not for a part"
- a line that unfolds the rest: "7 more parts · 2 finished", which is what the drawing
  itself reads for a set of twelve. Finished parts are tucked away here.
  S-4's own call, for her to see on its preview: editing a session already given to a tucked part
  keeps that part's row in view.
- "Total", which adds itself: 150 beside March and 80 beside April read 230
- "Type beside each part you stitched. The total adds itself."

**Stitches left beside "Not for a part" are asked about once** (D-177 ②), when she presses "Log Stitches": "Which part
were these 150 stitches for?", in the box's warning colours, with a button for each unfinished part the rows show first
and "More parts" for the rest. Tapping one moves the number to that part's row, on top of anything typed there, and "Log
Stitches" is back. "Log With No Part" logs them as they are, and "Go Back" returns to the rows. F-38's own calls, for her
to see on its preview: an edit asks only when it leaves more stitches to no part than before, about all of them, and its button reads "Save With
No Part"; the second tap of a double tap never answers; this question comes before
the one about 100%; and where every part is finished, the finished ones are offered at once.

One part is one number typed once. Picking a part is never required (S-R3). Project, Date, Time
Spent and Progress Photo are unchanged, and so is the box itself: a centred dialog at every width.
A project with no parts keeps today's single count.

## 9. The reminder on the Overview

**7A: a Parts card, a square per part, each part's percentage under it.** `s=overview&v=card`

The first card on the Overview, "Parts", with "See all parts" at its top right, which opens the
Parts tab:

- a line: "**2** of 12 finished · 10 to go", and for a SAL "· 9 not out yet". The 12 is the number
  expected, or the number entered where none is expected or more are in than expected, so "to go"
  and "not out yet" never go below nothing. §12's lines count the same way.
- while any logged stitch is for no part (D-177 ①, ③), in the warning colours of §8's question: "**620** stitches have no part yet",
  with a "Give them to a part" button, which opens those sessions (§11). It counts every session, the rest of a partly
  given one included, and leaves starting stitches out. No line when there are none, or when the sessions could not load.
- a square per part, in order, wrapping:

  | The part                 | Its square                                    |
  | ------------------------ | --------------------------------------------- |
  | finished                 | tinted, with a tick (call ③)                  |
  | finished, with a picture | the picture, a small tick in its corner       |
  | the last one stitched    | its number, outlined in the app's main colour |
  | any other                | its number, on grey                           |
  | expected and not out yet | its number, in a dashed outline               |

- under each square, that part's percentage; nothing under a part with no size or one not out yet
- "Last stitched: March · 62%", left off where there is no such part (call ⑭)

Stitching Progress and Pattern Details follow it, unchanged but for the caption under "Completed", which names all it adds
up: "Auto-calculated from 5 sessions, 3,000 starting stitches, and 220 untracked stitches" (S-17's own call, for her to
see on its preview).

**A SAL with parts still to come** (D-175, D-176). While fewer parts are in than expected, on a project being stitched
or on hold:

| Where                  | Every part that is out is finished                       | One is not                                              |
| ---------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| Stitching Progress     | "Caught up" with a tick, over a full bar                 | "75% of the parts out", over a bar at 75%               |
| under that bar         | a thin grey bar, "25% of the whole design"               | the same                                                |
| the Parts card's line  | "Caught up · 3 of 3 parts out · 25% of the whole design" | "75% of the parts out so far · 25% of the whole design" |
| the hero, before its % | "Caught up", then "25% of the whole design"              | "75% of the parts out", then "25% of the whole design"  |

"Caught up" carries its tick in all three places, and needs no stitch counts. The percentage of the parts out needs a real count on every part that is out
(D-163); without one, all of these stay as they are on any other project. Every stitch on the project counts towards it,
given to a part or not. F-37's own calls, for her to see on its preview: the hero's words while a part is unfinished,
that the percentage stops at 99 until every part that is out is finished, and that a project not started, finished or FFO says none of this, as §12's lines do. The cards are §12's.

S-13's own calls, for her to see on its preview: a finished part's picture fills its square, cut to fit, and one that
cannot be shown gives way to the tick; resting the pointer on a square names its part; no more than 100 squares are
drawn for parts not out yet, then "+20 more", so a slip in "Parts expected" cannot hang the page.

## 10. Numbers that disagree or are partial

**As drawn (11).** The rule is S-R2.

- **Her count and the parts disagree.** `s=numbers&v=disagree`. A notice at the top of the Parts
  tab: "The parts add up to 12,400 stitches" · "The project's own stitch count says 10,000, so
  10,000 is the one in use." · "Keep 10,000" · "Use 12,400". Her number stays in use until she taps
  the second. **"Use 12,400" clears the number she typed,** so the total follows the parts from
  then on and the notice does not come back (D-142 ①). The notice shows only once every expected
  part is in and has a stitch count (call ⑰). **"Keep 10,000" puts the notice away until
  the parts add up to a different number,** on every device, and then it asks once more (D-142
  ②). **A chart with no width × height** is asked for it first (D-165): a third line, "To use 12,400,
  add the chart's width × height first.", and an "Add width × height" button to the chart's edit form
  where "Use 12,400" would be. The wording is S-3c's own.
- **"So far": not built (D-164).** A chart entered with no width × height has a stitch count of its own
  (D-165), so a project's total never reads it.
  As drawn: `s=numbers&v=sofar`. The hero reads "Stitch Count: 3,950 so far" and "3 of 12 parts
  in", with no size label and no percentage. Stitching Progress has no bar: "Completed 3,420
  stitches", "Stitch Count 3,950 so far" over "3 of 12 parts in", and "No percentage yet. It shows
  once all 12 parts are in and sized, or once the project has a stitch count of its
  own." Pattern Details reads "3,950 so far".
- **"So far" on the shopping list.** `s=numbers&v=shopping`. A colour counted for only some of its
  parts reads "0/2 so far", with a line under it: "2 of its 3 parts counted. More may be needed."
  Call ⑪. It stays so until every part she expects is in, reading then "3 of 12 parts in. More may be needed."
  **Where another project's need for the colour is unknown, the figure reads "0/2 + unknown"** over the same line
  (D-170). S-11's own calls: the line names its project where the colour is in several, and the Shopping List tab
  reads "2 skeins so far", never less than 0, and a line ticked off there comes back unticked when its figure grows; skeins
  bought past a need that then comes out lower stay on the record.

## 11. Earlier sessions

**As drawn (12).**

- **Sessions say which part.** `s=sessions&v=list`. The project's Sessions tab gains a "Part"
  column after Date: "No part", the part's name, or for a session shared between two, each name with
  its stitches ("March 150 · April 80"). A shared session is one row. On a phone the same words sit
  under the date. Above the list: "31 sessions logged · 28 for no part", "Select", "Log Session".
- **Give several to a part in one step.** `s=sessions&v=give`. "Select" puts a tick box on every
  session and takes the edit buttons away. The header becomes a bar: "5 selected" · "Give to" and a
  part · "Cancel" · "Give 5 sessions" · "Each session keeps its date, time and stitches. Only the
  part changes." Call ⑫. **Past the part's size it asks first, in the bar** (D-166): "This takes March past
  100% — 2,780 of 2,700 stitches. Give them anyway?", and pressing the button again gives them.
  **Another part's stitches are asked about too**, in the same place (D-178): "This takes 150 stitches from March
  and 80 from April. Give it anyway?" What the picked part already has is not counted, and nothing is asked when no
  other part loses any. Both at once are one question: "This takes March past 100% — 2,980 of 2,700 stitches. It also
  takes 80 stitches from April. Give them anyway?" The wording is F-38c's own, for her to see on its preview.
- **The Sessions page says it too** (D-166): the same "Part" words, after the project's name. A session on a
  project with no parts is left blank, and the column is there only when a listed session's project has
  parts. Giving sessions to a part stays on the project's own tab.

**Only those with no part** (D-177 ①), opened from the Parts card's line (§9): the same list, holding only the sessions
with stitches for no part, a partly given one included. Above it: "Showing the 4 with no part · Show all 31", and
"Select", with nothing ticked. As drawn, "Log Session" is not there until "Show all". F-38b's own calls, for her to see
on its preview: the list is whole again by itself once every stitch has a part, and until then, or "Show all", it stays
short while she looks at the project's other tabs.

S-5b's own calls, for her to see on its preview: a session given only partly to parts reads "March 150 · No
part 80"; "28 for no part" counts the sessions given to no part at all, and goes when there are none; "Select"
starts with nothing ticked.

Sessions logged before the parts existed are for no part, and leaving them so is fine.

## 12. Other screens

**13A: they say it.** `s=elsewhere&v=gallery&st=says`, `s=elsewhere&v=whatsnext&st=says`

- **Gallery card**, for a project being stitched or on hold: one more line, "2 of 12 parts finished",
  between the stitches line and the colours line. Call ⑬.
- **What's Next card:** its line says how many parts there are, never how many are finished, a
  started project marked "Kit up first" included (D-172 ③): "12 parts", "3 parts", or "3 of 12 parts in". The stitches line above it was
  drawn reading "3,950 stitches so far"; that is not built (D-164).
- **Both dashboards' Currently Stitching cards** carry the gallery's line. They were not drawn: the
  page said they would follow her pick. So do the Dashboard's "Rediscover This One" card and the
  Project Dashboard's progress rows (D-172 ②).

**A SAL with parts still to come** (D-176; F-37b). Wherever §9 has something to say of a project, its cards say it too,
in the place of their one bar and its bare percentage. The parts-finished line stays:

| Where                                                    | What it shows                                                                                       |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| gallery card, Currently Stitching, "Rediscover This One" | §9's words and two bars, smaller                                                                    |
| the gallery's list and table, the progress rows          | the same, with "25%" alone beside the thin bar                                                      |
| the list and the progress rows on a phone, with no bars  | a line under the name: "Caught up", then "25% of the whole design", or "75% of the parts out" first |

F-37b's own calls, for her to see on its preview: Currently Stitching's bars sit under the designer, not on the cover,
where a second bar and its words could not be read; "Rediscover This One" grows taller for them; the list's phone line
gives up its stitch count for them; the table on a phone has no progress column, so it says nothing there; and a
progress row stays in the group its share of the whole design puts it in, so one whose whole size is not known says "Caught up"
among the unstarted.

## 13. The Stats page

- **14A: "Parts finished" is a fifth card.** `s=stats&v=overview&st=card`. On the Overview tab's
  Lifetime row, after "Completed": "Parts finished", the all-time number, and "7 this year" under
  it. Five cards across on a wide screen, three on an iPad, two on a phone with the fifth filling
  its row.
- **Stitches she never logged, as drawn (14).** `s=stats&v=records`. On the Records tab, "Stitches
  logged" stays sessions only, with one line under it: "plus 3,000 untracked". **The word stays
  "untracked"** (D-141 ⑨).

## The session's calls

The drawings made these and Beth was not asked about each by itself. Three of them, 9, 10 and 13,
she has since ruled (D-142, D-172), and they keep their numbers here so that references hold. The other
fourteen are not rulings: build each as written, show it on the preview, and her word there
rules. She was told all of them on 2026-12-27: 6, 8, 14, 15, 16 and 17 when this file was written,
the rest when the second look closed.

1. The "Last stitched" strip exists at all, with its two buttons, and is left off until a session
   names a part (call 14).
2. The Parts tab shows only on a project ticked SAL or one that has parts. Any other project gets
   "Add parts" in its ⋯ menu.
3. A finished part is marked in the Finished status's violet.
4. "9 more to come" under a SAL's list.
5. A finished part that fell short reads "2,480 logged in sessions, 220 untracked". The 220 is what
   S-R4 topped the project up by for that part, never the bare shortfall, so the parts' figures add
   up to the Stats page's line. Where stitches given to no part already cover the shortfall, the
   top-up is nothing and the line is "2,480 logged in sessions" alone.
6. "Parts expected" shows on the chart form only while SAL is ticked.
7. A part's colours open as a box, not in place.
8. The stitches boxes in the colours box: the drawing does not say what turns them on. The call:
   every ticked colour has one, and it can always be left empty.
9. **Ruled, D-142 ①.** "Use 12,400" clears her typed count (§10).
10. **Ruled, D-142 ②.** "Keep 10,000" lasts until the parts' sum next changes, which is why S-1 keeps
    the sum she said it against (§10).
11. A "so far" skein figure is never ticked off as bought, as today's "+ unknown" mark is not.
12. Any session can be given to a part, one already given to another included, and the whole
    session goes.
13. **Ruled, D-172 ①.** The gallery's line shows on cards of projects being stitched or on hold, and
    on no other status.
14. "The last part stitched" is the unfinished part named by the newest session that names one. A
    session for no part is passed over, and so is a finished part: once March is finished, the
    answer moves to the unfinished part she stitched most recently before it. Where the session
    was shared, it is the part with the most stitches in it, and on a tie the earlier in the
    parts' order. Where no session names an unfinished part there is none: no strip, no "Last
    stitched" line on the Overview card, and the logging box lists the unfinished parts in order.
    The three all use this one answer.
15. The names that fill themselves in, in "Add parts" (§4). Drawn at question 6, where she answered
    about files only.
16. Finishing several parts in one step from "Select" (§6). Drawn at question 6, the same.
17. The notice of §10 shows only when the parts' sum is one S-R2 would use: every expected part is
    in and has a stitch count (D-163). A SAL with 3 of 12 in never offers "Use 3,000".

## Not drawn

Nothing is left here: "Open pattern" where the last part stitched has no file was the last, and the button is left off
(D-171). A case found later is asked of Beth before it is built (hard rule 4).

These follow a pattern the app already has, so they need no drawing: the "Remove part" dialog is
the app's delete dialog with S-R6's words; a part logged past its size warns as a project does
today. S-5's own words for it, for her to see on its preview: "This takes March past 100% — 2,780 of 2,700
stitches. Log it anyway?", one sentence for each part and one for the project, asked once.

## Which item builds what

| Section                                                                      | Item  |
| ---------------------------------------------------------------------------- | ----- |
| §2 rows, §3 the open part and Edit (name, size), §4                          | S-2   |
| §2 "3 of 12 in" and "9 more to come", §4 "Part 4 of 12" and "Parts expected" | S-2b  |
| §3 "Move"                                                                    | S-2c  |
| §10 the notice                                                               | S-3c  |
| §8                                                                           | S-4   |
| §2 and §3 progress                                                           | S-5   |
| §11                                                                          | S-5b  |
| §6 one part and undo, the "· 2 finished" count, "Undo finish", "Add date"    | S-6   |
| §6 several in one step, the offer to finish the project                      | S-6b  |
| §4 the "Starting Stitches" box                                               | S-7   |
| the file button, "+ File", the Pattern lines, the Pattern box in "Add part"  | S-8   |
| §7 the "Add pattern files" box, 10B                                          | S-8b  |
| §3 the picture, "Change photo", §6's photo box                               | S-9   |
| §5 ticks, §4's colours choices, the Colours lines                            | S-10  |
| §5 the questions before a colour's ticks go                                  | S-10b |
| §5 "A colour not on the project yet"                                         | S-10c |
| §5 stitches per colour, §10 the shopping list                                | S-11  |
| §13                                                                          | S-12  |
| §1 the "Last stitched" strip, §9                                             | S-13  |
| §12                                                                          | S-14  |
| §9 a SAL with parts still to come                                            | F-37  |
| the same on the cards of §12                                                 | F-37b |
| §8 the "which part" question                                                 | F-38  |
| §9 the line for stitches with no part, §11 the list it opens                 | F-38b |
| §11 the question before another part loses stitches                          | F-38c |
