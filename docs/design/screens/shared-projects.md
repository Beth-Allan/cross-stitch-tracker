# Shared projects — design canon (layout only)

**What this is:** how shared projects look and work, as Beth picked them at `/design-session DS-8`
(rulings **D-179**, **D-180**, **D-181** and **D-183**, 2026-12-31, which together are the approval that
makes it canon). It is the spec the Stage G screens are
built from (hard rule 4, G-R10). Nothing in DesignOS draws sharing, so it supersedes nothing there.

**Layout only.** The drawings use the app's colours and type as they stood in December 2026. DS-1
has not run, so a colour or a typeface named here is today's, and DS-1 may change it. Where things
sit, what they say and what they do are canon.

**What is ruled and what is not.** A heading that carries a label (1A, 4C, 10B) is Beth's pick. "As
drawn" means she saw that one drawing and accepted it ("for 9, it looks good"). Anything under "The
session's calls" or "Not drawn" was never put to her as its own question: build the call as written,
show it on the preview, and treat her word there as the ruling. C1 to C14 were listed to her on the
second look's last tab and she overturned none ("a very solid start"), which is not a ruling on each
(D-181). The rules behind the numbers (how a shared need is added up, where a have is kept, what a
typed need does) are G-0's in `docs/process/build-plan.md`, never restated here.

**The word on screen is "Shared projects"** (VOC-015), never "set" or "group", and they have a name
she types ("Day of the Dead Trio"). In this file "the shared page" is their own page, and "a shared
project" is one project in them.

## The drawings

Two private pages hold every drawing Beth saw, picked or not:

- "Shared projects: second look", questions 6 to 13 and "The rest" (C1 to C14):
  https://claude.ai/artifact/GdxvMzFiF4zpi3nLFaZNJu (slug `7ea2514b-de5b-4c39-b88c-332180566a12`)
- "Shared projects: first look", questions 1 to 5: https://claude.ai/artifact/KU8nTyXcCygvN7rdDwog6a
  (slug `958e5fe9-8093-4790-863d-6531b488f14f`)

Each drawing is one address of the second page's `mock.html`, which draws the first look's screens
too. This file names a drawing by what follows the `#`, for example `s=group&v=page`. More parts of
the address apply to every drawing: `d=` picks the example (`trio`, the Day of the Dead Trio, three
projects on one piece of fabric; `smalls`, Christmas Ornaments, three with a piece each, one of them
finished), and the frame's width is the reader's to set (Beth saw 390, 820 and 1280). The "Start to
finish" strips draw the trio as it grows, with `np` (projects so far), `fresh=1` (nothing stitched or
bought), `nl=0` (no colours yet), `all=1` (every colour ticked for every project) and `me` (whose
page: `a` Sugar Skull, `b` Marigolds, `c` Guitar). How the pages are fetched, edited and looked at is
in `docs/process/work-log/notes.md`, "Design drawings". Questions 12 and 13 and C1 to C14 have no
drawing: their words are in the second page's `index.html`.

**Read the drawing before building its screen.** The words below say what was picked and what each
state reads; the drawing carries the spacing, the sizes and the class names, which were copied from
the app's own components as they stood on 2026-12-31 (`supply-table/`, `features/shopping/`,
`fabric-detail.tsx`, `fabric-form-modal.tsx`, `fabric-requirements-tab.tsx`, `gallery-card.tsx`).

| Not picked, still on the pages                  | Address                                  |
| ----------------------------------------------- | ---------------------------------------- |
| 2A a strip under the project's title            | `s=member&v=strip`                       |
| 3B the shared page in tabs                      | `s=group&v=tabs`, `st=supplies`          |
| 4A a tick for each project on the shared list   | `s=colours&v=list`                       |
| 4B the box a SAL part uses                      | `s=colours&v=tab`, `s=colours&v=box`     |
| "Shared with" under every row (dropped unasked) | `s=supplies&v=row`                       |
| 6A a switch: one piece for all, or a piece each | `s=fab&v=say`, `s=shop&v=project&sf=one` |
| 7A sizes as a row of cards                      | `s=fpage&v=list`                         |
| 8B a tick for each project in Edit Fabric       | `s=fform&v=ticks`                        |
| 10A the taking-out box in words only            | `s=leave&v=words&me=c`                   |
| 11A no mark on any card                         | `s=cards&v=plain`                        |

## 1. Starting

**As drawn (D-180 ②), with 1A and 1B both (D-179 ⑦).** She can say a chart shares while she adds it,
or later from a saved project (D-179 ④: "Both"). The first project starts the shared projects and
names them; the others pick that name. Nothing is set up beforehand.

- **On the Add Chart form** (`s=start&v=form`, `st=start`, `new`, `pick`): one new box, "Shares
  supplies with", a list that starts on "On its own". It offers "On its own", each lot of shared
  projects she already has ("Day of the Dead Trio · Sugar Skull" while it holds one project, "Woodland
  Smalls · 4 projects" from two up), and "New shared projects…".
  - "New shared projects…" opens a second box, "Name for them together". Under it: "You type the
    name. Nothing is shared yet: Create saves Sugar Skull and starts Day of the Dead Trio with it as
    the first project. The others pick this name when you add them, and the colours are added once,
    on the shared page."
  - Picking a name she already has: the drawing's sentence under the box was written before D-180 ③
    and is replaced (call 1): "Marigolds' Supplies tab will list every colour on Day of the Dead
    Trio's list, none ticked yet. Tick the ones it uses."
  - Under "On its own": "Every chart starts on its own. The list offers the shared projects you
    already have, and a way to start new ones."
  - The form says near the box that a kit cannot share: "A kit cannot share: it comes with its own
    supplies." (§13).
- **1A: in a saved project's ⋯ menu** (`s=start&v=menu`): "Share supplies…", between "Add parts" and
  "Delete Project".
- **1B: on its Supplies tab** (`s=start&v=tab`): a quiet card above the Skein Calculator, "Buying
  thread for this and other projects in one go?" with a "Share supplies…" button. On every project
  that does not share yet.
- **The box both open** (`s=start&v=pick`): "Share supplies with other projects". "Each project
  stays its own, with its own chart, status and sessions. Their supply lists become one, bought and
  ticked once. Nothing you have ticked is lost." Then "Name" ("What you call them together."), and
  "Projects to share with": a search box and a tick list of her projects, each with its status. This
  project is ticked and reads "This project". A row that cannot share is greyed with its reason in
  place of the status: "A kit comes with its own supplies, so it can't share", "Already shared, in
  Woodland Smalls". Buttons: "Cancel" and "Share 3 projects", counting the ticks.
- A project that joins with colours of its own keeps them, ticked, and they join the shared list
  (call 2).

## 2. A shared project's page

**2B: a card on the Overview.** `s=member&v=card`

- A card titled "Shared projects" with the share icon and an "Open" link to the shared page. It
  holds the name, one line about what is shared, and a row for each of the **other** projects: its
  cover, name, status and percentage.
- The line reads "One supply list and one piece of fabric" where every project is on the same
  piece, "One supply list, a piece of fabric each" where each has a piece of its own, and "One
  supply list" in any other case (call 3; the drawings predate 6B).
- On the Overview tab only. The Supplies tab says it its own way (§4). The ⋯ menu reads "Stop
  sharing supplies…" where "Share supplies…" was (§11).

## 3. The shared page

**3A: one page, top to bottom.** `s=group&v=page`; with its Fabric card as ruled, `s=fab&v=links`

- **Header:** a "Projects" back link; on the right "Add project" and a ⋯ menu ("Rename", "Stop
  sharing…", §11). Then the eyebrow "Shared projects" with the share icon, the name with a pencil
  beside it, and one line: "3 projects · one supply list" ("1 project" for one). The first look's
  line went on to say "one piece of fabric"; under 6B it does not (`s=fab&v=links`).
- **Projects:** a heading and a card for each project (one column, three across from 1280): cover,
  name, status, a thin progress bar with its percentage, and a chevron to the project. A finished
  project's bar is the finished one's.
- **Fabric:** a card, §7.
- **Supplies:** a heading and one table, the Supplies tab's own with four columns: Colour, Need,
  Have, Status. The Thread, Beads and Specialty search row is at its top. Under each colour, who
  uses it: "All 3", or the names ("Sugar Skull · Guitar"). Need and Have are the shared figures
  (G-R3, G-R4); a worked-out need carries today's mark. Footer: "6 colours", "Total: 7 skeins
  needed", and "A new colour counts for every project".
- **Colours are added here, once** (D-179 ⑤). **12A:** a colour added here is ticked for every
  project already there, whatever series the projects come from (D-183 ①). A project that joins
  afterwards starts with none ticked (D-180 ③). Until she types stitches for it, such a colour
  counts 1 for each project ticked, so a new colour on the Trio reads a need of 3: that is D-148 ⑥,
  "Add up, my number wins (Recommended)", and she can type the shared need (§5).
- **13A: a colour unticked from every project stays.** It reads "Not in any project" where the names
  would be, needs nothing, is off the shopping list, and keeps any skeins recorded for it until she
  removes it herself (call 4 says how it is kept; "Not drawn" has the remove button). Taking a
  project out does not remove it (§11).
- **Before any colour** (`s=group&v=page&d=trio&np=1&fresh=1&nl=0`): the table with its search row
  and "0 colours".

## 4. A shared project's Supplies tab

**4C: a tick beside every shared colour, starting unticked** (D-180). `s=colours&v=rows`; just
joined, `st=joined`

- **A card at the top says "shared" once** (C11): the share icon, "Need and Have are shared with
  Marigolds and Guitar. A number typed here changes for all 3. Stitches are this project's own."
  ("for both" with two), and an "Open Day of the Dead Trio" link. Under a rule, a second line: "A
  tick means Sugar Skull uses the colour. A colour without one stays on the shared list for the
  others." The Need and Have column headings carry the share icon from 768px up.
- **The table** is today's, with a tick box at the start of each row. A ticked colour shows the
  project's own Stitches, the shared Need and Have, and the status ring.
- **"Not in Sugar Skull"** (C12): unticked colours sit at the bottom of the same table under that
  heading, with its count. Each is greyed, with its tick box, and says on the right "Used by
  Marigolds", "Used by Marigolds and Guitar", or "No project uses it".
- **Two buttons** (C13): "Select all" on the "Not in" heading and "Deselect all" on the Thread
  heading.
- **Footer:** "5 of 6 shared colours" and "Total: 6 skeins needed".
- **Just joined** (`st=joined`): every shared colour is under "Not in Sugar Skull", none ticked. The
  card's second line reads "Every colour on the shared list is below, not ticked yet. Tick the ones
  Sugar Skull uses." The Thread heading reads 0 and has no "Deselect all".
- **The search row stays** (12A): a colour added from it goes on the shared list ticked for this
  project only.
- **A tick is the project's own line** (call 4). Unticking keeps what she typed for that colour on
  this project, so ticking it again brings its stitches back.
- **Phone** (C14): a row drops the brand's name to make room for the tick box.
- A project that shares with nothing keeps today's tab, with 1B's card (§1).

## 5. Typed numbers

**Seen at question 4 as "When numbers are typed", and not put as its own question** (calls 8 and 9;
G-R3 ②). `s=supplies&v=top&st=typed`

- **A need she typed, and a higher one worked out since:** the row shows the higher, and a warning
  row under it reads "Your number is 2. The app now works out 3, since Guitar joined. It is counting
  3 until you choose." with "Keep my 2" and "Use 3".
- **A need she typed:** the round arrow beside it goes back to the worked-out one, as on any
  project.
- **A have** is typed in place, as today.
- All three are the shared figure wherever they are typed: on the shared page or on any of the
  projects' tabs (C4).

## 6. The shopping list

**As drawn (D-180 ②), with fabric by 6B.** `s=shop&v=project`, `type`, `list`; before any fabric,
`s=shop&v=project&sf=each`

- **By Project:** shared projects sit under a heading of their own, "Shared projects", with the
  share icon, a count and "Select all", **above the status headings**, since their projects can each
  have a different status. One entry for each lot: one tick selects all its projects; a striped
  cover; the name; "3 projects"; the projects' names; "2 items needed". Open, it lists "Threads (6)"
  with one row per colour and the shared have and need: "2/2", and "3/1" where she has more than
  they need. "Also in Halloween Sampler" under a colour another selected project needs, as today.
  "4 of 5 projects selected" counts each project.
- **Each project's "Kit up first" bag** is inside the opened entry, above the threads: "Projects (3)",
  a row for each with its name, its status and its own bag (Beth's ruling D-189, 2027-01-01; not in
  the drawing). The closed entry has no bag.
- **Fabric, in that entry (6B):** a line for each project with no piece, "Needs fabric · Sugar Skull
  · 64 × 50 stitches". A project that has a piece has no line. The app never says "one piece for
  all" here.
- **By Supply Type:** a colour names the shared projects once ("Black · Day of the Dead Trio,
  Halloween Sampler"), with the totals added ("2/4").
- **Shopping List:** one line per colour for the shared projects together: "DMC 444 Lemon Dark — Day
  of the Dead Trio", "1 skein".
- A colour in no project (13A) is on none of the three.
- Calls 31 and 32 are about this section.

## 7. Fabric on the shared page

**6B: no switch. The app reads "one piece" or "a piece each" from what she links.** `s=fab&v=links`,
`fs=none`, `pick`, `done`; a piece each, `d=smalls`

- **The Fabric card** has a row for each project with no shared piece: its cover and name, then
  "No fabric yet" with "Choose", or its own piece ("White Aida, piece 2 · 14ct Aida · 8" x 8"") with
  "Change".
- **"Choose" opens "Fabric for Sugar Skull":** "A piece from your stash", one to pick from a list
  (name; brand, count, type and size), with "+ Add fabric" under it; then "Also on this piece", a
  tick for each of the other projects with "Select all", and "Leave these unticked to give Sugar
  Skull a piece of its own." Nothing is picked or ticked as it opens. "Cancel", "Save".
- **A piece with more than one project on it** shows above the rows: its name, its line ("Sample
  Brand · 28ct Evenweave · 18" x 27"") and "Change", then a list headed "Stitched size on this
  piece" with "Piece 18" x 27"" on the right. A row per design: its name, "64 x 50 stitches · over
  2", and its size ("4.6" x 3.6""). Under the list: "Stitched size only, with no margin added."
  (C10). **No verdict on fit** (D-148 ④, re-affirmed by D-181 ②).
- Two on one piece and a third on its own is the same card: the shared piece on top, the third's
  row under it.

## 8. The piece's own page

**7B: the piece and each design drawn to one scale, with no verdict.** `s=fpage&v=scale`

- "Linked Projects" (today's "Linked Project") lists every project on the piece as a link, a
  finished one included (D-148 ②). Under them, with the share icon: "Shared projects: Day of the
  Dead Trio", a link to the shared page.
- **"Sizes"** takes the Size Calculator's place: "Each design's stitched size on this piece, with no
  margin added. With more than one project on a piece, the app doesn't say whether they fit: that
  is yours to judge." Then the drawing: the piece as a rectangle labelled "This piece" and its size,
  and beside it each design as a rectangle at the same scale, one under another, each with its name
  and size. The designs are not placed on the fabric. It scrolls sideways when it is too wide.
- A piece with one project keeps today's page, verdict included.

## 9. Editing or deleting a shared piece

**8A: the box names the projects and sends her to the shared page.** `s=fform&v=locked`

- In Edit Fabric, "Linked Projects" is not a list to pick from: it reads "Sugar Skull, Marigolds and
  Guitar" and under it "Shared projects. To change which are on this piece, open Day of the Dead
  Trio.", the name a link. The rest of the box is today's. Saving never drops a project.
- **Deleting** (`s=fform&v=delete`; seen, not put as a question): today's box, naming them all:
  "Delete "Antique White"? This will unlink it from Sugar Skull, Marigolds and Guitar."

## 10. Pattern Dive's Fabric Requirements tab

**As drawn (question 9).** `s=dive`

- A project on a piece with others reads "Shared piece", with the share icon, where an unshared one
  reads "Fabric fits" or "Fabric too small".
- A shared project with no fabric reads "Needs fabric" as today. Opened, it is offered first "The
  piece its shared projects are on": the piece with the share icon, its line ending "· with Sugar
  Skull and Marigolds", and "Assign". Under it: "Guitar would be 4.4" x 3.6" on it, with no margin
  added. The app doesn't check a shared piece for fit." Then "Fabrics That Fit", her spare pieces
  under today's rules.
- The Add Chart form's fabric picker says the same (the second look's note; not drawn).

## 11. Taking a project out, and stopping sharing

**10B: the box shows the thread that goes with the project and what stays.** `s=leave&v=split&me=c`

- **Where:** "Stop sharing supplies…" in the project's ⋯ menu (`s=leave&v=menu&me=c`).
- **The box:** "Take Guitar out of Day of the Dead Trio?" Three sentences: "Guitar gets a supply
  list of its own again: the 4 colours ticked for it, each with its own need." "Sugar Skull and
  Marigolds go on sharing, and their need is worked out again without Guitar." "Guitar stays on the
  fabric it is on." ("Fabric doesn't change." where it has none.)
- **The table:** "Thread you have", "With Guitar", "Stays": a row for each colour ticked for the
  project, with the skeins recorded on its own line and the skeins recorded on the others'. Under
  it: "Thread stays counted where it is recorded now, so the split can come out uneven. You can
  change Guitar's Have afterwards."
- "Cancel" and "Take out". Nothing happens until she presses it.
- **Stopping sharing for all** (`s=leave&v=gmenu`, `s=leave&v=end`; seen, not put as a question):
  "Stop sharing…" in the shared page's ⋯ menu opens "Stop sharing Day of the Dead Trio?": "Sugar
  Skull, Marigolds and Guitar each get a supply list of their own again: the colours ticked for
  each, with its own need." "Thread you have stays counted on the project it is recorded on now.
  Nothing is lost." "A need you typed for them together is dropped." "Each project stays on the
  fabric it is on." "The name Day of the Dead Trio is deleted." "Cancel", "Stop sharing".
- **Skeins on a colour the project is not ticked for stay with the others (D-183 ③:** "Stays with
  the Trio (Recommended)"**).** Taken out, a project leaves with its ticked colours only. Skeins
  recorded on one of its unticked lines move, in the same step, onto a line of one of the projects
  still sharing (made for it, unticked, where none has one, so the colour stays on the shared list),
  and the table's "Stays" column counts them. When sharing stops, such skeins go to a project that
  is ticked for the colour. Where no project is, the box says so in place of "Nothing is lost.",
  naming the colour and how many skeins will no longer be recorded. Deleting a project's chart leaves
  them with the others in the same way (D-188), unless it is the last one sharing.
- No fabric link changes either way (D-148 ②, C7).

## 12. Cards elsewhere

**11B: the gallery card names the shared projects; nothing else marks them.** `s=cards&v=named`

- On a Browse gallery card, one quiet line under the designer: the share icon and the name, cut
  short when it is too long.
- The dashboards, What's Next and the storage pages do not mark a shared project.

## 13. Who can share

- **Any projects she picks** (D-148 ①), from one series, several or none.
- **A series is never treated as sharing** (D-181 ③). Being in a series gives projects no shared
  list and ticks nothing: "'Freebies' is one of my series and they have different designers and
  different colours, etc. It would be silly to assume they all share colours." Projects from one
  series that she chooses to share are shared projects like any other (D-183 ①).
- One lot at a time (C1), a single project is enough to start (C2), and a kit cannot share (C8):
  calls 5 to 7.

## The session's calls

Beth was not asked about each of these by itself. C1 to C14 were listed to her and none was
overturned (D-181); the rest are calls inside the drawings, or made when this file was written or
when the briefs were read against it (22 to 25), and she was told those on 2026-12-31. Build each as written, show it on the preview, and her word there
rules.

1. The sentence under "Shares supplies with" when she picks existing shared projects (§1). The
   drawing's was written before D-180 ③ and said the project "starts with every colour".
2. A project that joins with colours of its own keeps them ticked; only the others' colours start
   unticked for it. The box of §1 promises "Nothing you have ticked is lost."
3. The Overview card's line about fabric is read from the links, in three wordings (§2).
4. **How a tick is kept** (settled for G-1; the session's call, D-183 ②). A tick is the project's
   own supply line. Unticking keeps the line, with its stitches and any skeins recorded on it, and
   marks it not in use; a colour the project has no line for shows under "Not in" the same way, and
   ticking it makes the line. "Not in any project" is a colour whose every line is unticked. What
   that does to the numbers is G-R3's and G-R4's.
5. **C1.** A project is in one lot of shared projects at a time (G-R1).
6. **C2.** Shared projects can hold a single project, and are deleted when their last project is
   taken out or deleted (G-R1).
7. **C8.** A formal kit cannot share, and a shared project's chart cannot be marked a kit. Each
   refusal says why (G-R7).
8. **C3.** A typed need and a higher worked-out one (§5; the rule is G-R3 ②).
9. **C4.** A need or a have typed on a shared project's tab is the shared figure (§5).
10. **C5.** Where a have is kept: G-R4.
11. **C6.** Finished projects still count: G-R5.
12. **C7.** One piece only between shared projects: G-R6.
13. **C9.** Kitting marks read the shared figures: G-R8.
14. **C10.** A design's size on a shared piece is its stitched size, with no margin (§7).
15. **C11, C12, C13, C14.** "Shared" is said once on the Supplies tab; unticked colours stay in
    view; two buttons; the phone row (§4).
16. In "Fabric for Sugar Skull" the others start unticked under "Also on this piece", with "Select
    all". The list offers her spare pieces and any piece another of these shared projects is on
    (G-R6).
17. The ways out are "Stop sharing supplies…" on a project and "Stop sharing…" on the shared page.
18. The fabric page's field is "Linked Projects", and the shared page's own Fabric card lists sizes
    in rows: the to-scale drawing is on the piece's page only.
19. "Shared piece" in Pattern Dive, and the group's piece offered first with no verdict (§10).
20. The words of the delete box (§9) and of "Stop sharing…" (§11). She picked 10B and said nothing
    against these.
21. Which project receives the skeins that D-183 ③ leaves behind (§11): the first of the others, in
    the shared projects' order, that is ticked for the colour, and failing that the first. The order
    is the one they joined in, oldest first (Beth's ruling D-185, 2026-12-31).
22. A formal kit's own project has no "Share supplies…" in its ⋯ menu and no card on its Supplies tab
    (§1): a kit cannot share (G-R7), so there is nothing to offer.
23. Where shared projects are on more than one piece, Pattern Dive and the Add Chart form's picker
    offer each of those pieces first (§10), as "Fabric for…" does (call 16).
24. The shopping list asks for no fabric for a finished project (§6), as today.
25. **Which sentences wait for a later item** (the rule is G-R10's). Two in §1: "and the colours are
    added once, on the shared page" arrives with the shared supply list, and the sentence under a
    picked name arrives with the ticks on a project's Supplies tab. The table below names the item
    for each. Every other sentence goes in as drawn from the start, those that say the lists are one
    included: Beth's ruling D-184 ②, "As drawn, I'll know (Recommended)".
26. A need she typed on a project before it shared is counted in the shared one, so on that project's
    tab its round arrow stays in place of the worked-out mark: "Back to calculated: 1 sk for this
    project" (§5). Found at G-11, and put to her on its preview, as 27 and 28 were; her word on the
    whole preview, 2027-01-01: "it's good to take from preview to live".
27. With a single project in the shared projects, §4's card reads "No other project shares these
    supplies yet. Stitches are this project's own."
28. Until the ticks (G-11b), a row's remove button on a project's tab took the colour off that project
    only, and its skeins stayed with another project that lists it. The tick has since taken the
    button's place.
29. "Deselect all" (C13) is on the Beads and Specialty headings too, and each unticks what is under its
    own heading. "Select all" ticks everything under "Not in", whatever kind it is. Found at G-11b
    and put to her with its preview, as 30 was; her word on both and the whole preview, 2027-01-01:
    "Move it to live, please".
30. With a single project in the shared projects, the card's second line (§4) stops at "stays on the
    shared list", with no "for the others", and with no colour on the list yet it is left off.
31. The shopping list's entry is ticked while any of its projects was ticked before they shared, and its
    tick then takes them all off or on (§6). Found at G-14 and put to her with its preview, as 32 was;
    her word on both and the whole preview, 2027-01-01: "Yes, you're good to go live".
32. "Search projects" on the shopping list finds the entry by its own name or by a project's (§6).
33. A piece keeps its projects when one leaves or sharing ends (§11), so the projects on a piece may no longer
    all share. Edit Fabric then reads, under their names, "They don't all share supplies now. To take one off
    this piece, change the fabric on its Supplies tab.", and the piece's page lists them without "Shared
    projects: …" (§8, §9). Found at G-6 and put to her in a picture with its preview; her word on both,
    2027-01-01: "Yes, you can put it live".
34. "Change" on a piece that several are on opens §7's box under the title "Change Antique White", with that piece
    picked and a tick for every shared project, the ones on it ticked: "Untick one to take it off Antique White."
    Picking another piece moves those ticked, and one unticked comes off Antique White and has no fabric. "Change"
    on a project's own piece opens "Fabric for Guitar" with that piece picked and nobody else ticked. Found at G-6b
    and put to her with its preview, as 35 to 37 were; her word on all four and the whole preview, 2027-01-01: "Yes,
    you're good to go ahead".
35. Until the list of sizes, the Fabric card named who is on a shared piece in one line under it. The list (G-7) has
    since taken its place.
36. In the box, a piece's line ends "· with Marigolds" where it has projects on it, as §10's does. Once such a piece is
    picked, they show ticked and fixed, with "Marigolds is on this piece already, and Sugar Skull joins it." A project
    that ticking would take off another piece says "On White Aida now".
37. A piece may still hold a project that no longer shares (call 33). The Fabric card names it with the others, and
    "Change" says "Castle is on this piece too, but doesn't share supplies now. To take it off, change the fabric on
    its Supplies tab." Another shared project can still join that piece.
38. A design with no width and height has no size (§7, §8): its row in the list reads "No width and height recorded",
    and under the drawing "Not drawn, with no width and height recorded: Castle." A piece not measured yet leaves
    "Piece 18" x 27"" off the list, and the designs are drawn without it, with "This piece isn't measured yet, so it
    isn't drawn." Found at G-7 and put to her with its preview; her word on both and the whole preview, 2027-01-01:
    "Yes, I'm happy with the choices and you can put it live."
39. In Pattern Dive a shared project that has its own fabric is offered the others' piece too, as it is offered spare
    ones. When they are on several pieces, the heading reads "The pieces its shared projects are on" and one line under
    them gives the size on each by name. A project on a piece with others reads "Shared piece" even when they no longer
    all share (call 33). Found at G-8 and put to her with its preview; her word on all three and the
    whole preview, 2027-01-01: "Yes, I'm happy".
40. The fabric picker of the Add Chart form and of a project's Supplies tab (§10's last line). A shared piece has a
    second line in the list, with the share icon: "Shared piece · 18" x 27" · with Sugar Skull and Marigolds". Once it
    is picked, that line and §10's two sentences stand under the box. A design with no width and height reads "Guitar
    has no width and height recorded, so there is no size to show." On the Add Chart form, changing "Shares supplies
    with" unpicks a shared piece the chart can no longer go on, and says so: "Antique White is no longer picked: this
    chart doesn't share with the projects on it now." A project that shares with nothing keeps today's picker, even on
    a piece with others (call 33). Found at G-8b and put to her with its preview; her word, 2027-01-02: "please put
    g-8b on live".

## Not drawn

- **Removing a colour from the shared list.** 13A's words: "You remove it yourself with its own ×".
  The call: each row of the shared page's table has a remove button that can be reached by touch.
  The Supplies table's own shows only under a mouse today (maintenance ledger, 2026-12-31), so G-10b
  does not copy it as it stands. It always asks first, with the app's delete dialog, saying what
  goes: "Remove DMC 740 Tangerine from Day of the Dead Trio? It comes off Marigolds, and the 1 skein
  you have is no longer recorded." On a shared project's own tab the tick takes the remove button's
  place.
- **"Add project" and "Rename"** on the shared page. "Add project" opens §1's box without the name;
  "Rename" and the pencil edit the name in place, as a project's name is edited.
- **Beads and specialty items** follow the thread rows on every screen here (D-148 ⑦). The drawings
  show thread only.
- **The Add Chart form's fabric picker** for a shared project (§10's last line): built as call 40.
- **The refusals' sentences** when a kit or an already-shared project is sent in some other way than
  the greyed rows of §1, and when a shared project's chart is ticked as a formal kit: the sentences
  of §1's rows.

A case found later is asked of Beth before it is built (hard rule 4).

## Which item builds what

The briefs were corrected against this file on 2026-12-31 (`build-plan.md`, DS-8b), which also
briefed what had no item: G-15 and G-16. The order they run in is the plan's (Stage G's opening;
supplies before fabric, D-184).

| Section                                                                                                              | Item       |
| -------------------------------------------------------------------------------------------------------------------- | ---------- |
| Call 4's mark on a supply line                                                                                       | G-1        |
| What call 4 does to the shared need and have (G-R3, G-R4), call 11                                                   | G-9        |
| §1 from a saved project, §2, §3's header and Projects cards, "Add project", "Rename", §13, calls 2, 3, 5 to 7 and 22 | G-2        |
| §1 on the Add Chart form, call 1                                                                                     | G-2b       |
| §11 with D-183 ③, calls 17, 20 and 21                                                                                | G-3        |
| §3's supply list, §5 on the shared page, calls 8 to 10                                                               | G-10       |
| §3's search row, "Before any colour", the footer's "A new colour counts…", adding and removing a colour              | G-10b      |
| §1's sentence about adding colours on the shared page (call 25)                                                      | G-10b      |
| Every other reader of a supply line skips an unticked one (call 4; G-R1)                                             | G-16       |
| §4's card (first line), §5 on a project's tab, C11                                                                   | G-11       |
| §4's ticks, C12 to C14                                                                                               | G-11b      |
| §1's sentence under a picked name (call 25)                                                                          | G-11b      |
| Call 13                                                                                                              | G-12       |
| §6, call 24                                                                                                          | G-13, G-14 |
| §12                                                                                                                  | G-15       |
| §8 "Linked Projects", §9, call 20's delete box, call 33                                                              | G-6        |
| §7's card and "Fabric for…" box, calls 12, 16 and 34 to 37                                                           | G-6b       |
| §2's line about fabric once pieces can be shared (call 3)                                                            | G-6b       |
| §7's sizes list, §8 "Sizes" to scale, calls 14, 18 and 38                                                            | G-7        |
| §10, calls 19, 23 and 39                                                                                             | G-8        |
| §10's last line: the same in the fabric picker, calls 23 and 40                                                      | G-8b       |
