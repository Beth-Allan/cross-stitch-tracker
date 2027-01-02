# Cross-Stitch Tracker — Drift & Decisions

**What this is:** the record of **contradictions** found mid-session and **Beth's rulings** on
them. Opened 2026-08-16 at workflow-overhaul step 2.

**The drift rule (protocol §6).** Discovered mid-session, any of: a doc contradicting the code, a
doc contradicting another doc, a spec gap, a wrong assumption baked into either. Route by kind:

- **Product behavior · domain facts · calculations · schema intent** → **a row in this file**,
  plus surfacing it to Beth in the four-part frame (_what happened · why it needs you · your
  options with a recommendation · what happens after you choose_). She rules — the ruling is
  recorded here the moment it is made — or she parks it for `/cleanup`. **Never silently
  resolved, never decided unilaterally.**
- **Merely descriptive staleness** (a doc describing code that has moved on — a renamed
  component, a changed signature, a dead example) → **not a drift row.** Fix the doc in the same
  PR and note it in the work log. Docs that describe code follow code.
- **Improvement ideas** (nothing contradicts; it could just be better) → `backlog.md`, never
  applied mid-item.

**Also here:** decisions that bind future sessions, whether or not they started as a
contradiction — Beth's rulings from `/cleanup`, gate-config changes (hard rule 6), and test
removals (hard rule 2). The standing rulings **D-01–D-14** that shaped this whole process live
in `WORKFLOW-OVERHAUL-HANDOFF.md` §2 and are not restated here; new ones number on from D-15.

**Row format:** date · what contradicts what · what was surfaced to Beth · her ruling · what it
changed. Open rows sit under Open until ruled; ruled rows move to Ruled with the ruling in her
words where possible. Rows are never deleted.

---

## Open — awaiting Beth's ruling

_(None: the last, S-3c's, was ruled the day it was asked, D-165.)_

## Also open — the question known to be coming

_(This section is empty. The question that used to sit here — fabric matching for a project with
no assigned fabric — was **answered by Beth on 2026-08-17 inside P7** and is recorded as
**FAB-006** in `docs/domain/fabric.md`. The other question that used to sit here — block/warn/allow
on over-logging — was ruled **warn but allow** at the 2026-08-17 `/cleanup`; see Ruled below.)_

## Ruled

### 2027-01-02 · D-193 · On the shopping list, one project's spare skeins do not cover another's need — ruled at `/stage-review G`

**What needed a ruling.** Two views of the shopping list disagree when one entry holds more of a colour than it needs
and another still needs it. Run at the stage review: the Day of the Dead Trio at 3 skeins of DMC 310 against a need of
1 (each project had 1 before they shared) and a Sampler at 0 against 2. By Project and the Shopping List tab say buy 2
for the Sampler. By Supply Type adds every need and every have (3 and 3), marks the colour done and will not take the
Sampler's skeins. The sum is older than Stage G (two projects that share with nothing did the same); sharing makes it
usual, and G-14's Standard says the three views "must agree". The app keeps a have on a project and has no stash count
(plan §4.2), so it cannot know the spare skeins are free.

**Surfaced to Beth** as three choices: each project by itself (recommended), so By Supply Type shows the colour as still
needing 2 for the Sampler like the other views and the kitting marks, and she moves spare skeins by typing them; spare
skeins count everywhere, the first step of the stash count the plan leaves out, planned at `/plan-feature`; or park it
for `/cleanup`.

**Her ruling, 2027-01-02.** "Each project by itself (Recommended)".

**What it changed.** Item G-23, queued. Nothing in D-148 ③ or the canon's §6, whose totals stay as drawn.

### 2027-01-01 · D-192 · The seven tests of the old fabric link go with it — ruled at `/work-item G-5`

**What needed a ruling.** G-5 drops the old column and the triggers that carried its writes across. Seven tests in
`fabric-link-database.test.ts` write to that column, so they cannot run without it: one that G-4 copied every old link,
six that a later write to the old column still arrived.

**Surfaced to Beth** as two choices: remove the seven (recommended; every test of linking, moving and removing fabric in
the app stays), or keep them, and the unused column with them.

**Her ruling, 2027-01-01.** "Yes, remove the 7 (Recommended)".

**What it changed.** The file is gone. Its eighth test, that a project survives its piece being deleted, moved to
`fabric-links.test.ts` with its title.

### 2027-01-01 · D-191 · G-4's count of the links is made on the preview copy, before the merge — ruled at `/review G-4`

**What contradicted what.** G-4's done-when has the `/review` session count the fabric links in both columns on the
live database after the merge. D-37 gives a session the preview copy's key and never production's, so the count as
written could not be made. Found at `/review G-4`.

**Surfaced to Beth** with three ways: count on the preview copy, which holds a copy of her data and where the
migration had already run, then read the live build's log for the same migration (recommended) · hold the merge
while a build session makes the live build print both counts · skip the count.

**Her ruling, 2027-01-01.** "Count on the preview copy (Recommended)".

**What it changed.** The count was made before the merge, read-only, numbers only: 6 links in the old column and 6 in
the new, none in one and not the other, no piece on two projects. The live database's part is the build log's
`[migrate]` lines (`notes.md`, "R-2 at merge"). G-4's done-when and G-5's Evidence say so.

### 2027-01-01 · D-190 · The security checklist names the new place of a fabric's link — ruled at `/work-item G-4`

**What needed a ruling.** G-4 moves the link between a project and its piece of fabric onto the project, and the
checklist's ownership item named the old column. A change to the checklist is put to her first.

**Her ruling, 2027-01-01.** "Yes, correct it (Recommended)": one sentence names `Fabric.linkedProjects`, and adds that a
piece is someone else's if any project on it is theirs. Nothing is loosened.

### 2027-01-01 · D-189 · On the shopping list, each shared project keeps its own "Kit up first" bag, shown once their row is open — ruled at `/work-item G-14`

**What needed a ruling.** Shared projects become one row on the Shopping page, and the bag at the end of a row belongs to
one project. DS-8's drawing of the row shows no bag, and the brief asks for one without saying where.

**Surfaced to Beth** as three places: one each, listed with its status when the row is opened (recommended: the bags then
always match Browse, and she can still mark just one); one bag for all of them, filled only when every one is marked; or
none here.

**Her ruling, 2027-01-01.** "One each, when opened (Recommended)".

**What it changes.** §6 of the canon says so. A marked shared project stays under the "Shared projects" heading, not under
"Kit up first", since its row stands for all of them.

### 2027-01-01 · D-188 · Deleting a shared project's chart leaves the skeins of a colour it does not use with the others — ruled at `/work-item G-11b`

**What needed a ruling.** D-183 ③ keeps a skein recorded on an unticked line with the shared projects when its project is
taken out of them. Nothing covered deleting the project's chart, which deleted the skein with it. No line could be
unticked before G-11b, so no skein has been lost this way.

**Surfaced to Beth** as one case: DMC 740 unticked on Guitar, 1 skein recorded there, Guitar's chart deleted. It stays
with the others, as when Guitar is taken out (recommended: she still owns the thread), or it is deleted with the chart.
She was told that a colour Guitar does use still goes with it, and that the last project sharing takes everything.

**Her ruling, 2027-01-01.** "Stays with the others (Recommended)".

**What it changes.** `deletingOne` (`shared-project-members.ts`) moves those skeins before the chart goes, to the project
call 21 of the canon names, and a colour only its unticked line kept on the shared list stays there. G-R4 says so.

### 2026-12-31 · D-187 · A deletion's warning still counts a colour the project does not use, and the finished projects' count test expects the new count — ruled at `/work-item G-16`

**What needed a ruling.** Two places where G-16's brief did not fit the code. **(a)** It promised that "no existing test's
expectation changes", and named `project-dashboard-actions.ts` as a reader to change. One test there
(`project-dashboard-actions.test.ts`, "counts supplies in the database instead of loading the junction rows") spells out
the count's query word for word, so any filter on it fails. **(b)** G-R1 lets a reader count a line not in use only when
it adds up a have. The Supplies page's delete box says which parts a supply comes off and how many typed stitches go
with it (`queries/supply-catalog.ts`): unticking keeps those stitches (the canon's call 4), and the deletion takes them.

**Surfaced to Beth** in two questions. ① Update that one test to expect "every colour the project uses" (recommended: it
checks the same counts and is no looser), or leave it, and the finished projects' counts go on counting unused colours.
② The warning goes on counting them (recommended: it names everything that would be lost, as the shared list's Remove box
does), or skips them.

**Her rulings, 2026-12-31.** ① "Yes, update it (Recommended)". ② "Yes, still count them (Recommended)".

**What it changes.** The test's expected query gains the filter; its title and its counts stand. A warning of what a
removal takes away counts every line, the box that removes a part included: `docs/ARCHITECTURE.md`, "Supply lines a
project does not use", is the rule's home and lists the exceptions, and G-R1 points there.

### 2026-12-31 · D-186 · The shared supply list goes live before the shopping list knows about sharing — ruled at `/work-item G-10`

**What needed a ruling.** G-10 (PR #396) lets Beth type one have for all her shared projects. The shopping list and the
kitting marks read each project's own need until G-12 to G-14. Three projects with 500 stitches of one colour need 1 skein
between them, but the list asks for 1 each: with 1 bought, the other two stay on the list and cannot be ticked off, and
their kitted percentages stay short.

**Surfaced to Beth** with G-10's preview: put it live now, with the shopping list catching up later, or hold it until the
shopping list is done. She was told both effects above.

**Her ruling, 2026-12-31.** "Yes, go live".

**What it changes.** Nothing in the plan. A shared colour that stays on the shopping list before G-14 is this, and not a
new fault. (This row rode on G-10b's PR.)

### 2026-12-31 · D-185 · Shared projects sit in the order they joined, and the security checklist names the safe way to join — ruled at `/review G-1`

**What needed a ruling.** Two things the review of G-1 (PR #391) found in the builder's docs. **(a)** The builder added
`ProjectGroup` to security checklist §2's list of models that carry an owner. Changing that file is a gate-config change
(its own opening; D-74 and D-110 each took a line to Beth), and no word of hers was on the record. The review also ran
the builder's claim about Prisma's `connect` on the test database and saw it hold: joining a project to another user's
group with `connect` is not refused, and the project's `userId` becomes the group's owner's; a write of `groupId` is
refused by the key, and `disconnect` is refused. That was written in the schema and in G-R9, and not in the list every
review reads. **(b)** G-R9 as the builder left it said the projects' order in a group is "oldest first (call 21)". The
canon's call 21 names "the shared projects' order" and nowhere says what it is: a spec gap, filled and credited to the
canon.

**Surfaced to Beth** in two questions. ① Update the checklist: the table's name and one sentence on the safe way to
join (recommended: nothing is loosened, later reviews check one more thing); the table's name only; or leave the
checklist as it was. She was told only she has a login, so nothing is at risk today. ② The order: the order they joined
(recommended: it matches the canon's "the first project starts the shared projects", and the table records when each
joined); alphabetical by name; or decide later, asked again when the shared page is built.

**Her rulings, 2026-12-31.** ① "Update it, both (Recommended)". ② "Order they joined (Recommended)".

**What it changes.** Security checklist §2's ownership item names `ProjectGroup` and says a project joins by a write of
`groupId`, never `connect`. G-R9 credits the order to this ruling, and the canon's call 21 says what the order is. No
code, no schema: `Project.groupJoinedAt` (G-1) already holds it.

### 2026-12-31 · D-184 · Shared projects: the supply half is built before the fabric half, and the words go in as drawn — ruled at `/design-session` DS-8b

**What needed a ruling.** DS-8b read the Stage G briefs against the canon. The canon's Add Chart form tells her "the
colours are added once, on the shared page", and that page's supply list is G-10's, which the plan ran after the whole
fabric side (G-4 to G-8): about eleven sessions in which the form would point at a list that is not there, or leave the
sentence off (G-R10). The plan put fabric first only because the supply side had to wait for S-11, and Stage S was sealed
on 2026-12-30.

**Surfaced to Beth** as one question: which half first once shared projects can be made and named. Supplies first
(recommended: her picked flow is add the first chart, name them, then add the colours once on the shared page, and the
list then arrives about four sessions after G-2), or fabric first as planned (the Trio on one piece sooner, each project
with its own thread list for about eleven sessions). She was told that either way the sentence is left off until the
list lands, that colours added meanwhile go on each project as today, and that nothing is lost: they show ticked for the
project she added them to.

**Her ruling (①), 2026-12-31.** "Supplies first (Recommended)".

**Surfaced to Beth (②), after the layer-1 review,** which found that more than that one sentence runs ahead: from G-2
the sharing box says "Their supply lists become one, bought and ticked once", the shared page says "3 projects · one
supply list", and G-3's boxes speak of a shared need, about four sessions before G-10 makes any of it so. Two options:
the words go in as drawn and each preview's note reminds her (recommended: nothing to add back later), or they are left
off until the shared list lands.

**Her ruling (②), 2026-12-31.** "As drawn, I'll know (Recommended)".

**What it changes.** Stage G's order: G-1 → G-2 → G-3, then G-9 → G-10 → G-16 → G-11 → G-12 → G-13 → G-14, then G-15,
then G-4 → G-8. Nothing in D-148, D-136 or D-179 to D-183, and no rule in G-0 but two sentences that say who does what:
G-R1 names G-16 as the item that finds the other readers of a supply line, and G-R10 has a sentence that sends her to a
control wait for the item that builds it, while words that only say what sharing is go in as drawn (②). **The briefs, all re-read (DS-8b's done-when):** G-2, G-3, G-6 to G-14 are
corrected against the canon, each with the rulings it now rests on quoted; G-4 gains one clause (its lists of readers
are as of 2026-12-27, since items now land before it); G-5 is read and unchanged. **Two items are new:** G-15, the
gallery card's line (11B), which no item built, and G-16, split out of G-11 so that the one review-gated reader
(`queries/stats/`) does not gate the Supplies tab: before G-11 lets her untick, every other reader of a supply line,
today's kitting and shopping-list reads included, skips a line not in use. **Four calls of the session's, added to the
canon as 22 to 25 and told to her at the close:** a formal kit's own project is offered no way in; where shared projects
are on more than one piece each is offered first in Pattern Dive and the Add Chart picker; the shopping list asks for no
fabric for a finished project, as today; and the sentences left off until their items land.

### 2026-12-31 · D-183 · Shared projects from one series are shared projects like any other and a stray skein stays with them (ruled); a tick is kept on the project's own line (the session's call) — `/design-session` DS-8, fourth sitting

**What needed a ruling.** The two things D-181 left for the canon sitting. ① Projects Beth chooses to share that all
come from one series: D-181 ③ is about a series as a series, and her reason there ("different designers and different
colours") could argue for a colour added on such projects' shared page starting unticked. ② Where the skeins of a colour
no project is ticked for are held (13A keeps them recorded), since G-R4 keeps a have on the projects' own lines and G-1
stored none for a group.

**Surfaced to Beth (①)** with her Freebies words quoted back and two options: ticked for all, the same as any shared
projects (recommended: she chose to share them, so the series plays no part and there is one rule; adding from one
project's own Supplies tab still ticks that project only); or unticked when every shared project is from one series.

**Her ruling, 2026-12-31.** "Ticked for all (Recommended)".

**The session's call (②), not put to her: it changes nothing she sees and keeps G-R4.** A tick is the project's own
supply line. Unticking keeps the line, with its stitches and any skeins recorded on it, and marks it not in use; a
shared need counts ticked lines only and a shared have counts every line. "Not in any project" is a colour whose every
line is unticked. The other way seen, a row of the group's own holding the skeins, would have overturned G-R4 and the
plan review's fix for a have lost or counted twice (D-148), and moved skeins between two places at every tick. What she
gets from it: unticking and ticking again brings back the stitches she typed. She was told at the close.

**Surfaced to Beth (③), after the layer-1 review.** Both passes found that the canon's first draft settled, as a
call, what happens to skeins recorded on a line a project is not ticked for when that project is taken out, and that
the call contradicted G-R4 ("move nothing and lose nothing") and the boxes' words. Put to her as one case: DMC 740
unticked on Guitar, a skein recorded against Guitar, Guitar taken out. Three options: the skein stays with the Trio,
shown under "Stays", and if sharing ever stops it goes to a project that uses the colour or, where none does, the box
tells her first that it will no longer be recorded (recommended); it goes with Guitar, whose own list then shows a
colour it does not use; or decide later, on G-3's preview.

**Her ruling, 2026-12-31.** "Stays with the Trio (Recommended)".

**Her approval of the canon** is D-179, D-180, D-181 and ① and ③ above: every question of both looks is hers, and the canon
marks everything else as a call.

**The same day, by `/stitch-fact`'s steps, each said back to her first and answered "Yes, record it":** the word
"Shared projects" (**VOC-015**) and "It varies" (**VOC-016**, D-179 ②). Neither contradicts a recorded fact or a
constant in the app.

**What it changes.** The canon has landed: `docs/design/screens/shared-projects.md`, with 12A stated for every lot of
shared projects (§3, §13) and the tick as its call 4. G-0: G-R1 names the tick, G-R3's opening counts ticked lines, G-R3 ④
keeps a typed need while any line lists the supply, ticked or not, G-R4 says a have is added over every line and carries ③ as its one exception, and G-R8 counts ticked lines. G-1
gains one column on each of the three supply-line tables. **Split off, by the size check:** the re-read of G-2 to G-14
against the canon, and briefing what no item builds (11B's gallery line), are DS-8's fifth sitting, briefed as DS-8b
and queued first; G-1 needs none of it. Until DS-8b lands, the canon wins where a Stage G brief disagrees
(G-R10).

### 2026-12-31 · D-182 · The design archive is the artifact pages: Claude Design has closed, so D-08 cannot be carried out as written — ruled at `/design-session` DS-8, third sitting

**What contradicts what.** Standing ruling D-08 (`WORKFLOW-OVERHAUL-HANDOFF.md` §2) has every drawing shown filed in a
"Cross Stitch Tracker" Claude Design project, and protocol §8, the `/design-session` skill, DS-8's brief (trap ②) and
`notes.md` ("Design drawings") all repeat it, through the `DesignSync` tool. The tool was verified in a session in
August 2026 and has been in none of DS-7's four sittings or DS-8's three. Beth asked how to get it back. Claude Code's
own release notes, read on this machine (version 2.1.358), say why it cannot come back: "Added a notice to
`/design-sync` and `/design-login` that standalone Claude Design (claude.ai/design) closes by December 14, 2026", and
later "Changed `/design-sync` to publish only to Design System artifacts, now that standalone Claude Design has closed".
No tool named `DesignSync` is in the current tools reference (looked up through the Claude Code guide, 2026-12-31).

**What was surfaced to Beth.** That the place the tool filed to has closed; that nothing is lost, since every drawing
from DS-7 and DS-8 is on the private artifact pages whose addresses are in `notes.md` and `parts.md`; and three options:
the artifact pages are the archive (recommended); the pages plus a copy of each page's files in the repository; or park
it for `/cleanup`.

**Her ruling, 2026-12-31.** "The artifact pages are the archive (Recommended)".

**What it changes.** D-08 is superseded: a drawing shown at a `/design-session` is archived by being on its private
artifact page, with the page's address and each drawing's address in the screen's canon (as `parts.md`, "The drawings",
does) and in `notes.md` until the canon lands. Nothing is owed to a Claude Design project, and no session reports the
tool missing. Corrected in this PR: `notes.md`, "Design drawings"; CLAUDE.md's "Process authority", which names D-08
beside D-03 as superseded; protocol §8; and DS-8's trap ②. Left for the PR of DS-8's fourth sitting, because a file under
`.claude/` runs the whole gate: the `/design-session` skill, which still names the Claude Design project and
`DesignSync`. `WORKFLOW-OVERHAUL-HANDOFF.md` is history outside §2 and stays as written: its §3.6 and §3.7 step 8 (the
design track still to run, which CLAUDE.md's top note points at) say to create and use the project, and D-182 overrides
them. D-08's own row only creates the project; the duty to archive there came from §3.6 and protocol §8. Not looked into: whether the "Cross Stitch Tracker" Claude Design project was ever created (the
August notes say one was to be, at overhaul step 8, which has not run).

### 2026-12-31 · D-181 · Shared projects: fabric is read from what she links, a piece's sizes are drawn to scale with no verdict, and her second-look picks — ruled at `/design-session` DS-8, third sitting

**What needed a ruling.** DS-8's second look ("Shared projects: second look", `docs/process/work-log/notes.md`, "Design
drawings"): eight questions numbered on from the first look's five, six with drawings (fabric, the piece's own page, its
form, Pattern Dive's tab, taking a project out and stopping sharing, cards elsewhere) and two in words (a colour added
later, a colour no project uses), and fourteen of the sessions' calls listed as C1 to C14. With them the three things
the third sitting's note listed to settle before G-1 (what holds a colour no project is ticked for, who a colour added
later is ticked for, and whether fabric's "one piece or one each" is stated or read).

**Her words, 2026-12-31, in order.**

1. On the page, with 6B, 8A, 10B, 11B, 12A and 13A recommended and no recommendation for 7: "Ok, 6B, 7B (I like the
   visuals - and I'm not sure where I ruled leaving out if something wouldn't fit. I think doing the 'fit' calculations
   and warning me if it looks like things won't work would be super helpful), 8A, for 9, it looks good, 10B, 11B, 12A
   (but only for sets, not for series), 13A. The rest looks like a very solid start."
2. Her aside in ① contradicts D-148 ④, so it was put to her with her words of 2026-12-27 quoted back, and the reason a
   full check waits (it needs her margins and how she lays designs out: FAB-005 is unverified and Q-005 open). Three
   options: a warning only when the bare stitched sizes cannot fit however arranged, never saying "Fits" (recommended); a
   full check now, after a `/stitch-fact` sitting; or as ruled. "Keep it as ruled".
3. "Only for sets, not for series" in ① was first read by the session as "a series is untouched" and said back to her
   without a question; the layer-1 review found a second reading (ticked for all when the shared projects are a set from
   one pattern, unticked when they are a series' charts that only share floss). Asked which, with both written out and
   a third option for her own words: "I don't want series (the individual projects with a shared 'series' but no shared
   supplies) to default to all ticked, because some are very different (for example, 'Freebies' is one of my series and
   they have different designers and different colours, etc. It would be silly to assume they all share colours."

**What is ruled.**

- **6B.** She does not state "one piece for all" or "a piece each": the app reads it from what is linked. The shared
  page's Fabric card has a row for each project; Choose on one opens her stash and asks which of the others go on the
  piece too. Until a project has a piece, the shopping list names each one that needs fabric (`s=fab&v=links`;
  `s=shop&v=project&sf=each`).
- **7B.** On a piece's own page with several projects, the piece and each design are drawn to one scale, side by side
  (`s=fpage&v=scale`). **D-148 ④ stands (②):** sizes and no verdict, no warning, until the later feature is planned.
- **8A.** The Edit Fabric box names the projects on a shared piece and sends her to the shared page to change them
  (`s=fform&v=locked`).
- **9.** Pattern Dive's Fabric Requirements tab as drawn (`s=dive`).
- **10B.** The box that takes a project out shows the thread that goes with it and what stays (`s=leave&v=split`).
- **11B.** A gallery card names its shared projects in one line under the designer; the dashboards, What's Next and the
  storage pages do not mark them (`s=cards&v=named`).
- **12A.** A colour added later on the shared page is ticked for every project already there; one added from the search
  row of a project's Supplies tab goes on the shared list ticked for that project only. A project that joins afterwards
  still starts with nothing ticked (D-180 ③). That settles D-179 ⑤ against D-180 ③, and what that search row does.
- **13A.** A colour unticked from every project stays on the shared list, reading "Not in any project", needing nothing
  and off the shopping list, with any skeins she has still recorded, until she removes it herself.
- **A series is never treated as sharing (③).** Being in a series gives projects no shared colour list and ticks
  nothing: only projects she picks share (D-148 ①: "a series stays what it is"). 12A is about shared projects only.

**What is not.** **C1 to C14:** "a very solid start" overturns none of them and is not a ruling on each; the canon lists
them as seen and not overturned. **Projects she chooses to share that all come from one series** (several Freebies sharing floss, say): **open.**
③ is about a series as a series. The session read such a group as shared projects like any other under 12A and said so
to her without a question; the layer-1 review's second pass points out that her reason ("different designers and
different colours") argues for a colour added there starting unticked. The fourth sitting puts that one case to her
before the canon states 12A. The words in the boxes (taking out, stopping sharing, deleting a shared piece): she picked 10B and
said nothing against the others. The calls inside the drawings, none put as its own question: the others start unticked
under "Also on this piece", with Select all; the way out is "Stop sharing supplies…" in a project's ⋯ menu and "Stop
sharing…" in the shared page's; the fabric page's field is "Linked Projects"; a project on a shared piece reads "Shared
piece" in Pattern Dive, and is offered its group's piece first with no verdict; the shared page's own Fabric card lists
the sizes in rows (the to-scale drawing was shown on the piece's page only). **One thing 13A opens, for the canon
sitting to settle before G-1:** where the skeins of a colour no project is ticked for are held, since G-R4 keeps a have
on the projects' own lines and G-1 stores none for a group.

**What it changes.** Nothing in D-148 (④ is re-affirmed), D-136, D-179 or D-180. Her wish for a fit warning joins the
backlog's "The best fabric for a project, one piece or shared", in her words. With 6B, fabric asks for no column in G-1
or G-4. **13A changes two things written before it:** G-R3 ④ in G-0 ("What she typed for a supply goes when the last
line listing it goes") and G-11's Standard ("removing one takes it off only when no other project lists it") both have a
colour leave the shared list with its last project, and under 13A it stays until she removes it; G-9, G-10 and G-13 read
such a colour as needing nothing. This row is the drift row DS-8's done-when asks for, and the fourth sitting corrects
G-0 and the briefs. Among what else moves when the canon lands, which that sitting finds by re-reading all fourteen
briefs and not from this list: G-6 builds the Fabric card's rows and the box with "Also on this piece"; G-7 draws to
scale; G-8 gains the "Shared piece" mark and the offer; G-13 and G-14 name each project that needs fabric; the items
that add a colour and tick one (G-2, G-11) take 12A and 13A; and G-3, which takes a project out, builds 10B's table.
The rest of DS-8 is its fourth sitting, the canon (`notes.md`, "DS-8, the fourth sitting").

### 2026-12-31 · D-180 · Shared projects: a project's colours are ticked in its own Supplies tab (4C), and the shopping list and the Add Chart steps stand as drawn — ruled at `/design-session` DS-8, second sitting

**What needed a ruling.** The three things D-179 left open from the first look: question 4 (where she says which project
uses which colour), question 5 (the shopping list's three views) and the Add Chart form's three steps. The session drew
a third way for question 4 before asking, **4C** (`s=colours&v=rows`): a shared project's Supplies tab lists every colour
on the shared list with a tick box beside it; unticked colours sit at the bottom of the same table under "Not in
<project>", greyed, each saying who does use it. It was first drawn with every colour ticked when a project joins
(D-179's call), and redrawn after ③ below.

**Her words, 2026-12-31, in order.**

1. Shown 4C beside 4A and 4B, with 4C recommended: "So for question 4 - my brain sees it like having each project on a
   page, but having the colours used in the project pre-selected (?) or at least listed to be checked off. Which one of
   these ideas does that? I'm having trouble visualizing the flow of adding the things (which I get is silly because
   there is literally a whole artifact here with the flow haha). I think 4C is the best for how my brain wants to do
   things." She was told 4C is the one that does that, and given the flow in five plain steps.
2. "For question 5 - I like it as drawn. And question 1 makes sense as drawn too."
3. Her "pre-selected (?) or at least listed to be checked off" in ① could be read either way, so she was asked whether a
   joining project's colours start ticked or unticked, with ticked recommended (a forgotten untick asks for a little
   more thread, a forgotten tick for too little): "Start unticked, but with a select/deselect all for easy
   unticking/ticking".

**What is ruled.** Question 4 is **4C**, and a project that joins starts with every shared colour listed and **none ticked**, with a way to select or deselect all (③). That overturns the session's call in D-179 that a joining project starts
with every colour. The shopping list's three views stand as drawn (`s=shop`, `project`, `type`,
`list`). The Add Chart form's three steps stand as drawn (`s=start&v=form`, `st=start`, `new`, `pick`). With D-179 that
is every question of the first look.

**What is not.** The second look (fabric, leaving and ending, cards elsewhere, the session's calls): not yet drawn. The
calls inside 4C's drawing, none put to her as its own question: an unticked colour stays in the project's table under
"Not in <project>"; selecting all is two buttons, Select all on that heading and Deselect all on the Thread heading, where her "a select/deselect all" could as well be one; at phone width a row drops
the brand's name to make room for the tick box; and the search row is still at the top of a shared project's Supplies
tab, with nothing yet said about what a colour added there does. **One thing ③ opens, not asked:** D-179 ⑤ has a colour
added on the shared list count "for every project unless she takes it off one", and the strip's step 4 draws that. Now
that a joining project starts unticked, whether a colour added to the list is ticked for the projects already there, or
starts unticked for them too, is hers to say. Still to settle before G-1: what holds a colour on the shared list that
no project is ticked for, which ③ makes the usual state of a new colour or a new project and not an edge.

**What it changes.** Nothing in D-148 or D-136, and nothing ruled in D-179: one of D-179's unruled calls, "a project that joins later starts with every colour on the shared list", no longer holds (③). When the canon lands, G-11 gains the tick boxes, the "Not in" rows and the two "all" buttons, a project joining ticks nothing,
and 4B's box and 4A's names under each colour are not built. The page gained a "Start to finish" strip, eight drawings
in the order she would do the task, after she said the flow was hard to picture from a page arranged by question. The
rest of DS-8 is its third sitting (`notes.md`, "DS-8, the third sitting").

### 2026-12-31 · D-179 · Shared projects: the colours are added once, as a SAL's are, and her first-look picks — ruled at `/design-session` DS-8

**What needed a ruling.** DS-8's first look ("Shared projects: first look", `docs/process/work-log/notes.md`, "Design
drawings") drew Stage G as planned: each project is saved with its own colours, and sharing joins the lists up
afterwards. The session's own call on that page was that a colour is added on a project's Supplies tab and never on
the shared list.

**Her words, 2026-12-31, in order.**

1. On question 1: "So for step 1 -- are you saying I add all three projects and their threads first and then combine
   them to share? That seems backwards?"
2. Asked how a pattern for such projects gives its colours (one list for all, a list per design, or it varies): "It
   varies".
3. Asked where a colour for shared projects is added: "I'm torn - I initially wanted to say once, on the shared page,
   but then I wondered if series/shared/SALs are all too close and we needed to rethink completely? Because don't SALs
   also "share" materials?"
4. Asked when she says that projects share (while adding the chart, afterwards, or both): "Both (Recommended)".
5. Put to her: keep series, parts and shared projects as three things (D-136 ③ stands), and make a shared list work the
   way a SAL's colours do: a colour is added once on the shared list and counts for every project unless she takes it
   off one. Offered beside it: stop and rethink all three in a planning session. "Yes, I think that works for me - add
   a core set of threads for everything, then customize per project after? So the set needs to be created first, then
   divided into the individual projects?" She was told the shared projects start with their first chart, on the Add
   Chart form, and that the colours can go in as soon as that chart is saved.
6. On the redrawn page: "So how do I add the first chart that is part of a set? You have the Add New Chart page there,
   but the Day of the Dead trio looks... already set up?" The form was redrawn as three steps (`s=start&v=form`, `st=start`,
   `new`, `pick`). **She has not said whether the three steps read right.**
7. Her picks: "Ok, so I'd pick 1A and B - have the option for both?. 2B (I'm a fan of cards like this), 3A, I'm leaning
   toward 4B, but I'm not sure either are perfect?"

**What is ruled.** Colours for shared projects are added once, on the shared list (⑤). She can say a chart shares while
adding it and from a saved project (④). From a saved project the way in is in both places, the ⋯ menu and the Supplies
tab (1A and 1B). A shared project's page says so with a card on the Overview (2B). The shared projects' own page is one
page, top to bottom (3A).

**What is not.** Question 4, where she says which project uses which colour: she leans to 4B, the box a SAL part uses,
and finds neither right, and was not yet asked why. Question 5, the shopping list: no word. The three steps on the Add
Chart form (⑥). The session's calls on the page, none of them hers yet: a project that joins later starts with every
colour on the shared list; there are no shared projects without a first project (G-R1); "shared" is said once at the top
of a shared project's Supplies tab; a need or a have typed on that tab changes it for all the projects.

**What it changes.** Nothing in D-148 or D-136. G-0's rules stand as written until the canon lands, when DS-8 corrects
the briefs against it (its done-when): G-2 gains the Add Chart box and adding a colour on the shared page, and G-10 and
G-11 lose the assumption that every colour arrives through one project's tab. One thing the next sitting must settle
before G-1, because it can ask for a column: what holds a colour that is on the shared list and that no project is
ticked for. "It varies" (②) is a domain fact, recorded by `/stitch-fact`'s steps when the canon lands, beside the word "Shared
projects". **Neither is VOC-013:** D-148 and DS-8's brief name that number for the word, and a fact of 2026-12-28 took
it the next day (VOC-014 is taken too). The two facts take the next two free numbers, and the brief's done-when is
corrected with the other briefs.
The rest of DS-8 is queued as its second sitting (`notes.md`, "DS-8, the second sitting").

### 2026-12-30 · D-178 · Giving a session to a part warns before it takes stitches from another — ruled at `/work-item F-38b`

**What needed a ruling.** Giving a session to a part gives the whole session (canon, call 12), so one already shared,
"March 150 · No part 80", given to April takes March's 150 with no warning. F-38b's list of sessions with no part holds
such sessions, which makes it easier to do by accident.

**Surfaced to Beth** with F-38b's preview, in those numbers, with the recommendation to merge F-38b as it was and "queue
that warning as the next job": one that "would ask before taking stitches away from another part".

**Her ruling, 2026-12-30:** "Yes, please do both things".

**What it changes.** The whole session still goes; it asks first. F-38c builds it, at the top of the queue.

### 2026-12-30 · D-177 · How the app encourages giving stitches to a part — ruled at `/work-item F-38`

**What needed a ruling.** D-176 ③ asked for "ways to STRONGLY encourage all the stitches to be properly logged", and left
open which ways, and which stitches they should count.

**Surfaced to Beth**, drawn on a private page (its address is in `docs/design/screens/parts.md`, "The drawings"): the
logging box asking once, as a question with a button per part (1A) or as a plain "Log them anyway?" (1B); and a line on
the Overview's Parts card that opens the sessions with no part (2).

**Her rulings, 2026-12-30**, each the option she picked:

- ① **Which ways.** "Both (Recommended)".
- ② **How the box asks.** "1A: which part? (Recommended)": "One tap moves the number to that part, then you log as usual."
- ③ **What the line counts.** "Every session (Recommended)": sessions from before the parts were added too, so the line
  "stays until you give them all to parts". Starting stitches are left out, as put to her: the app has no way to give
  them to a part.

**What it changes.** Picking a part is still never required (S-R3): "Log With No Part" stays. F-38 builds the box's
question, F-38b the card's line. Tests that logged stitches to no part now answer the question first; none was removed.
"Leaving them so is fine" (canon §11) still holds of older sessions, but the line now mentions them.

### 2026-12-30 · D-176 · How "Caught up" looks, where it shows, and which stitches count — ruled at `/work-item F-37`

**What needed a ruling.** D-175 left three things open: how it looks, where it shows, and whether stitches given to no
part count towards the percentage of the parts that are out.

**Surfaced to Beth**, drawn on a private page (its address is in `docs/design/screens/parts.md`, "The drawings"): one
line on the Parts card; that line alone, with the project cards, or with the top of the project's page as well; and
500 stitches given to no part counted (88%) or not (75%).

**Her rulings, 2026-12-30:**

- ① **The look.** On the first drawing: "Can the actual progress bar show that there's nothing to stitch? So right now,
  it says 25% far more obviously than anything else. Can we turn that progress bar grey or hatched or something with a
  more obvious "Caught up" statement? I like 1A, but I'd just like something else (another progress bar?) to indicate
  it's 25% complete overall, but it's 100% caught up/fully stitched for the parts that have been released?" Drawn again
  as one bar with stripes or as two bars, she picked **"B: two bars (Recommended)"**.
- ② **Where.** "All three places": the project's own page (Overview and top) and its cards in the gallery and on both
  dashboards.
- ③ **Stitches given to no part.** "Count them, but we should find ways to STRONGLY encourage all the stitches to be
  properly logged." Starting stitches follow the same answer, as put to her.

**As put to her (①):** "A big green bar for the parts that are out, completely full under "Caught up", and a thin grey
bar below it for "25% of the whole design". When part 4 arrives, the big bar drops to 75%."

**What it changes.** F-37 builds the project's page, F-37b the cards. The second half of ③ is its own item, F-38:
picking a part stays never required (S-R3) unless she says otherwise there.

### 2026-12-30 · D-175 · A SAL with nothing left to stitch until the next release says "Caught up" — ruled at `/walkthrough S`

**What needed a ruling.** With 3 of 12 parts in, a project's percentage is of the whole design (S-R2, D-139 ⑨), so
one with all three stitched reads about 25%. Beth, 2026-12-30: "I wonder, though, if it wouldn't be better to use
the current parts stitch count - so if I'm caught up on a SAL, it says I'm 100% complete until I add a new part?
Because I am 100% complete until the next release?" The plan's review had called a SAL reading complete at 3 of 12 a
blocker; being caught up was never put to her.

**Surfaced to Beth**, on twelve parts of 1,000 with three in and finished: A, 25% as today; B, only the parts that are
out count, so 100%, then 75% when the next arrives, and the project's size and estimates are the smaller number's;
C, both (recommended).

**Her ruling, 2026-12-30:** "Yes, C would be my preference".

**As put to her:** it says "Caught up · 3 of 3 parts out", with "25% of the whole design" beside it. When a new part
arrives, "Caught up" changes to how far along she is with what is out, such as "75% of the parts out so far". "Caught
up" needs only the parts to be marked finished; the percentage of what is out needs real stitch counts. She is shown
how it looks before it goes live.

**What it changes.** S-R2's total stays as it is: this is a second figure beside it, never a new total. Built as its
own item, not yet drawn.

### 2026-12-30 · D-174 · Edit shows a part's whole picture, not the small copy — ruled at `/work-item S-19`

**What needed a ruling.** S-19's brief asked for two things that cannot both be: Edit's preview drawn from the
stored small copy, and "the look is unchanged". The small copy is a 400 × 400 square with the edges cut off
(`image-storage.ts`, `fit: "cover"`), and Edit shows the picture whole, never cut to fit (canon `parts.md`,
S-9's calls, which she saw on its preview). A wide or tall photo would have lost its edges there. The Overview's
squares already cut theirs to fit, so nothing changes in them.

**Her ruling, 2026-12-30:** offered that, the cut square in Edit, or a second small copy that is not cut (gated
storage code, and the pictures already stored converted), she picked **"Keep it whole (Recommended)"**.

**As put to her:** "Edit looks exactly as it does now. Only the Overview's squares switch to the small copy, so
the Overview loads faster."

**What it changes.** S-19's done-when loses "and Edit's preview"; a test holds Edit to the whole picture.

### 2026-12-30 · D-173 · A finished part with only a width × height tops up nothing — ruled at `/stage-review S`

**What needed a ruling.** Two rulings met. D-163 keeps a part's width × height out of the project's **total**,
because a SAL's frame can be the size of the whole design (VOC-013). The **top-up** a finished part gets (S-R4,
SES-011) still sized the part as "its count, or its width × height" (SES-012), so finishing the frame put the
rectangle back. On the example S-3's brief worked for D-163, a 200 × 300 project with nine parts expected, the frame sized only 200 ×
300 and eight parts of 5,000: 9,000 logged to the frame, then marked finished, added 51,000 untracked stitches.
The project read 60,000 of 60,000 with eight parts unstitched, both dashboards' "Total Stitches" and the Stats
page's untracked line rose by 51,000, and the next session tripped the past-100% warning. Three of the stage
review's readers found it apart, two by running it. The code did what S-R4 and SES-012 say
(`part-top-ups.ts`, and `part-top-ups.test.ts`, "sizes a part by width × height when it has no count"), so it
was a contradiction between rulings and not a slip.

**Her ruling, 2026-12-30:** offered that, leaving it as it is, or topping up but never past the total, she
picked **"Top up nothing (Recommended)"**.

**As put to her:** "A finished part with only a width × height still reads 100% and shows as finished, but adds
no untracked stitches to the project: only what you logged counts. The moment you give it a real stitch count,
the top-up applies as usual. Same rule as your D-163, so the total and the progress can never disagree. The
cost: a small part you sized by width × height alone counts a little low until you type its count."

**The reviewer's reading, not her words:** such a part is also never "logged past its size" in S-R4's third
step, since its real count is not known: there it is treated as a part with no size. Its own row is unchanged:
its width × height is still its size and its percentage until it is finished (SES-012; D-163).

**What it changes.** Item S-16 builds it and carries S-R4's wording; the fact goes through `/stitch-fact`
beside SES-011. The test named above pins the old rule, so changing it rests on this ruling (hard rule 2), and
S-16's commit carries the trailer.

### 2026-12-30 · D-172 · Where a card says how many parts are finished: projects on hold, two places not drawn, and a started project on What's Next — ruled at `/work-item S-14`

**What needed a ruling.** Canon §12 and its call 13 gave "2 of 12 parts finished" to projects being stitched and no other
status, though Currently Stitching lists projects on hold too. The Dashboard's "Rediscover This One" card and the Project
Dashboard's progress rows also list such projects and were never drawn. And canon said What's Next lists only projects not
started, when it also lists started ones marked "Kit up first".

**Surfaced to Beth** with the preview, a recommendation on each: ① add the line for projects on hold; ② keep it in both extra
places; ③ leave What's Next saying "12 parts" for a started project, since that page is about getting ready. Then: "Are you
happy for me to put S-14 live with my three recommendations: the line added for on-hold projects, kept in both extra places,
and What's Next left as it is?"

**Her ruling, 2026-12-30: "Yes, merge it please."**

**What it changed.** Canon §12 and call 13; S-14's trap ②. The preview she had was built before ①, so the line on a project on
hold was approved from the description. The test that a project on hold says nothing now says the opposite. No test removal.

### 2026-12-29 · D-171 · "Open pattern" on the "Last stitched" strip, when the part has no file — ruled at `/work-item S-13`

**What needed a ruling.** The drawings show the strip's "Open pattern" button only for a part that has a file, and the canon
listed the other case under "Not drawn", to be asked before building.

**Surfaced to Beth**, as she saw them: "Leave the button off (Recommended)", told that the file can still be added from the
Parts tab and that the button comes once the part has one; or "Show "Add file" instead", in the same spot.

**Her ruling, 2026-12-29: "Leave the button off (Recommended)".**

**What it changed.** Canon §1 and "Not drawn"; S-13 builds it. No test removal.

### 2026-12-29 · D-170 · A colour's need that is only "so far": beside "+ unknown", while parts are still to come, and in the kitting percentage — ruled at `/work-item S-11`

**What needed a ruling.** Three things S-11's brief left open or did not say. No drawing covers a shopping figure that is both
"so far" and "+ unknown" (canon, "Not drawn"). The brief called a colour final once each part it is ticked on is counted, which on a
SAL with parts still to come would let her under-buy, the thing the mark is there to stop. And nothing said what such a colour adds to the
kitting percentage, whose rule for an unknown need is KIT-007.

**Surfaced to Beth**, as she saw them: ① "0/2 + unknown, note under (Recommended)", or "0/2 so far + unknown". ② With 3 of a SAL's 12 parts in and all 3
counted: "Yes, until all 12 are in (Recommended)", or "No, 2 is the number". ③ "Nothing until it's known (Recommended)", told that skeins
already bought for it would not show in the percentage yet, or "Count what I have".

**Her ruling, 2026-12-29:** the recommended answer to all three.

1. The figure reads "0/2 + unknown", and the line under it says how many parts are counted.
2. A colour stays "so far" until every part she expects is in, as the project's total does (S-R2).
3. A "so far" colour adds nothing to the kitting percentage until its need is known, as KIT-007 has it for an unknown one.

**What it changed.** Canon §5, §10 and "Not drawn"; S-11 builds ① and ②; ③ is S-11b, which also records it in `docs/domain/`. G-9's third trap
follows ①. No test removal.

### 2026-12-29 · D-169 · A part can have several pattern files, and where the "Add pattern files" button goes — ruled at `/work-item S-8`

**What needed a ruling.** The parts drawings show one file on each part, while she keeps more than one kind of file for
a chart (CHF-001), and nothing said what a second file does. And no drawing places the button that opens "Add pattern
files" (canon, "Not drawn").

**Surfaced to Beth:** for the files, "One file (Recommended)", a new one taking the first one's place, or "Several
files": "Opening February lists all its files, and each opens with a tap. With more than one, the button on the row
can't know which you want, so it would open the first one you gave it." For the button, "Beside "Select"
(Recommended)" or "In the ⋯ menu".

**Her ruling, 2026-12-29:** "Several files" and "Beside "Select" (Recommended)".

**One difference from what she was told.** The app records when a file was added to the chart, not when it was given
to a part, so "the first one you gave it" is the first one added to the chart. The two differ only where she gives a
part an older file after a newer one. To be told to her with the preview; keeping the giving order would take a new column.

**What it changed.** Canon §2, §3, §7 and "Not drawn"; S-8's brief, and S-8b's, which builds the button. No test removal.

### 2026-12-29 · D-168 · Stitches done before the app: where the box goes, its name, and one test replaced — ruled at `/work-item S-7`

**What needed a ruling.** No drawing places the box or names it (canon, "Not drawn"). And a test pinned that editing a
chart never saves the number (F-29's, from when no box existed), the opposite of what the box needs.

**Surfaced to Beth:** for the place, "Under Total Stitch Count (Recommended)", on new and edited charts alike, or
"Beside the dates and status"; for the name, "Starting Stitches (Recommended)", which the project's page already
says, with the note "Stitches you'd already done before adding this project to the app." under it, or "Stitches Already Done"; for the test, "Yes, replace it (Recommended)", new ones proving the number is
saved and the progress right straight away, or "No, keep it", which leaves the box to new charts only.

**Her ruling, 2026-12-29:** "Under Total Stitch Count (Recommended)", "Starting Stitches (Recommended)" and "Yes,
replace it (Recommended)".

**Asked once the review found it:** a project page shows its progress card only while being stitched or on hold, so a
number typed on an Unstarted, Kitting or Kitted chart showed nowhere on it. Her ruling, the same day: "Show the
progress card (Recommended)", first on the page, whenever such a project has stitches done; its status stays hers to set.

**What it changed.** Canon §4 and "Not drawn". **Test removal:** "updateChart never writes the starting count, which the
progress total is worked out from", replaced by "updateChart writes the starting count, and works the progress total
out again with it" and `src/__tests__/starting-stitches.test.ts`.

### 2026-12-29 · D-167 · The offer to finish the project is a box with its date, and a finished part cannot be ticked — ruled at `/work-item S-6b`

**What needed a ruling.** Two things the parts canon had not drawn: how the app offers to finish the project once its
last expected part is finished (S-R5), and whether "Select" can tick a part already finished.

**Surfaced to Beth:** for the offer, "A box, with the date (Recommended)", asked once, at that moment, its date
"already filled in with the latest date among its parts"; "A box, status only"; or "A notice on the Parts tab" that
stays until the project is finished. For finished parts, "Can't be ticked (Recommended)", so a date already given is
never replaced by accident, or "Can be ticked too".

**Her ruling, 2026-12-29:** "A box, with the date (Recommended)" and "Can't be ticked (Recommended)".

**What it changed.** Canon §6 and "Not drawn". No test removal.

### 2026-12-29 · D-166 · The Sessions page says the part too, and the give-to-a-part warning sits in its bar — ruled at `/work-item S-5b`

**What needed a ruling.** Two things the parts canon had not drawn: whether the Sessions page, which lists every
project's sessions, gains the "Part" column, and where the "past 100%" question goes when several sessions given to
a part take it past its size.

**Surfaced to Beth:** for the page, "Yes, where there are parts (Recommended)", with a session on a project that has
no parts left blank, or "No, only on the project's tab"; for the question, "In the bar at the top (Recommended)",
where pressing the button again gives them, or "In a separate box".

**Her ruling, 2026-12-29:** "Yes, where there are parts (Recommended)" and "In the bar at the top (Recommended)".

**What it changed.** Canon §11 and "Not drawn". No test removal.

### 2026-12-28 · D-165 · A chart with no width × height is asked for it before "Use" is offered — ruled at `/work-item S-3c`

**What needed a ruling.** "Use 12,400" clears the count Beth typed (D-142 ①). A chart may be saved with a count and
no width × height, so there it would leave the chart with neither, which the chart form refuses at her next edit.
D-164 left this for S-3c to settle.

**Surfaced to Beth:** "Ask for width × height first (Recommended)", where the notice still appears, "Keep 10,000"
works, and a link to the edit form stands where "Use 12,400" would be until the size is in · "Offer "Use" anyway",
at the cost of the form asking at her next edit · "Show no notice there", at the cost of her not being told.

**Her ruling, 2026-12-28:** "Ask for width × height first (Recommended)".

**What it changed.** Canon §10 and S-3c's brief. The action behind "Use" refuses such a chart too. No test removal.

### 2026-12-28 · D-164 · S-3b is dropped, and a set on separate fabrics is a series — ruled at `/work-item S-3`

**What needed a ruling.** S-3b would have let a chart be saved with no size, and shown a project's total as "so far"
while its parts came in. Saving a chart with no size was the planning session's own call, told to Beth and not ruled
(D-139). Asked at S-3 what a project with no width × height should show, she said every SAL has one, "because people
need to know what size fabric to buy", and then every chart (VOC-014). She raised the other side herself: 12 months
of windows, each on its own piece of fabric, where each window's own size matters.

**Put to her:** designs on one fabric are one project with parts, sized by the whole; designs each on their own fabric
are a series, a chart each, with its own size, fabric and finish. The price was named: 12 entries, and 12 in the
finished count. The other way, a different fabric for each part, would be a new feature.

**Her ruling, 2026-12-28:** "Yes, a series works for those, drop S-3b".

**What it changed.** S-3b leaves the queue and its brief is a stub. A chart still needs a width × height or a count, as
today. S-3c, S-14 and canon §10 and §12 no longer lean on it. `chartTotal` keeps its "so far" answer as a safeguard: a
chart saved with a count alone could still reach it if that count were cleared, which S-3c settles. A colour's "so
far" (S-11) is separate and stays. No test removal.

### 2026-12-28 · D-163 · Only real stitch counts add up into a project's total — ruled at `/review S-3`

**What needed a ruling.** S-3 as built adds up every part's size, and a part's size is its count or its width ×
height (S-R2, SES-012). On the preview Beth said: "The only thing I worry about with this - one SAL I just added -
the first part had the full size of the design because it was the SAL frame. So adding it plus the 8 other parts
would be very much the wrong number?" It would: the frame's rectangle covers the other parts, so they count twice.
Her rulings (D-139 ②, ⑨, ⑪) never covered a part whose rectangle overlaps the others.

**Her ruling, 2026-12-28:** offered that rule, a "leave this one out" tick on a part, or leaving the frame's size
blank, she said: "only real stitch counts add up - that's a good suggestion."

**As put to her:** the parts' sum is used only when every part has an actual count; if any part has only width ×
height, the project keeps its own width × height. **The reviewer's reading, not her words:** a width × height never
enters a parts' sum at all, "so far" included, and a part still shows its own width × height as its own size.

**What it changes.** S-3 goes back to its builder (brief, "Back from review") and S-R2's wording follows; PR #351 was
not merged, and no layer-3 record was posted. The fact about a SAL's frame is for `/stitch-fact`. No test removal.

### 2026-12-28 · D-162 · A series' designers are its charts' designers, and the Designer box goes — ruled at `/tweak`

**What needed a ruling.** Her wish (tweak list, 14) is several designers on one series. D-159 had just given a series
one designer, picked by hand in its box.

**Surfaced to Beth:** she picks as many names as she likes (recommended); the names come "From its charts", with
"nothing for you to keep up", where "an empty series shows nobody, and any designer you've already set on a series
stops counting"; or both.
**Her ruling, 2026-12-28:** "From its charts".

**What it changed.** PR #350. The designer with most charts in the series comes first; a card names up to three, then
two "and N more"; the series' page names and links them all. Those three are the session's calls. The Designer box
leaves "Add Series" and "Edit Series", which overturns the designer half of D-159 (its one box for the name, total
and notes stands), and a series made from the chart form no longer copies the chart's designer. The
designers she had set stay in the database, unread (ledger). Tests of the picked designer removed or retitled: the
list is in the PR.

### 2026-12-28 · D-161 · Previews have one permanent address, and every session may point it — ruled at `/tweak`

**What needed a ruling.** Approving PR #347, Beth said: "to be honest I'm not looking at the previews because it's
too annoying to log in every time lol". Each branch's preview has its own address, so 1Password never offers the
password and she copies it over by hand. A fixed address means changing Vercel, which CLAUDE.md allows only when she
asks for that act in that session.

**Surfaced to Beth:** one permanent address, created in her Vercel account, which each session points at its own
preview before sending the link; it shows one preview at a time.
**Her ruling, 2026-12-28:** "yes please, set up the permanent preview address".

**What it changed.** `cross-stitch-tracker-preview-adolwyn.vercel.app`, first pointed at PR #347's preview. The steps
are in `docs/INTEGRATIONS.md` (CI/CD & Deployment); protocol §5 layer 2 and CLAUDE.md's connector rule name it. The
standing yes covers this one address, on previews only, and narrows D-108's "no session calls a decrypted-value reader or a changing tool
unasked" by that much.

### 2026-12-28 · D-160 · Adding charts from a series: the box stays open, and a chart in another series can be moved — ruled at `/tweak`

**What needed a ruling.** DesignOS (`SeriesDetail.tsx`, "Add Chart to Series") closes its box after each chart, and
offers "charts not in this series" without saying what happens to one that is already in a different series.

**Surfaced to Beth:** the box stays open for several in a row (recommended), or closes after each one; a chart in
another series shows "in Celtic Santas" beside its name and a click moves it (recommended), or is left out.
**Her rulings, 2026-12-28:** "Stay open (Recommended)" and "Show it, labelled (Recommended)".

**What it changed.** Built so in PR #347; the message after a move names the series the chart left.

### 2026-12-28 · D-159 · A series is edited in one box, and typing over its title goes — ruled at `/tweak`

**What needed a ruling.** Her wish (tweak list, 11) is to edit a series' designer, total and notes, not its name
alone. DesignOS draws only a rename in place (`SeriesDetail.tsx`), and two tests held that rename.

**Surfaced to Beth:** the pencil opens an "Edit Series" box with all four, as a designer's pencil does, and the rename
in place goes "along with the two automatic checks that only covered it (new checks for the box replace them)"
(recommended); keep the rename and add a second button; or later.
**Her ruling, 2026-12-28:** "Yes, one box (Recommended)".

**What it changed.** The box is "Add Series"' own form, which gains the designer picker; the notes show on the series'
page. Tests removed: "inline name edit: clicking pencil shows input, Enter saves with updateSeries call" and "inline
name edit: Escape cancels without saving".

### 2026-12-28 · D-158 · A bag marks "Kit up first", where it gathers charts, and when it stops counting — ruled at `/tweak`

**What needed a ruling.** Her wish (tweak list, 9) names no control and no place, and DesignOS draws neither (its
What's Next has a numbered priority nothing in the app sets).

**Surfaced to Beth, and her rulings, 2026-12-28:**

1. **The mark:** "A second one-click mark", a shopping bag near the star, over a numbered order or the star doing both.
2. **Where marked charts gather:** "Top of the Shopping list" and "The What's Next tab", not the Dashboard or a Browse
   filter; and "Add a note for our redesign (when we get there) to think carefully about where this should go properly."
3. **When it ends:** "By itself, once fully kitted", fabric included, and it comes back if a colour she lacks is added.
4. **Charts already started:** "Yes, any chart still missing something".

**What it changed.** A saved mark on the project (`kitUpFirst`), read only while the chart is unfinished and its kitting
percentage is under 100% (KIT-004, KIT-005, KIT-008); it is never cleared by the app. What's Next's query now takes in
started charts that are marked, so the test "asks for UNSTARTED, KITTING and KITTED projects of the signed-in user"
expects both halves. **This session's calls, not hers:** the bag is also on each Shopping row and What's Next card, so
a mark can be cleared where it shows; a marked chart that is also starred or 90% kitted stays in What's Next's first
list, so no chart shows twice; a marked chart with nothing left on its shopping list (no supplies entered, fabric in
hand) is on What's Next only; and the shopping list now reads projects oldest first, having had no set order, so a click
on a bag cannot shuffle a group.

### 2026-12-28 · D-157 · A finished chart adds only its logged stitches to Most Stitched Genres — ruled at `/tweak`

**What needed a ruling.** D-149 ① ranks the list by the stitches she has done, and did not say what a chart marked
Finished or FFO adds when its sessions fall short of its size, or there are none. No screen can yet enter stitches
done before the app (item S-7).

**Surfaced to Beth:** a finished chart counts in full, as a finished part does (SES-011; recommended), with the catch
that the app's other totals still count logged stitches only; or only what its sessions add up to, with the catch that
genres finished before she used the app stay low or missing until S-7's box.
**Her ruling, 2026-12-28:** "Only logged stitches".

**What it changed.** The list adds up each project's `stitchesCompleted`, the figure the Dashboard totals, so S-7's
starting stitches will count here with nothing more to build. Under D-149 ①, the test "counts a chart with no stitch
count as width × height (SES-003)" went from this list's tests, a design's size no longer counting there, and three were renamed.

### 2026-12-28 · D-156 · "N items needed" on the shopping list counts what is left to buy — ruled at `/tweak`

**What needed a ruling.** A project's row counted every supply line, bought or not, so a project bought for in full
still read as needing its whole list, while the Shopping List tab's own count had only what was still to buy
(maintenance ledger, 2026-12-27).

**Surfaced to Beth:** only what is left, then "all bought" (recommended); both numbers, "3 of 12"; or as it was.
**Her ruling, 2026-12-28:** "Only what's left to buy (Recommended)".

**What it changed.** The row counts lines still to buy, the fabric included, as the tab does. A line whose need is
unknown stays one to buy (THR-011). A chart with no size entered has no fabric line, so with its supplies in hand and
no fabric it says "all bought but the fabric": this session's wording, not hers. The same PR (#342) opens the row before
it is ticked, under D-149 ③, and the test "shows not-selected message when expanded but not selected" went with it.

### 2026-12-28 · D-155 · A star marks "Want to start next", and what What's Next lists — ruled at `/tweak`

**What needed a ruling.** Her tweak (her 20) asks for one click. DesignOS draws a label on a flagged chart and no
control to set it (hard rule 4). With it, two contradictions from the ledger (2026-12-27): What's Next said "start
kitting to see it here" and left every chart in Kitting out, flagged or not, as did the Dashboard's Start Next; and
Start Next stopped at the two flagged charts added longest ago.

**Surfaced to Beth, and her rulings, 2026-12-28:**

1. **The control:** "A star you click", over a line in the ••• menu. It is offered until a chart is started.
2. **What's Next:** "Starred charts should be first, and then charts that are 100% (or 90%?) kitted. It might be
   helpful to do a separate tweak for indicating charts that I'd like to focus on kitting up with priority as a separate
   tweak though." Asked the line, shown that a 20-colour chart missing only its fabric reads 95%: "90% and up". Asked
   about every other chart: "Leave them off".
3. **The Dashboard's Start Next:** "Six, then a link".

**What it changed.** Both lists read Unstarted, Kitting and Ready charts. What's Next keeps the starred ones and those
the app reads as 90% kitted or more (KIT-005, KIT-008). **A chart set to Ready by hand but reading under 90% is left
off too**, asked apart after the review named it (KIT-006 makes the status her call): "No, ready should be things that
are truly ready. So anything that's a formal kit, or things that actually have the supplies." The kitting-priority wish is in the backlog ("Beth's tweak
list", 9). Two tests pinned the old lists and went: "returns only UNSTARTED and KITTED projects" and "startNextProjects
returns only projects with wantToStartNext=true and status UNSTARTED or KITTED".

### 2026-12-28 · D-154 · The app runs in Oregon, beside its database — ruled at `/tweak`

**What needed a ruling.** Her tweak "Speed up supply searching?" (her 4), measured first as its entry asks. The app ran
in Virginia (`iad1`, Vercel's default, with no record of anyone choosing it) and its database is in Oregon
(`us-west-2`), so every query on every page crossed the country. The setting is in `vercel.json`, which is
review-gated, and it moves where the whole live app runs.

**Surfaced to Beth:** move the app to Oregon, and load the colour list once so it is searched in her browser. Both
recommended, the move first; or leave it for later with the findings saved.

**Her ruling, 2026-12-28:** "Yes, let's move to Oregon and queue the instant search thing."

**What it changed.** `regions` in `vercel.json` is `pdx1`, for previews and the live site. The instant search is queued
as its own `/tweak` (backlog, "Beth's tweak list", 4). **Built 2026-12-28 (PR #338).** Six tests went with the server-side
search and the 150 ms wait they pinned: "filters by search term across colorCode and colorName", "calls getThreads for
THREAD type", "calls getBeads for BEAD type", "calls getSpecialtyItems for SPECIALTY type", "returns empty array when
server action returns empty array" and "triggers debounced adapter.searchSupplies after 150ms".

### 2026-12-28 · D-153 · A new chart's stitch count can come from its colours, on the supplies step — ruled at `/tweak`

**What needed a ruling.** No design draws a way to change the count on the supplies step (hard rule 4), and her tweak
(her 3) turned out to be about the colours' total, not only the box: "The issue I have is that the stitch count is the
estimated count based on the width x height. When I add supplies, sometimes I have exact stitches per colour. That's
the number I usually want to use, and to _change_ it, I have to do that by clicking back from supplies."

**Surfaced to Beth:** the colours' total becomes the count when she clicks a button (recommended: the app cannot tell
when she has finished, or whether every colour has its stitches), or automatically as she adds.

**Her ruling, 2026-12-28:** "When I click a button is fine, but it has to be on the supplies tab. I don't want to have
to remember to go backwards from supplies."

**What it changed.** The bar at the top of the supplies step keeps the count in view, marks a width × height one
"(estimated)", offers "Use colours' total" whenever that differs, and takes a typed number. New charts only.

### 2026-12-27 · D-152 · 30 count joins the fabric counts — ruled at `/tweak`

**What contradicts what.** Beth: "we need to add 30 count to the list of possible fabrics (or an "other" option where
I can manually enter the count?)". FAB-008, her own word of 2026-10-24, fixed the list at ten counts without 30.

**Surfaced to Beth:** 30 on the list now (recommended); 30 and an "Other" box where she types any count, now or later;
or all of it later.

**Her ruling, 2026-12-27: "Add 30 now"**, 30 alone. The "Other" box is not queued: it was her own alternative, and
another count can join the list the same way.

**What it changed.** FAB-008 and `FABRIC_COUNTS`, which every place that offers a count reads. The tests that pinned
the ten now pin the eleven, and three titles that said "ten" no longer give a number; this ruling is their approval.
The closed row's quick look in Pattern Dive keeps D-31's three counts.

### 2026-12-27 · D-151 · Pages use the window's full width — ruled at `/broken`

**What contradicts what.** Beth, with screenshots from her laptop: "On most if not all pages, have this GIANT gap
between the left side of the patterns and the right menu bar. Is there any way it can be less huge?" The app was built
as designed, so it is a wish by the taxonomy, taken in the same session. DesignOS centres the main dashboard at 1100px,
the project dashboard and Pattern Dive at 1200px and other pages at 1280px, and caps gallery cards at 340px.

**Surfaced to Beth** on the preview: every page starts 24px from the menu, and cards fill their row and add columns as
the window widens (Browse, What's Next, Series, Supplies). Named to her: the chart forms stay a centred column, the
Dashboard's two Start Next cards leave space beside them rather than growing, and lists and tables stretch right
across a big monitor, which she has not looked at yet. A limit there is hers to ask for.

**Her ruling, 2026-12-27: "Yes, make it live please"**.

**What it changed.** Those DesignOS page widths and the gallery card's 340px are superseded. `app-shell.tsx` sets no
width; a page that needs a narrower column sets its own, as the chart form does.

### 2026-12-27 · D-150 · The supply search lists every match, under a heading for each brand — ruled at `/broken`

**What needed a ruling.** Adding a supply to a project listed the first eight matches in number order and never said
there were more, so an exact name could miss its own colour: DMC 310 is match 10 of 19 for "Black". No design shows
brand headings in this list.

**Surfaced to Beth** as exact names first with every match in a scrolling list (recommended) · exact names first, still
eight, with a line saying how many more · every match in number order. The question said that any choice also replaces
the automatic test that says "at most eight, in this order".

**Her ruling, in place of the three: "I tend to search by code first - so I wouldn't search for black, I'd search for 310. [...] I'd love to see the codes/colours organized by brand - so if I searched 310, the DMC would be under the DMC
heading, the Kreinik, etc."**

**What it changed.** `orderByBrand` (`supply-table/search-order.ts`) and `portal-autocomplete.tsx`, which the project's
Supplies tab and a new chart's supplies step share, for threads, beads and specialty items. Three details are the
session's reading of her words, shown to her on the preview: every match is listed, since a brand cut off by a limit
would lose its heading; a brand holding the exact number or name comes before the others, which are alphabetical; and
a colour already added goes last within its brand, where it used to go last of all. The rows no longer repeat the brand.
The test "max 8 items displayed with addable first, then already-added (pre-sorted by parent)" went with the limit.

**Her word on the preview, 2026-12-27: "Yes, make it live please"**, to a note naming the three details and saying the
"at most eight" test goes.

### 2026-12-27 · D-149 · Beth's tweak list: what Most Stitched Genres counts, and eight small changes queued — ruled at `/tweak`

**What needed a ruling.** Beth brought the rest of her notepad list, sixteen items, to be sorted. Read against the
code, one is a fault (the kitting checklist's Supplies tick: maintenance ledger, 2026-12-27) and one is a gap: no
spec and no ruling says what the Stats page's "Most Stitched Genres" counts (the plan's §4.3 lists no genre figure).
`getGenreInsights` (`queries/stats/genre-insights.ts`) adds the full design size of every project's chart to each of
its genres, whatever the status, so a genre she has never stitched can lead the list. Her words: "most stitched
genres should have the number of projects (like top thread colours), and most stitched genres is technically wrong?
I haven't stitched any of the genres showing up - they're just ones I want to stitch."

**Surfaced to Beth** as three rounds of questions, each with options. ① What the list ranks by: the stitches she has
done on a genre's projects (recommended: it is what the title says, and an unstarted chart then adds nothing), the
number of projects started or finished, or finished projects only; each with the number of projects on the row.
② When the small changes are built: soon, after the visual bugs, one short session each and previewed first
(recommended: she meets most of them every time she adds a chart, and no design session for those screens is
queued), after the parts work, or with each screen's design session. The other questions settled what a wish meant,
and their answers are with the wishes in `backlog.md`.

**Her rulings:**

- ① "Stitches I've done (Recommended)". The row also shows its number of projects.
- ② "Soon, after the visual bugs (Recommended)".
- ③ On the shopping list, a project's row opens to show what it needs before she ticks it: "should be able to expand
  to see what items are needed before selecting as a chart."

**What it changed:** `backlog.md` gained "Beth's tweak list, 2026-12-27" (the eight queued, in her words) and her
other wishes under their sections; the queue gained a `/broken` row for the kitting tick and a `/tweak` row for the
list, after the thread-search `/broken`. Nothing in the app changed. For the building sessions: ① is in
`src/lib/queries/stats/`, review-gated, and its tests pin today's sum ("ranks genres by total stitches from
chart.stitchCount descending"); ③'s row has a test pinning "Select this project to see supply details". This ruling
is what each test's change cites (`test-removal.md`, step 1). Under ①, "done" is the progress figure the Stats page
already totals, not a new sum; a project with several genres still counts under each; and what the status pills
above the list do once unstarted charts add nothing is the building session's to show her at the preview.
Item 1 of the list, built the same day (PR #330), renamed one test, "clicking Added button returns to insertion
order", to "newest first": "colors I add show at the top of the list instead of the bottom".

### 2026-12-27 · D-148 · Shared projects: separate projects, one lot of supplies — ruled at `/plan-feature sharing`

**What needed a ruling.** D-136 ③ settled that a set on one piece of fabric can also be separate projects
sharing supplies ("I need both"). The app gives a piece of fabric one project and rounds every project's
thread line up by itself, and neither the plan (§4.2, §4.4) nor DesignOS has anything for sharing. Four
questions were left in `notes.md`, and four more came up in the session.

**Surfaced to Beth** in eight questions, each with its options and a recommendation. Where she picked an
option, its label is her ruling and the option's text is what she ruled on.

**Her rulings, 2026-12-27:**

1. **Who shares:** "Any projects I pick (Recommended)" — she chooses the projects one by one, from one
   series, several or none; a series stays what it is. Over "Only one series".
2. **One cut off:** "Nothing changes (Recommended)" — the piece stays on record for every project on it,
   finished ones included; she can edit its size by hand and the app never asks. Over "Ask me the new
   size" and "I only cut at the end".
3. **The shopping list:** "One entry for the set (Recommended)" — one line per colour and one need and
   have for all the projects together, the designs' thread added first and rounded up once; each
   project's own Supplies tab "would still list its colours, marked as shared with the set". Over "A line per project".
4. **Does it fit:** "We can go with the first option for now, but I would like to build a feature later
   that sorts out the best fabric for a project - single piece or shared." The first option was "I
   choose, app shows sizes (Recommended)": the app lists each design's stitched size at the piece's count
   beside the piece's own size and gives no verdict. Her later wish is in `backlog.md`.
5. **Floss shared, fabric a piece each:** "Yes, allow both (Recommended)" — shared projects always share
   their floss; for fabric, one piece for all of them or a piece each. Over "No, always one piece".
6. **The need where charts give no stitch counts:** "Add up, my number wins (Recommended)" — the lines
   are added together and she can type the shared need, which the app keeps; it may ask for more than
   she needs, never less. Over "Take the largest".
7. **Beads and specialty items:** "Share everything (Recommended)" — one need and one have for every
   kind of supply. Over "Floss only".
8. **The word:** "Shared projects", typed by her over the offered "Set", "Shared set" and "Group".

**The session's own calls, told to her at the close and hers to overturn; DS-8 shows her each:** a project
is in one group at most, and a group may hold one project; a formal kit cannot be shared (KIT-008); a shared line's have is its projects'
own haves added up and is kept nowhere else, so joining and leaving lose nothing; a need she typed
stands until the app's own figure rises past the one it was typed against, and then the line shows both
and counts the larger; every project in a group counts in a shared line, finished or not, and the group
leaves the shopping list when all are finished; a piece already on a project is refused to another
unless the two share, and leaving or ending changes no fabric link; a shared project's kitting figures
read the shared need and have (KIT-005 otherwise unchanged); a design's stitched size adds no border,
because FAB-005's 6 inches is unverified (Q-005).

**The review**, by a fresh reviewer before any code, as she asked of Stage S (D-139 ⑧), found three
blockers and eleven fixes, all worked into the plan: a have kept with the group lost or double-counted
skeins when a project joined or left; a typed shared need could under-buy after a project joined; and
purchases ticked between two items would have been ignored. The third and fourth calls above, and the
sixth's second half, are its fixes.

**What it changed.** Stage G in `build-plan.md`: DS-8, then G-1 to G-14. No screen is built before DS-8
(hard rule 4): nothing is drawn for sharing. The product plan's §4.2, §4.4 and its modelling section.
Her word goes into `docs/domain/` as VOC-013 at DS-8, by `/stitch-fact`'s steps, to keep the planning
PR notes-only. VOC-005
stands: a series is unchanged.

### 2026-12-27 · D-147 · A part is moved with a Move button that lists the places — ruled at `/work-item S-2c`

**What needed a ruling.** The parts canon left changing the order undrawn, and nothing in the app reorders a list, so
the control was a stop-and-ask (hard rule 4).

**Surfaced to Beth:** a "Move" button beside "Edit" on an open part, whose box lists "First", "After January", "After
February" and so on (recommended: the likeliest reason to reorder is one part in the wrong place, and it gets there in
one go); or "Change order" with up and down arrows on every row, one place a tap; or dragging, awkward on a phone and
still needing something for the keyboard.

**Her ruling:** "A Move button (Recommended)".

**What it changed:** canon §3 of `docs/design/screens/parts.md`, and S-2c is built to it.

### 2026-12-27 · D-146 · Projects run without this repo's fences, so wait: looked at again each month — ruled in conversation (W-22)

**What needed a ruling.** W-22 (D-144) read Claude Code's own docs on the day (`notes.md`, "W-22", has every quote and
its page). A Project's cloud threads load CLAUDE.md, the rules, skills and agents, but not the hooks, permission rules
or `.mcp.json` in `.claude/settings.json` (code.claude.com/docs/en/claude-projects: "Hooks in .claude/settings.json |
Not run"). So the guard hook and the review fence do not run there, and GitHub's protection on main requires the
`build` check and no review: a thread could merge any green PR, review-gated ones included, to production. A plain
single-repository cloud session does run the hooks, though whether its built-in GitHub tools can merge past them is
not documented; `gh pr` is blocked there, the repo's `adolwyn` prefix most likely fails (not tried), Node 26 is not
installed, and Vercel and Neon are off its default allowlist. It would not save Beth a session start.
Both are on every plan the pages list and count toward the plan's usual limits.

**Surfaced to Beth:** wait (recommended): change nothing, and reread the Projects page at each monthly dependency
maintenance, bringing it back once threads run the repo's hooks; or queue one plain cloud session as a trial on F-15;
or leave the idea.

**Her ruling:** "Wait (Recommended)".

**What it changed:** M-6's brief rereads the page and carries the check into M-7's; the backlog has the wish, and the
schedule wish now says W-22 answered it. Nothing outside the repository was touched.

### 2026-12-27 · D-145 · Standing rules a current model follows unprompted: four retired, one loads with code only — ruled in conversation (W-21b)

**What needed a ruling.** W-21b (D-144) read CLAUDE.md, the four always-loaded rule files and the protocol
for rules a current model follows without being told, outside what the brief keeps out of scope (the gate,
the guards, the review fence, the hard rules, the domain-facts rule, "Process authority"). Five candidates,
none in or pointed to by a review-gated file, none tracing to D-01 to D-14:

1. CLAUDE.md, "Stack facts": "Prisma MCP tools (…) are available in-session — prefer them over the CLI".
   Added 2026-04-07, no ruling; `.mcp.json` names only Vercel and no session has used them.
2. `.claude/rules/comment-conventions.md`, always loaded. Added 2026-05-18, no ruling; older models wrote
   JSX section labels (33 files cleaned 2026-07-01), and the code has none today.
3. Protocol §9, recovery step 4, "Never push through blind": a restatement of hard rules 2 and 6, quoted
   to her whole, its clause "bypassing a convention to get green is the same move" included, which hard
   rule 6's "going around it hides the failure" covers. Overhaul
   (2026-08-16), no ruling; nothing on record.
4. Protocol §2 step 4, "Final quality — no placeholders, no TODOs-instead-of-code". Overhaul, no ruling;
   nothing on record, and the done-when proof and layer 1 catch a stub.
5. Protocol §1, "`npm run dev` starts the Next.js dev server". Moved from CLAUDE.md at W-4b; `docs/STACK.md`
   lists the command.

**Surfaced to Beth** one at a time, each with its origin and what it had caught; the recommendation was
retire for 1, 3, 4 and 5, and for 2 to keep the rule word for word but give it `paths:` so it loads only
with code files.

**Her rulings:** 1 "Retire it" · 2 "Load with code only" · 3 "Retire the repeat" · 4 "Retire it" · 5 "Retire
it" (each her recommended option, chosen 2026-12-27).

**What it changed** (W-21b's PR): the four retired lines are gone, with the protocol's pointer to the first;
`comment-conventions.md` gains `paths:` covering the code: TypeScript under `src/`, `prisma/` and
`e2e/`, every file under `scripts/` and `.claude/hooks/`, and the top-level config files, so three rule files now load
every session and CLAUDE.md, the protocol's opening and `docs/CONVENTIONS.md` say so. The checklist reviewer
still reads it, because it opens the rule files matching a diff's paths. Nothing was left for a reviewed
item. Always-loaded text: 27,960 → 26,478 bytes.

### 2026-12-27 · D-144 · What Boris Cherny's December thread changes here: two jobs queued, three wishes logged — ruled in conversation

**What needed a ruling.** After D-143 Beth asked how this repo's way of working compares with the thread that Boris
Cherny, who created Claude Code, posted on 2026-12-23 (x.com/bcherny/status/2135821781680509089), and pasted its twelve
tips whole. Read against it, auto mode (tip 3), automated review (tip 9), written principles (tip 8) and connected
tools (tip 7) are already how this repo works. Three things here are older than his advice: briefs written as step
lists, where he gives a goal, a source of evidence and a standard (tip 6); one small item per local session, where he
hands over a whole task and is asked only for decisions (tips 1, 2 and 12); and checking the running app only at merge
time, where he gives every session a "verify" recipe (tip 4). The thread says nothing on trimming instruction files;
that idea came from a repository built on it.

**Surfaced to Beth:** keep W-18 to W-20 first; after them W-21 (the shape of a brief, and standing rules that can go,
each one her decision) and W-22 (a read-only look at whether Projects and cloud sessions are on her plan, what they
cost, and whether this repo's fences run there); three wishes to the backlog (a verify recipe, a visual explainer for
`/walkthrough`, the dated recurrences on a schedule). The caution given with it: his setting is a team of engineers and
hers is one owner with main as production, so asking for more at once holds only if the fences do.

**Her ruling:** "Yes, queue them please."

**What it changed:** W-21 and W-22 are briefed and queued as rows 4 and 5, after W-20, and the three wishes are in
`backlog.md` under "Process wishes". Nothing else changed. Vercel's connector was no part of what was put to her, and
stays as D-108 and D-143 ⑤ left it.

### 2026-12-27 · D-143 · Lighter sessions: unused add-ons off on Beth's machine, and three jobs queued ahead of S-1 — ruled in conversation

**What needed a ruling.** Beth asked why a new session is 20 to 25% of the way to its limit before any work starts.
Measured the same day: the 14 sessions before it each opened at 63,000 to 66,000 tokens and reached about 83,000 once a
build door had done its reading. Roughly: Claude Code itself 25,000 · the standing notes (CLAUDE.md, the four
always-loaded rule files, the door list) 17,000 · Vercel's connector 8,000 · other add-ons from her Claude account
14,000 (the remainder, so the least certain) · the door's reading 19,000. The memory index is about 1,000. Sessions
then grew to 200,000 to 285,000, mostly by reading.

**Surfaced to Beth** as five steps in order, each with a recommendation: ① switch off the account add-ons this project
does not use, in this machine's local settings; ② split `quality-gates.md` so its detail loads only when needed; ③ slim
the door's reading; ④ write the reading habits down; ⑤ leave Vercel's connector alone for now (D-108 stands; 15 of the
last 91 sessions used it).

**Her ruling:** "Yes, let's do 1 for sure now, and queue 2, 3, and 4 for sure as well."

**What it changed:** ① was done that session in `.claude/settings.local.json`, which git ignores: the Claude Docs
connector and 17 unused skills are off for this project on Beth's machine, with artifacts and Chrome kept. The test
reading fell from 50,361 tokens to 44,913 (`notes.md`, "measuring a session's opening size", which also names the one
switch that costs more off than on). ②, ③ and ④ are briefed as W-18, W-19 and W-20 and queued ahead of S-1. W-19 changes
"read whole" for build doors only; D-55 ②'s 20 KB limit stays. ⑤ changed nothing.

### 2026-12-27 · D-142 · The notice when her count and the parts disagree: what its two buttons do — ruled at `/design-session DS-7`

**What needed a ruling.** Question 11's drawing (D-141 ⑤, "11 looks good") shows a notice with "Keep 10,000" and "Use
12,400" and does not say what either does afterwards. The canon's write-up had made both the session's call; its
checklist review pointed out that S-1, which nobody sees, would add a column on the strength of one of them.

**Surfaced to Beth** in two questions, option labels as she saw them:

1. **What "Use 12,400" does to the number she typed:** "Follow the parts (Recommended)", which clears her number so
   the total follows the parts from then on and the notice never returns · "Type 12,400 in for me", which makes
   12,400 her own typed number, so the notice returns when a part's size changes.
2. **How long "Keep 10,000" keeps the notice away:** "Until the parts change (Recommended)", on every device, with
   one small field in the database to remember it · "For good on that project" · "Only for that visit".

**Her rulings:** ① **"Follow the parts (Recommended)".** ② **"Until the parts change (Recommended)".**

**What it changed.** `docs/design/screens/parts.md` §10; S-3's traps and done-when; S-1's `Project.partsSumKept`
now rests on ② and not on a session's call.

### 2026-12-27 · D-141 · How parts look and work: Beth's picks from the second look — ruled at `/design-session DS-7`

**What needed a ruling.** The second page, "Parts: second look", asked questions 7 to 14: her four comments on the
first look (D-140), and the DS-7 brief's items 6 to 9. Two more were put to her as questions in the session.

**Her rulings, 2026-12-27**, labels as the page showed them:

1. **The reminder on the Overview: 7A, a Parts card with a square per part.** "7A (but can there be a line with
   text underneath each box that shows the stitching percentage completed?)". Drawn and sent back to the same page:
   each square has its part's percentage under it, and none for a part with no size or one not out yet.
2. **The finished photo: 8B**, it shows when the part is open and rows keep their numbers. Marking finished asks
   for the date and the photo together.
3. **After the first screens:** "9 looks good". The four drawings: parts in and empty, one part edited, the
   colours tick list with and without stitches per colour, "Add part" the month after.
4. **Files: 10B**, a file beside each part, the list being the parts.
5. **Numbers that disagree or are partial:** "11 looks good".
6. **Earlier sessions:** "12 looks good".
7. **Elsewhere: 13A**, the gallery card and What's Next say it, and the dashboards' Currently Stitching cards
   follow, as the page's note said.
8. **Stats: 14A**, "Parts finished" is a fifth card.
9. **The word stays "untracked".** She asked: "should the +3000 untracked actually say... unassigned? Clearly
   they've been tracked because they're in the system, but they haven't been assigned to a part or a project?"
   Told that they are stitches never logged in a session (a finished part's shortfall, and stitches done before the
   app), that they do belong to a project, and that stitches logged to no part are a different group already inside
   "Stitches logged"; offered "never logged" (recommended), "not in a session" and keeping the word. **"Keep
   "untracked"".** D-139 ⑭ stands.
10. **A part keeps one picture: "One picture (Recommended)"**, over two. It can be the designer's picture until she
    swaps it for her finished photo. S-1's one picture key stands.

**What it changed.** Nothing in the repo yet beyond this row: the canon and the Stage S brief corrections are the
next sitting's (`notes.md`, DS-7).

**Written up, 2026-12-27 (the canon's sitting, PR #306).** D-140 and D-141 are the approval that makes
`docs/design/screens/parts.md` canon, layout only. The file keeps her picks apart from the session's own calls,
which are not rulings: fifteen of them, four new with the write-up (where "Parts expected" shows, what turns on
the stitches-per-colour boxes, which part counts as last stitched, and that the disagreeing-numbers notice waits
until every expected part is in and sized) and two that rest on her saying nothing at question 6 (names that fill themselves in, finishing several at once), and seven things no drawing covers.
Two more calls became D-142 the same day. The Stage S briefs were corrected against it, S-1 gained one column
for "Keep 10,000", and S-13 and S-14 were briefed for the Overview card, the "Last stitched" strip and the lines
on other screens.

### 2026-12-27 · D-140 · How parts look and work: Beth's picks from the first look — ruled at `/design-session DS-7`

**What needed a ruling.** DS-7's first sitting (2026-12-26) showed six questions as one private page, "Parts:
first look". These are her answers, given at the start of the second sitting.

**Her rulings, 2026-12-27**, labels as the page showed them:

1. **Where parts live: 1A, a tab of their own.** "1A, but a card on the overview with an indication of how many
   parts are done/remaining would be a helpful reminder."
2. **Rows or pictures: 2A, rows.** "2A, but it would be nice to be able to add a finished photo that shows up
   somewhere?"
3. **One part open: 3A**, the row unfolds where it is.
4. **Logging: 4B**, a box beside each part, over tapping the part. The session had leaned 4A.
5. **Starting:** "5A, but I'm not sure how adding colours and the actual parts after these screens would work?"
   The step had no labels and two drawings, the chart form and a saved project; read as both accepted, with the
   question owed an answer in drawings.
6. **Twelve at once:** "can I upload all the parts I have and then assign them to the part, rather than needing
   to rename them?" So files are given to parts by hand; matching by file name alone is out. She said nothing
   against the names filling themselves in or finishing several in one step.

**What it changed.** Nothing in the repo yet: the canon is written when the second look is answered. The second
page, "Parts: second look", draws her four comments as questions 7 to 10 and the brief's items 6 to 9 as
questions 11 to 14 (`notes.md`, DS-7). Written up on 2026-12-27: D-141's last paragraph says where.

### 2026-12-26 · D-139 · SALs and sets: how parts work — ruled at `/plan-feature pieces`

**What needed a ruling.** D-136 settled that one project can hold several pieces and what each records. Six
questions were left (`notes.md`), and the plan's SAL (§4.1) and DesignOS's drawing do not cover them.

**Her rulings, 2026-12-26:**

1. **Logging picks the part, never forced:** "I would for sure like to pick the sub-piece when I stitch - in
   case I'm doing a couple of them in one go." Told that picking could be skipped per session, she did not
   object. Doing two at once: "A - one session, split between pieces.", over two separate sessions.
2. **The project's total:** "my number wins, and the pieces fill in if blank", over always adding up and
   always typing.
3. **Colours:** offered ticks alone or ticks with stitches per colour, she said: "We might need a C? Some will
   share no stitch count on the chart, some will show stitches per part, and others will show total
   stitches for all the parts, but not the breakdown per section/part." Put back to her as ruling 2's rule
   for each colour, built ticks first; she went on without objecting.
4. **Stats:** "give pieces their own number on the Stats page". The finished count still takes one project once.
5. **Finished before the app:** the finished parts' stitches fill in the project's progress, and her own
   number wins. "I don't have any pieces in progress like this, so we can go with your recommendation". She
   was told such a number can be typed "as you do now"; no box for it exists, and she was corrected.
6. **The word:** "parts, so it doesn't get muddled with fabric".
7. **The look:** "a short design session first", over building from DesignOS's plain list.
8. **A review of the plan before any code:** "I'd also like to run a separate Fable adversarial review of the
   plan before we code, please", usability included.

**The review** found two blockers: a SAL with 3 of 12 parts in would have read as complete, and stitches logged
before parts were added could count twice. Four questions came out of it, and her answers:

9. **How many parts to expect:** "We can go with A to start - we can tweak it if it doesn't end up working": she types
   the number, over a "more coming" tick and adding empty parts. Told with it: the parts' sum is used once every
   part is in and counted, and width × height until then.
10. **A finished part counts in full:** "Yes, finished means finished." This replaces the separate "finished before
    the app" mark in ruling 5.
11. **A part's size:** "yes, same as a chart, count wins if both - and there needs to be an option to add a more precise
    count when/if I have one (even if that's when I'm done)".
12. **SALs already entered as separate charts:** "A - almost none (and possibly none entirely). I might have a few
    12-month unofficial parts, but those are easy enough to re-add if needed." So no conversion is planned.

13. **Those stitches count in her lifetime total:** she was told they would stay out of her stitching totals, and
    corrected it: "Wait - the top-ups would need to be included in the lifetime stitches, since I stitched them,
    just forgot to log a session?" They stay out of figures tied to a day, since no day is known.

14. **Untracked stitches are named once:** she asked whether averages should carry them ("Average: 500 stitches (3000
    untracked stitches)"). "Yes please" to one line under the Stats page's "Stitches logged", "plus 3,000
    untracked", with the averages left as they are.

**The session's own calls, told to her:** a chart may be saved with no size (S-3); a box for stitches done before the app
(S-7); where that box says less than the finished parts add up to, the finished parts hold, since ruling 10 came
after ruling 5. Also this session's, for DS-7 to show her: a "so far" total gives no percentage, warning, estimate or
size badge; finishing the last part offers to finish the project and never does it; what removing a part keeps and
drops (S-R2, S-R5, S-R6). She was shown, and did not object, that the Stats page's "Stitches logged" stays sessions
only.

**What it changed.** Stage S in `build-plan.md`, DS-7 first; the product plan's §4.1 and SAL modelling; VOC-004, VOC-011,
VOC-012, SES-011, SES-012.

### 2026-12-26 · D-138 · Weeks Dye Works' list may go in, with empty swatches — ruled at `/work-item C-4a`

**What needed a ruling.** C-4a opened with two questions the plan left to her. The maker's site says
"Copyright © 2026 Weeks Dye Works - All rights reserved." and nothing more specific was found. D-42 ③
(no stand-in colour) was ruled for Kreinik, Mill Hill and Anchor, and C-4 left hand-dyed threads hers to
say.

**Surfaced to Beth** in two questions, option labels as she saw them:

1. **May the list go in?** "Go ahead (Recommended)" — numbers and names only, as for DMC, the notes
   beside the list saying where it came from and quoting the copyright line · "Don't load it" — she adds
   the colours she needs by hand. She was told the code is public, so anyone could see the list, and
   that the session is not a lawyer.
2. **What should the colour square show?** "Empty swatch (Recommended)" — the same as Kreinik and Mill
   Hill · "Something else".

**Her rulings:** ① **"Go ahead (Recommended)".** ② **"Empty swatch (Recommended)".**

**What it changed.** `prisma/fixtures/weeks-dye-works-threads.json`, 364 colours, and its section in the
fixtures' README. Ruling ② covers Weeks Dye Works; the other brands of C-4 are still hers to say.

### 2026-12-26 · D-137 · Notes-only changes skip the click-through test — ruled in a question from Beth

**What needed a ruling.** D-128 has the test run once before every merge with a preview. Vercel builds a
preview for notes-only changes too, so they ran it, though a change to notes alone cannot break the app.
D-128 never said what notes-only changes should do: a gap. PR #302 ran it and Beth asked: "Why are
notes-only runs doing click through robot runs/tests?"

**Surfaced to Beth:** skip the test on notes-only changes and keep it on everything else (recommended,
said plainly to be a loosened check), and ask at `/cleanup` whether Vercel should build them at all.

**Her ruling: "yes, skip the robot for notes and add the preview question".**

**What it changed.** Step 4 of `git-workflow.md`'s before-merge list, with the wording of `quality-gates.md`,
`INTEGRATIONS.md`, `TESTING.md` and `STRUCTURE.md` to match. Notes-only
means what the fast path means by it (D-69), so a change under `.claude/` still runs the test. The
preview question is the tenth in `notes.md`'s `/cleanup` list.

### 2026-12-26 · D-136 · SALs, sets and shared supplies — ruled at `/plan-feature`

**What needed a ruling.** The plan (§4.1) and VOC-005 say every chart in a series is its own project. The
plan's SAL is one project whose parts are files, tracked as released or received (§4.1, VOC-004). Beth's own charts do not fit: her Day of the Dead trio
is three designs with shared colours on one piece of fabric, and she wants her finished SALs' pieces
tracked "like a series".

**Her rulings, 2026-12-26:**

1. **Her SALs are of both kinds:** "Some of each - my formal SALs are mostly 1 (but they're pieces - like
   Stitchrovia's Quotes to Live By SAL) larger picture, BUT I have lots of 12 months of windows or other
   smaller things that I'd also like to be able to separate out to track each piece that's done."
2. **Each piece records** its pattern file, its stitch count, its own picture, the date it was finished,
   and its colours: "I don't care really about when the part was released, but I would like to indicate
   when the part/piece was finished. Also the colours required for that part (either new ones added, or
   selecting from a core list if not all colours are used?)" **No release date**, which
   DesignOS has.
3. **A set on one piece of fabric can go either way:** "I need both". The options were one project with
   three pieces (one fabric, one floss list, counted once in her stats) and three projects sharing
   supplies (each with its own status and its own place in the finished count).
4. **Weeks Dye Works:** "Six-strand floss", picked alone from "Six-strand floss", "Pearl cotton" and
   "Something else". The maker's 2-strand and 3-strand floss were not named to her.
5. **Separate sessions:** "We can divide these up into separate sessions too, friend."

**What it changed.** Weeks Dye Works is briefed as **C-4a**. Pieces and sharing each get a
`/plan-feature`, starting from `notes.md`, "Pieces, and sharing". The three rows went to the top of the
queue on the session's call, because they stop her adding charts; she was told, and can swap them.
VOC-004, VOC-005 and the plan are unchanged until those sessions settle the words with her.

### 2026-12-25 · D-135 · A formal kit has its fabric and floss already — ruled at `/broken`

**What needed a ruling.** No screen read a chart's formal-kit mark when it decided what a project still
needs, so a kit read "still needed" for fabric unless a piece from the stash was linked. The plan lists
the mark and never says what it means for kitting: a gap.

**Beth's report, and the first ruling: "items marked as formal kits should always have fabric checked
off, even if there's nothing specifically linked to it. Kits are kitted up with fabric and floss
already."**

**Surfaced to Beth**, because the report named floss as well, and because KIT-004 (2026-08-17) says 0%
when nothing is listed: (1) is the thread checked off too, or the fabric only? (2) does a kit with
nothing listed read 100%, or stay at 0%?

**Her rulings, both as recommended:** (1) "Yes, floss too": listed threads stay off the shopping list,
and she was told the list will not say when a kit colour runs out. (2) "100%": listed beads and
specialty items still count as missing until bought, and a project that is not a kit keeps KIT-004.

**What it changed.** Recorded as **KIT-008**, with the exception noted on KIT-004. It reached the
gallery's kitting marks, the chart page's Kitting Checklist, the shopping list, What's Next, Pattern
Dive's fabric list, and the pages for one storage place and one stitching app. The have and need figures
on a project's Supplies tab are what she recorded, and are left as they are. The ring beside an
unbought colour there still reads unfinished on a kit: put to her with the preview, and she said yes to
leaving it.

### 2026-12-25 · D-134 · Clicking a day closes the calendar — ruled at `/broken`

**What needed a ruling.** Every date box is the browser's own (`<input type="date">`), as in DesignOS.
Safari on a Mac changes the date when a day is clicked and leaves its calendar open until something
else is clicked; other browsers shut theirs. The spec never said which: a gap.

**Surfaced to Beth** by no one: she reported it and named the fix in the same message.

**Her ruling: "when I click a day in the calendar for date, it should select and close, not make me
click outside the calendar to close".**

**What it changed.** `DateInput` (`src/components/ui/date-input.tsx`) is the one date box, used by the
session form she named and, for the same reason, the chart form's Start, Finish and FFO dates. It acts
only in Safari on a Mac, and never on a typed date, which changes on every digit: other browsers close
their own, and an iPad's calendar changes the date as its month wheel turns. One case is out of reach:
Safari reports nothing when the day clicked is the one already chosen, so the calendar stays open.
How an empty box looks in Safari still waits for the design track (D-23).

### 2026-12-25 · D-133 · The supply search shades only the row the arrow keys are on — ruled at `/broken`

**What needed a ruling.** DesignOS shades the row under the mouse in the "add a supply" results
(`ProjectSuppliesTab.tsx`), and was drawn without arrow keys. The build added them and gave their row the
same shade, so two rows could look selected at once and only one was: a gap, not a departure from the
design.

**Surfaced to Beth** by no one: she reported it and named the fix in the same message.

**Her ruling: "can we make the mouse stop highlighting the supply search? It's hard to see if I've
selected it with my keyboard when the mouse is selecting it".**

**What it changed.** The results in `portal-autocomplete.tsx` have no hover shade; a click still picks a
row, and the pointer still turns to a hand. It covers this list alone: the other pick-lists move one
highlight between mouse and keys, and the Quick Add menu outlines the keys' row as well as shading it.

### 2026-12-25 · D-132 · Thirty-one plain faults become six items; the rest of the cleanup is its own session — ruled at `/cleanup`

**What needed a ruling.** 56 Open ledger rows had no plan, and three more had outlived the item that
owned them. 31 of these (29 of the 56, two of the three) had a fix needing no product choice up front.

**Surfaced to Beth** as: queue all of them, the missing chart pictures first through `/broken` and the
others as six small sessions with the lost cover at the front (recommended) · only the ones she would
notice, the rest accepted · go through them singly · skip.

**Her ruling: "Queue all of them, but I'd like to go through them in a separate session so we don't have
to compact. Please write them in simple, non-technical terms".**

**What it changed.** Items F-31 to F-36 (`build-plan.md`); the ledger's 2026-12-25 triage section says
which rows each holds. The questions still to ask are written out for her in `notes.md`, "The rest of the
2026-12-25 cleanup", as the queue's next `/cleanup`. "Them" can mean the 31 or
the questions, so that note opens with the six items in plain words too. Where the six sit in the queue is
its last question: until then they follow DS-1, F-15 and F-30, above the two dated rows and C-3. No test removal or on-screen
wording is approved by this ruling; each item asks for its own.

### 2026-12-25 · D-131 · What a box says when it refuses, no lower limits, a part number rounds up — ruled at F-27

**What needed a ruling.** F-27's brief leaves the wording and any cap to Beth. Refusals reached her in
the validation library's words ("Expected integer, received float"), and whole-number boxes had no
ceiling, so a number past the database's own failed with no box named.

**Surfaced to Beth** as four questions. ① Five drafts, the box's own name in front of each: "Color code is
too long. It can be up to 50 characters." · "Width is too big to save. The largest number it can hold is
2,147,483,647." · "Stitches must be a whole number." · "That file is empty, so there's nothing to upload.
Choose another." · "Start date doesn't look right. Check the year." ② Should any box stop lower than the
database's limit. ③ What the add row's Stitches and Need boxes do with a decimal: drop it
(recommended) · refuse it · round up. ④ Whether the tests named for the old wording may be renamed.

**Her rulings:** ① "Use these words (Recommended)". ② "No lower limits (Recommended)". ③ "Can't it allow
decimals? Maybe I don't need a whole skein? If that's too difficult, then it should always round up."
④ "Yes, rename them (Recommended)".

**What it changed.** The words and the one ceiling live in `validations/fields.ts`; the add row's stitch box
is named "Stitch count" in them, as the session form's already is. ③ A part skein cannot be saved
without changing a protected database column and every total built on it, so F-27 rounds up, in the add row
and in the supply list's Stitches and Need cells, which used to drop the part; Have still drops it, so the app never says she has more than she typed: put to her with the preview, "the have rounding down is fine". Decimals are a wish in `backlog.md`. ④ covers three renamed tests:
the wording under test is the new one, and none was dropped.

### 2026-12-24 · D-130 · The size table rounds both columns up — ruled at F-25

**What contradicted what.** On the Fabric tab's Size Reference table, Design Size rounded to the
nearest tenth of an inch and With Margins rounded up, so a pair could look like bad arithmetic: a
300-stitch side on 36 count read 8.3" and 14.4", and 8.3 + 6 is 14.3 (ledger row 2026-10-24).

**Surfaced to Beth** as: round both up, 8.4" and 14.4" (recommended: the columns then always differ by
exactly 6", a design size can read up to a tenth bigger than it is, and the size to buy does not
change) · keep both figures and add a line saying sizes with margins are rounded up.

**Her ruling: "Round both up (Recommended)".**

**What it changed.** Design Size goes through the same rounding as With Margins
(`fabric-requirements-tab.tsx`), and the two tests that pinned the old figures now hold the new ones.
The calculator is untouched.

### 2026-12-24 · D-129 · The test of the click-through's address lock is review-gated — ruled at W-17's close

**What contradicted what.** `e2e/` is review-gated (D-75), and it holds the rule for where the
click-through test's password may go. W-17 wrote the first tests of that rule. Vitest runs only
`src/`, so they sit in `src/__tests__/click-through-target.test.ts`, which was not on the list, while
the families ruled since gate a test with what it tests (D-71, D-110, D-127). Found by W-17's
layer-1 review.

**Surfaced to Beth** as: protect the test file too (recommended: the same answer she gave three
times, and it only matters when someone changes that file) · leave it, since the rule itself stays
protected either way.

**Her ruling: "Yes, protect the test file too".**

**What it changed.** One line in `.claude/hooks/review-gated-paths.txt` and its case in
`test-guards.sh`, in W-17's own PR (#283), which had not merged.

### 2026-12-24 · D-128 · The click-through test runs once per change, just before merging — ruled in a question about a Vercel email

**What needed a ruling.** Vercel emailed Beth that the app had nearly used its free allowance of Fluid
Active CPU, the time Vercel's computers spend working for the app. The Hobby plan includes 4 hours.
Vercel's docs (read 2026-12-24): over a limit, "you will have to wait until 30 days have passed before
you can use the feature again", and a paused Hobby team "won't resume automatically"; its visitors see a
503 error. So building work could take the live site down.

**What was measured.** Beth's screenshot of the Usage page, 2026-12-24: 3h 2m of 4h, on a chart of the
last 30 days. The tall days are the days the click-through test (W-6b) ran most: 44 runs on 2026-12-23
and 44 on 2026-12-24, each day just over 30 minutes. Those two days had 29 production deployments
(GitHub's deployment list), so about three runs for each change that went live. From 2026-12-18 to 22,
with nothing deployed, the bars are nearly flat, so Beth's own use hardly counts. Days here are UTC,
so work the journal dates to the evening of 2026-12-22 counts as the 23rd. **Inferred, not
confirmed:** that the test is the cause (the days match, and if it is all of it, a run costs about 40
seconds); and that the limit counts a rolling 30 days, in which case the first big days, 2026-12-05 and
06, leave about 2027-01-04. A session could not check either: on 2026-12-24 Vercel's connector refused
the usage query (`create_observability_query`: a paid plan is required) and had no billing record
(`list_billing_charges`: costs not found).

**Surfaced to Beth** as: the test runs once per change, just before merging, before F-25 (recommended;
about a third of the use, and the check is kept) · pause it until January (saves the most, and changes go
live without that check). Vercel's paid plan was named and not recommended.

**Her ruling: "yes, put it at the top of the queue".**

**What it changes.** W-17 is briefed and queued first, ahead of F-25, with its `/review` behind it. When
the test runs changes there, not here: until W-17 merges it still runs after every preview.

### 2026-12-24 · D-127 · The review-gated list names the storage folder, tests included — ruled at `/work-item F-13`

**What needed a ruling.** D-22 gates the R2 storage family, but the list held it by name: four files and
the `cover-` prefix, with D-125 and D-126 each adding a file by hand the day it appeared. F-13 moves the
six files into `src/lib/actions/storage/`, and changing `.claude/hooks/review-gated-paths.txt` is a
gate-config change (hard rule 6).

**Surfaced to Beth** at `/work-item F-13`, 2026-12-24, before anything moved, with the entries before and
after: protect the whole folder, code and tests (recommended) · the code only, its tests staying ungated ·
leave the list as it is.

**Her ruling: "Yes, protect the whole folder (Recommended)".**

**What it changed.** Five lines became `^src/lib/actions/storage/`; `src/lib/r2.ts` keeps its own. Nothing
gated before lost its gate. The family's tests, ungated until now, are gated with it, so a change to those
tests alone needs a `/review`.

### 2026-12-24 · D-126 · The image-storage file joins the review-gated list — ruled at `/work-item F-11b`

**What needed a ruling.** F-11b moved the code that shrinks and deletes a stored picture out of gated
`upload-actions.ts`, where any signed-in request could call it, into `image-storage.ts`, with the new
check of whose photo a session may record. The new file matched no pattern on
`.claude/hooks/review-gated-paths.txt`, and changing that list is a gate-config change (hard rule 6).

**Surfaced to Beth** at `/work-item F-11b`, 2026-12-24: add the file now (recommended) · leave it off until
F-13.

**Her ruling: "Yes, add it (Recommended)".**

**What it changed.** One line on the list, naming the file. F-13 replaces it with the family's folder.

### 2026-12-24 · D-125 · The new chart-file check joins the review-gated list — ruled at `/work-item F-11`

**What needed a ruling.** F-11 moved the code that checks and deletes stored chart files out of gated
`chart-file-actions.ts` into `chart-file-verification.ts`, which matched no pattern on
`.claude/hooks/review-gated-paths.txt`. Changing that list is a gate-config change (hard rule 6). Found
by the layer-1 checklist pass.

**Surfaced to Beth** at `/work-item F-11`, 2026-12-24: add the file now (recommended) · leave it until F-13.

**Her ruling: "Yes, add it (Recommended)".**

**What it changed.** One line on the list, naming the file. F-13 replaces it with the family's folder.

### 2026-12-24 · D-124 · A new chart carries at most 50 files, and F-11 is split — ruled at `/work-item F-11`

**What needed a ruling.** ① Nothing limited how many working copies one new chart could carry, and the
number is Beth's (F-11's trap ③). ② F-11 held two separable pieces, and splitting them adds a `/review`,
which stops for her word (protocol §2 step 3).

**Surfaced to Beth** at `/work-item F-11`, 2026-12-24. ① 50 (recommended: a long paper chart photographed
page by page) · 20 · 100. ② Split it, the session photos becoming F-11b (recommended) · keep it as one.

**Her ruling: "50 files (Recommended)" and "Split it (Recommended)".**

**What it changed.** `MAX_FILES_PER_NEW_CHART` in `validations/chart.ts`. It bounds one save of a new
chart, not a chart: more can be added from the chart's page. F-11b is briefed and queued after
`/review F-11`.

### 2026-12-24 · D-123 · A sign-in test's name stops saying the cookie key is shared — ruled at `/work-item F-9`

**What needed a ruling.** A test in `src/lib/auth.test.ts` was titled "ends a test-login session on the
live site, where the shared cookie key would carry it", untrue since previews got their own key
(D-74). The test-removal check reads a rename as a removal (D-71).

**Surfaced to Beth** at `/work-item F-9`, 2026-12-24, with both names: rename it (recommended) · leave
the name.

**Her ruling: "Yes, rename it (Recommended)"** — a test-removal approval (hard rule 2) for that title.

**What it changed.** It reads "ends a test-login session on the live site, the second lock behind the
separate cookie keys". What it checks is unchanged.

### 2026-12-24 · D-122 · Every test starts with clean stand-ins, as its own item — ruled at `/work-item F-24`

**What needed a ruling.** `vitest.config.ts` resets no mocks between tests, so an answer programmed in
one test can satisfy the next (A2-8; F-24's trap ⑤). Turning a reset on changes how every test runs.

**Surfaced to Beth** at `/work-item F-24`, 2026-12-24, with what it would change, tried on a copy (242
of 4,334 tests need their setup rewritten, in 14 files, one of them review-gated): yes, as its own
item (recommended) · no, leave it off · ask again at `/cleanup`.

**Her ruling: "Yes, as its own item (Recommended)".**

**What it changed.** F-30 is briefed and queued, with a `/review` after it. The one leak A2-8 found was
fixed in F-24 either way.

### 2026-12-23 · D-121 · The test tool moves to Vitest 5, not 4 — ruled at `/work-item M-3`

**What needed a ruling.** M-3 was briefed as Vitest 3 → 4.1.x, the smallest step that clears the
advisories, and M-4 left the choice of 5 to Beth for when the item opened.

**Surfaced to Beth** at `/work-item M-3`, 2026-12-23, with both versions tried in throwaway copies
(each passed all 4,334 tests and cleared the family's advisories): version 5 (recommended) ·
version 4.

**Her ruling: "Version 5 (Recommended)".**

**What it changed.** `vitest` and `@vitest/coverage-v8` are pinned at 5.1.2, and
`@testing-library/jest-dom` 8, which needs Vitest 5, becomes possible for M-6.

### 2026-12-23 · D-120 · `LocalStateAdapter` goes, and its test file with it — ruled at `/work-item F-29`

**What needed a ruling.** D-89 put the unused in-memory supply-table adapter in F-29's batch and left
the deletion of its tests to Beth's own word (hard rule 2). Nothing but its own test file used it; the
two adapters the app runs on keep theirs.

**Surfaced to Beth** at `/work-item F-29`, 2026-12-23: delete both (recommended) · keep both.

**Her ruling: "Yes, delete both (Recommended)".**

**What it changed.** `local-state-adapter.ts` and `local-state-adapter.test.ts` are deleted, and the
commit carries the `Test-Removal-Approved:` trailer.

### 2026-12-23 · D-119 · Names differing only in capitals are the same name; the fabric lists are right as they stand — ruled at `/work-item P9d`

**What needed a ruling.** P9d makes the database refuse a second storage location or stitching app
with a name already used, and any fabric value off the app's lists. ① Whether "Bin 1" and "bin 1" are
one name was hers to say (trap ④). ② The three lists in `src/types/fabric.ts` had no source: the plan
(§4.4) names some of the types and ends in "etc.", and names "black" as a colour type where the app
has "Dark" (trap ②).

**Surfaced to Beth** at `/work-item P9d`, 2026-12-23, the lists in full: same name, capitals ignored
(recommended) · different names. And: all three are right · something should change · don't lock the
lists yet.

**Her rulings: ① "Yes, same name (Recommended)" · ② "Yes, all three are right".**

**What it changed.** The uniqueness is an index on the name in lower case, not the `@@unique` the
brief named, which would have let both through. The lists are recorded as **FAB-010** and held by
checks in the database; a new value needs a migration, and a test fails until it has one.

### 2026-12-23 · D-118 · P9c is split in two, and the unused years query goes with its five tests — ruled at `/work-item P9c`

**What needed a ruling.** ① P9c's brief held two jobs that do not depend on each other: the Stats
page's queries, and a database migration that can fail on real data. Splitting adds a `/review` the
item as briefed would not have needed, so it was Beth's to say (protocol §2, size check). ② D-89 ruled
`getAvailableYears` deleted; it did not rule on its test (hard rule 2). Its five tests check nothing
else, and `getFirstSessionYear`, which the page uses, has its own.

**Surfaced to Beth** at `/work-item P9c`, 2026-12-23: split it, this session the Stats calculations
only (recommended) · keep it as one, with a Neon reset partway. And: delete the five tests with the
unused code (recommended) · keep both.

**Her rulings: ① "Yes, split it (Recommended)" · ② "Yes, delete them (Recommended)".**

**What it changed.** P9c's brief is cut to the stats queries; **P9d** is briefed and queued after
`/review P9c`. The five titles of `available-years.test.ts` are gone with the file.

### 2026-12-23 · D-117 · A thread whose need is unknown counts for nothing in the kitting percentage until the need is known — ruled at `/work-item F-18`

**What needed a ruling.** KIT-005 counts a part-bought line in proportion, and a line whose need is
unknown (THR-011) has no proportion. D-40 ④ had ruled it not in hand, so never 100%, and left how much
it counts for to F-18 (trap ③c). Until now it was left out of the sum and the figure was held at 99.

**Surfaced to Beth** at `/work-item F-18`, 2026-12-23, with one example (the fabric, three threads fully
bought, one unknown thread with 2 skeins bought): nothing until it's known, 80% (recommended) · half
once some is bought, 90% · leave it out and stop at 99%.

**Her ruling: "Nothing until it's known (Recommended)".**

**What it changed.** Recorded as **KIT-007** and built in F-18; the 99% hold for an unknown need is gone.
**Four tests pinned the old formula by title and were replaced:** the quantity sum (KIT-005, D-36), the
two "caps at 99%" cases and the "percentage below the cap" case (this ruling). One figure in a kept test
moved on D-89's word, "Fully kitted" and 100% only when nothing is missing: 19,999 of 20,000 stitches now
reads 99%.

### 2026-12-23 · D-116 · The edges of the daily average and the month comparison, and where the stats buttons stop — ruled at `/work-item F-17b`

**What needed a ruling.** Q-010's three edges and the buttons' stop, all left open by F-17b's brief,
and one found on reading the code: the finished project's average divided every stitch, the starting
count included, while the finish-date estimate divides logged sessions only. Q-010 also had a fact
wrong: the stitch-rate card shows an arrow, never "+100%", and already shows none when the earlier
30 days have no timed session.

**Surfaced to Beth** at `/work-item F-17b`, 2026-12-23, five questions, each with the recommended
option named first below. ① A finished project's stretch ends at its finish
date ("If there is no finish date, or you logged a session after it, the last session's day is used
instead", in the option's own words) · today. ② Against a
shorter last month: all of it · stop both at the 28th. ③ The buttons stop where her stitching is
(back at the first year with a session, forward at the current year and month) · at 2020 and 2100.
④ A starting count is left out of the average · included. ⑤ No arrow with no earlier rate · an up
arrow.

**Her rulings.** ① **"Its finish date (Recommended)".** ② **"All of last month (Recommended)".**
③ **"Where your stitching is (Recommended)".** ④ **"Logged sessions only (Recommended)".**
⑤ **"No arrow (Recommended)".**

**What it changed.** ① ② ④ ⑤ are **SES-007**, **SES-009**, **SES-008** and **SES-010**, and Q-010 is
struck. All five are built in F-17b. Two tests pinned the old rules by title and were replaced: the
average by days stitched (SES-004), and last month's window on month boundaries (SES-005).

_At the preview, the same day: the buttons cannot go back past 2020, the first year the stats accept,
even if a session is older. Asked whether she has any: **"No, 2020 is fine (Recommended)"**. The preview:
**"Looks right"**._

### 2026-12-23 · D-115 · A worked-out total reads "(approx.)" everywhere; a session dated ahead of Edmonton counts in "stitches today" when Edmonton reaches the date — ruled at F-17's preview

**What needed a ruling.** ① On the preview Beth saw one total labelled two ways: "(approx.)" on the
gallery, "~" and "(est.)" on the project's page. ② SES-002 lets a session logged ahead of Edmonton
carry tomorrow's date there, while the stats clock stays on Edmonton's.

**Surfaced to Beth** at `/work-item F-17`, 2026-12-23. ① was hers. ② Leave it: the dashboard reads
that session as "Today", and "stitches today" counts it once Edmonton reaches the date (recommended) ·
count it straight away, as its own small change.

**Her rulings.** ① **"I prefer approx. be everywhere?"** ② **"Yes, that's fine (Recommended)".**

**What it changed.** ① F-17 labels the project page's two counts "(approx.)" as the gallery does, and
drops the "~" beside them. ② Nothing: it stays as built.

### 2026-12-23 · D-114 · F-17 is split in two, and the 88 stored width × height counts are blanked — ruled at `/work-item F-17`

**What needed a ruling.** ① F-17's size check found two separable jobs, but both touch the gated stats
queries, so splitting adds a `/review` (protocol §2 step 3 stops for that). ② D-82 left the stored
width × height copies as a data question that opens with a count. Read with Beth's leave from the
`preview` copy, 2026-12-23: of 247 charts, 88 hold width × height as their count and are marked
approximate; 3 equal width × height unmarked (Blue Violet Geometric Bookmark, Galactic Cat, Geometric
Ornament); 14 are marked approximate with a count of their own; none is blank.

**Surfaced to Beth** at `/work-item F-17`, 2026-12-23. ① Split, at the cost of one more review
(recommended) · keep it as one. ② Blank the 88, so every total reads the same, labelled approximate,
and follows a corrected width or height (recommended) · leave them. She was told the limit: a true
full-coverage count among the 88 cannot be told apart, and would need retyping to read as exact.

**Her rulings.** ① **"Split it (Recommended)".** ② **"Blank them (Recommended)".**

**What it changed.** F-17 is the calendar, the session date and the one total; **F-17b** is the daily
average, the month comparison and the stats buttons, queued after `/review F-17`. F-17's migration
(`20261223180000_blank_worked_out_stitch_counts`) blanks a count only where it is marked approximate
and equals width × height; the 3 and the 14 are untouched.

### 2026-12-22 · D-113 · A project's own count: a linked fabric wins and the saved count waits; Pattern Dive lists its count first — ruled at `/work-item F-20`

**What needed a ruling.** F-20's brief opened with the question D-79 left for it: when a project
has a saved count and a fabric with a different count is linked, which count works out the thread
needs, and what becomes of the saved one. D-79 recorded "a linked fabric's count wins, as today"
only as a proposal. In the same breath: whether the saved count also sizes the fabric she needs on
Pattern Dive, whose fabric requirements read only a linked fabric's count today.

**Surfaced to Beth** at `/work-item F-20`, 2026-12-22, as two questions. ① With a saved 18 and a
28ct fabric linked: the fabric wins and 18 is kept for when the fabric is unlinked, the COUNT box
showing 28 and not typed in while it is linked (recommended) · the fabric wins and 28 replaces 18 ·
the fabric wins and 18 is cleared, back to 14 on unlinking · her count wins over the fabric's.
② Pattern Dive, for a project with a saved count and no fabric: size it at the saved count and
offer only pieces of that count (recommended) · leave it as it is.

**Her rulings.** ① **"Fabric wins, 18 kept (Recommended)".** ② In her own words: **"18 count should
be prioritized at the top of the list, but all possible sizes that would fit based on their counts
should be available."** Asked next whether the project's size should then show at 18, she pointed
out that Pattern Dive already shows the size a project needs at every count in its table
(FAB-008's ten): **"I thought there was a fabric sizes table to see what size the fabric would need
at all the major/pre-selected counts?"** It does, so that table stays as it is.

**What it changed.** F-20 builds ①: a project keeps its own count (`Project.plannedFabricCount`),
used while no fabric is linked; a linked fabric's count is used while it is linked and the COUNT
box shows it without taking typing; unlinking brings the saved count back, or 14 with none.
② is split off as **F-20b**, briefed in the build plan and queued after `/review F-20`: for a
project with no fabric and a saved count, the spare pieces of that count that fit come first, and
every other spare piece that fits at its own count follows; the size table is unchanged.

### 2026-12-16 · D-112 · The brand form's three opening questions: a quick-add picker, needs reworked when a line changes, a cut box — ruled at `/work-item F-16b`

**What needed a ruling.** F-16b's brief opened with three questions: ① whether quick-add on a
project's Supplies tab gets a brand-and-line picker, since a quick-added thread lands in "Custom
(Thread)" and reads unknown (F-16a); ② whether saving a line's length, strands or cut reworks the
needs already worked out on that line (trap ④, the `/work-item F-16` session's reading of D-40 ③,
not yet her word); ③ whether the form shows the line's cut (`cutLengthInches`, F-19), without which
a line with a length and strands still reads unknown.

**Surfaced to Beth** in three questions. ① "Add the picker (Recommended)", starting on "Custom
(Thread)" so nothing changes unless she picks · "Leave quick-add as it is". ② "Rework them
(Recommended)": every worked-out need on that line recalculated at once, clearing a length turning
them back to Unknown, as a fabric change behaves; typed needs untouched · "Leave saved needs alone".
③ "Show a cut box (Recommended)", blank until she fills it · "Don't show it".

**Her rulings:** ① **"Add the picker"**. ② **"Rework them"**. ③ **"Show a cut box"**.

**What it changed.** The session split the item (protocol §2 step 3): **F-16b** builds the lines on
the brand form with ② and ③; **F-16c**, queued after it, builds choosing a line when a thread is
added, with ①'s picker, and carries the brief's D-89 ledger row. ② is built from `threadNeed`,
never a second copy of the sum, and never moves a need marked as typed (F-16a's rule).

### 2026-12-15 · D-111 · A bead's mark takes a note, as a thread's does; `preview` is not reset for C-2b's migration — ruled at `/work-item C-2b`

**What needed a ruling.** ① C-2b's brief opened with a question: does a bead take a free-text note
beside the discontinued mark, as a thread's `substituteNote` does? Mill Hill names no substitutes,
so the 22 would start with none. ② Its trap ③ asked for `preview` to be reset from production
before the preview build, since the migration writes data at deploy. The rehearsal on the embedded
Postgres showed exactly the 22 marked, nothing else changed, a second run changing nothing, and
nothing that can fail on existing rows, the one reason `docs/INTEGRATIONS.md` (Migrations) gives
for a reset; `preview` already holds the 540 beads from C-2's preview.

**Surfaced to Beth** in two questions. ① "Mark and note (Recommended)" · "Mark only". ② "Skip the
reset (Recommended)" · "Do the reset".

**Her rulings:** ① **"Mark and note"**: `Bead` gains `discontinued` and `substituteNote`, as
`Thread` has, so the screens and her tick box read the same for both; the 22 get no note. ②
**"Skip the reset"**: the session reads the preview build's log for the migration and the loader's
line instead. **What it changed:** C-2b's schema and migration carry both columns; the brief's
trap ③ is met by the rehearsal and the log read, not a reset.

### 2026-12-15 · D-110 · The build check joins the gate, gated with the place test; deploys left alone; the checklist names the place — ruled at `/work-item W-16`

**What needed a ruling.** W-16's brief opens with a gate change (hard rule 6) and three questions
beside it (its traps ①, ③, ⑤): **(a)** a new step after `build` in `npm run gate` that fails when
the finished build holds no proxy (D-109 ②'s queued B); **(b)** whether the step's files, and
`src/__tests__/proxy-location.test.ts` (until now the one thing holding the file's place, loosenable
on layer 1 alone), join the review-gated list; **(c)** whether Vercel's `build:deploy` runs it too;
**(d)** `docs/process/security-checklist.md` §2 says `proxy.ts` with no folder and nothing about
its place.

**Surfaced to Beth** in four questions: "Yes, add it (Recommended)" · "No, leave the gate as it
is"; "Yes, protect both (Recommended)" · "Protect the new check only" · "Protect neither"; "No, the
gate only (Recommended)" (CI builds the same commit and runs the check before any merge, and a
faulty check would stop live deploys rather than one PR) · "Yes, live deploys too"; "Yes, update it
(Recommended)" · "No, leave it".

**Her rulings: "Yes, add it"**, **"Yes, protect both"**, **"No, the gate only"** and **"Yes,
update it"**. **What it changed:** `check:proxy` runs after `build` in `npm run gate`, and as a CI
step of its own after the gate, so dropping it from the ungated `gate` line cannot stop CI running
it (D-62's reasoning, which "protect both" adopts); the check's script, its logic and the logic's
test, and `src/__tests__/proxy-location.test.ts`, join `.claude/hooks/review-gated-paths.txt`;
`build:deploy` is untouched; the checklist's §2 names `src/proxy.ts`, its place, and the check.

### 2026-12-15 · D-109 · The fence file moves to `src/`, its protected line with it; the build check is queued — ruled at `/broken`

**What needed a ruling.** The outer sign-in fence (`proxy.ts`) sat at the repo root; Next 16 reads
it only beside the `app` folder, here `src/`, so it never ran (maintenance ledger, 2026-12-15).
Reproduced at `/broken`: `next build` printed no Proxy line; with the file at `src/proxy.ts` it
prints `ƒ Proxy (Middleware)` and `.next/server/functions-config-manifest.json` holds
`/_middleware` (a Node-runtime proxy is recorded there, not in `middleware-manifest.json`, which is
empty either way). Two decisions: **(a)** the review-gated list names `^proxy\.ts$`, and moving the
line is a change to the protected list (hard rule 6); **(b)** which guard keeps it from recurring.

**Surfaced to Beth** in two questions: "Yes, move it (Recommended)" · "No, leave it"; and "A now, B
queued (Recommended)" (A: a test that fails when the file is not where Next's docs say; B: a new
gate step reading each build for the proxy) · "A and B now" · "A only".

**Her rulings: "Yes, move it"** and **"A now, B queued"**. **What it changed:** `^proxy\.ts$`
became `^src/proxy\.ts$`; `src/__tests__/proxy-location.test.ts` holds the file's place; the build
check (B) is its own queued item, a gate change for Beth to rule on when it comes up.

### 2026-12-15 · D-108 · Vercel's connector keeps every tool, and `.mcp.json` is review-gated — ruled at `/work-item W-15`

**What needed a ruling.** W-15's brief opens with one question in two parts (trap ①). **(a)**
Vercel's connector carries Beth's account's whole reach (D-106): besides the log readers, it can
deploy, cancel, change settings and domains, add or edit variables, and return decrypted values
(`get_project_env`, `get_shared_env_var`, `filter_project_envs` with its `decrypt` switch). Claude
Code's `permissions.deny` can block those by name (`mcp__vercel__<tool>`), though not by argument (a
settings file skips any `mcp__` rule with parentheses, code.claude.com/docs/en/permissions, read
2026-12-15). **(b)** The new `.mcp.json` decides which outside service every session reaches, and
adding it to `.claude/hooks/review-gated-paths.txt` is a change to the protected list (hard rule 6).

**Surfaced to Beth** in two questions: "Block them (Recommended)" (reading logs is all a session can
do; a tool Vercel adds later is not blocked until named) · "Leave everything on" (D-106 accepts it);
and "Yes, gate it (Recommended)" · "No, leave it ungated".

**Her rulings: "Leave everything on"** and **"Yes, gate it"**. **What it changed:** no deny list;
`.claude/settings.json` is untouched. D-37's line holds by practice alone: no session calls a
decrypted-value reader or a changing tool unasked, which CLAUDE.md (Stack facts) states, with the
detail in `docs/INTEGRATIONS.md` (Monitoring & Observability). `^\.mcp\.json$` joins the review-gated list, so W-15 is gated by that line, and `/review W-15`
merges it.

### 2026-12-14 · D-107 · Mill Hill's 2026 sheet: Glow in the Dark is a thirteenth type, the 22 dropped beads load, and beads get a mark — ruled at `/work-item C-2`

**What needed a ruling.** C-2's first act was to look for a Mill Hill sheet newer than 2010. Wichelt
serves one (`https://www.wichelt.com/freegraphs/bead_inventory.pdf`, "updated 2026", made
2026-06-18), and it differs from the 2010 sheet the plan knew in two ways the brief had no answer
for. ① A heading BEAD-001 does not have, "Glow in the Dark Beads", over six beads (02700,
02721–02724, 02799): the brief made any heading that reads differently a stop-and-ask. ② 22 beads
on the 2010 sheet are not on the 2026 one (02044 Allspice, 03040 Flat Black and the rest; the
fixtures README lists them), probably no longer made, and the app has no discontinued mark for
beads (D-51 made one for threads only, since no source then said any bead was gone).

**Surfaced to Beth** in two questions. ① "Own type (Recommended)" · "Under Glass Seed" · "Leave them
out". ② "Load them, unmarked (Recommended)" · "2026 sheet only". Her answer to ② was "We should
build a discontinued for beads too.", so a third question placed it: "Mark first, then the 22
(Recommended)" (518 beads now, the 22 arriving marked with the mark) · "All 540 now, marked later".

**Her rulings:** ① **"Own type"**, recorded as BEAD-003 in `docs/domain/beads.md`; ② **a
discontinued mark for beads**, and **"All 540 now, marked later"**. **What it changed:** C-2 loads
all 540 beads, the 22 unmarked, from the 2026 sheet and, for the 22, the 2010 one. A new gated item,
**C-2b**, builds the bead mark and marks the 22, briefed in `docs/process/build-plan.md` and queued
after C-2 with its `/review` row.

### 2026-12-13 · D-106 · Claude connects to Vercel directly, which amends D-16 — ruled at `/tweak`

**What needed a ruling.** Beth asked during C-1j: "Can I connect you to vercel so you can check
these for yourself?" (the build-log screenshot after every merge that migrates production;
backlog row "Seeing a production migration run without a screenshot"). D-16 says Claude never
holds credentials to the live site, and D-37 gives sessions the preview copy's database key, never
production's. Vercel's docs, read at the tweak (vercel.com/docs/agent-resources/vercel-mcp, its
Deployments, Environment Variables, Observability and Projects tool pages, and the access-tokens
page dated 2026-11-14), offer no read-only way in. Its official connector (MCP, OAuth sign-in)
"grants the AI system you're using the same access as your Vercel user account": besides
`get_deployment_build_logs` and `get_runtime_logs`, it can deploy, cancel a deployment, change
project settings and deployment protection, add and edit environment variables, and return their
decrypted values (`get_project_env`), production's database password among them. A Vercel access
token can be limited to one project, but every level reads and writes.

**Surfaced to Beth** in one question: "Robot reads, Claude never holds key (Recommended)" — a
project-scoped Vercel key kept in GitHub's secret store; after each live deploy a GitHub job
fetches the build log and prints only the migration lines; D-16 unchanged; one gated item and
about five minutes of dashboard steps · "Connect Claude to Vercel directly" — Vercel's connector,
one sign-in, Claude reads any build or error log but gets her account's powers, including the live
database password; overturns D-16 · "Keep sending screenshots". A second question placed it:
"Queue it right after C-2 (Recommended)" · "Next, ahead of C-2" · "Later".

**Her ruling: "Connect Claude to Vercel directly"**, and **"Queue it right after C-2
(Recommended)"**. **What it changed:** D-16 is amended for Vercel only: a session may reach
Beth's Vercel account through the official connector, with her account's reach. Cloudflare keys
stay with her. D-37's line holds in intent (no session asks for production's database key), but
the connector can read it, so the item opens by asking whether to block the connector's changing
tools and its decrypted-value readers in `.claude/settings.json` (recommended). Queued as **W-15**,
briefed in `docs/process/build-plan.md`, second in the queue.

### 2026-12-13 · D-105 · The ten pack-only Light Effects colours stay unmarked, though one list calls them gone — ruled at `/work-item C-1j`

**What contradicted what.** C-1j's brief leaves the ten Light Effects colours sold only in packs
unmarked because "no source says they are gone" (D-104, the planning session's call). The build's
re-fetch (trap ⑤) found that one does: Lord Libidan's "What Happened To DMC Light Effect
Threads?" (`https://lordlibidan.com/what-happened-to-dmc-light-effect-threads/`, last modified
2025-04-18) lists all ten (E985, E987, E995, E1010, E1020, E1024, E1026, E1040, E1050, E1055)
under "Discontinued Threads". No other list does, and DMC's live Tropical Glow pack page still sells
six of them.

**Surfaced to Beth** in one question, the session's rule that a mark only one list gives is not
used (as with E3821) set out: "All ten unmarked (Recommended)" — as the brief says, the README
records what Lord Libidan says, she ticks Discontinued herself on any she cannot buy · "Mark the
old four only" — E1010, E1020, E1040 and E1050, which no DMC page sells today · "Mark all ten".

**Her ruling: "All ten unmarked (Recommended)".** C-1j builds as briefed; the fixture README
records the claim. In the same session she approved downloading DMC's archived pages from the
Internet Archive, which the fetch tool refuses, as at C-1h.

### 2026-12-13 · D-104 · DMC's other threads: which she uses, Light Effects as its own line, the old

numbers, how much goes in, the 24 Color Variations, Sirithre's swaps, permission, and three reworded
checks — ruled during `/plan-feature DMC's other threads`

**What needed a ruling.** D-51 ④ sent DMC's variegated, Variations and Light Effects threads to a
planning session of their own, "because facts from her are needed first". The facts are now
THR-019 to THR-021 (PR #237): she stitches with, owns or sees in her charts all three; variegated
and Color Variations behave as ordinary DMC floss; Light Effects is the same 8 m six-strand skein
cut to about 15 inches. The reading turned up four things the queue row did not know. **None of
the three is in the app at all**, current colours included, so "the discontinued ones" was the
smaller half of the job. **The cut is a property of the line**, so her 15 inches needs a second
DMC line, and a brand with several lines refuses a hand-added thread until F-16b. **DMC and the
stitchers disagree**: DMC's own 2021 list names all 60 Color Variations and 18 variegated colours,
while Sirithre, Studio Koekoek and Lord Libidan call 24 of those Variations discontinued (between
2013 and 2015) and Lord Libidan dates every variegated colour's end to 1996 (127's to 2013).
**DMC's website terms** say its colour cards may not be reproduced without written consent, "in particular in case of conversion
cards", and the repository is public.

**Surfaced to Beth** in eight questions, one at a time, option labels as she saw them. (The three
fact questions are quoted in THR-019 to THR-021.)

1. **Which threads** (tick all): "Variegated floss" · "Color Variations" · "Light Effects" · "None
   of them".
2. **How Light Effects is filed:** "Own line, now (Recommended)" — its own DMC line with her
   15-inch cut, built straight after the variegated and Color Variations colours, hand-typing a new
   DMC colour in the full form paused until the brand form · "Own line, after the brand form" ·
   "In the ordinary DMC list" — counted with the 24-inch cut, "roughly one skein in eight"
   under-counted. She
   was shown the label "DMC · Light Effects · E3821" and told quick-add is not affected.
3. **The old 52xx numbers:** "Yes, add the old numbers" · "No, E-numbers only" · "Not sure, add
   them anyway".
4. **How much goes in:** "Everything (Recommended)" — DMC's lists plus the older colours the
   stitchers' lists name, the gone ones marked, about 167 entries, no swatches · "Only what DMC
   lists" · "Only the discontinued ones".
5. **The 24 Color Variations:** "Not marked (Recommended)" — all 60 as ordinary colours, because
   DMC's own latest list names them; she ticks Discontinued herself on any she cannot buy · "Marked
   Discontinued" · "I know the answer".
6. **Swaps for the twelve older Light Effects blends:** "Show them, named as Sirithre's
   (Recommended)" · "Mark only, no suggestion".
7. **Permission:** "Go ahead (Recommended)" — the notes beside the list record where each came from
   and quote DMC's terms · "Hold until I've thought about it". She was told the session is not a
   lawyer, that the code is public, and that the 511 ordinary colours are in the same position.
8. **Three checks reworded** (asked after layer-1 review found them): three tests of DMC's list are
   worded for today's 511 colours and 23 marks, and ④ makes them 609 and 43. "Yes, reword them
   (Recommended)" — updated to the new figures, her approval recorded, the build does not stop ·
   "Ask me again at build time".

**Her rulings:** ① **all three ticked** (THR-019). ② **"Own line, now (Recommended)".** ③ **"Not
sure, add them anyway".** ④ **"Everything (Recommended)".** ⑤ **"Not marked (Recommended)".**
⑥ **"Show them, named as Sirithre's (Recommended)".** ⑦ **"Go ahead (Recommended)".** ⑧ **"Yes,
reword them (Recommended)"** — a test-removal approval (hard rule 2) for the three titles C-1h's
trap ⑦ names in `src/__tests__/fixtures/dmc-threads.test.ts`, and no others.

**What it changed.** Three items in `build-plan.md`, Stage C, queued ahead of C-2 as D-51 ④ placed
them: **C-1h** (98 variegated and Color Variations colours into DMC's unnamed line, data), **C-1i**
(the "Light Effects" line: 8 m, six strands, 15 inches; a migration and the seed, gated, with
`/review C-1i`) and **C-1j** (69 Light Effects colours in a fixture file of their own, data). F-16b's
brief notes that DMC is its first brand with a named and an unnamed line, and that the pause on
hand-typed DMC colours lifts there. The backlog row is closed.

**Two things the session told her that were not exact.** Question 6 said Sirithre suggests a
Kreinik colour for "10 of the 12"; the page gives one for **11**, and one of those (E140's, Kreinik
033L) is a colour Kreinik's own chart has since dropped. Question 4's "about 20 older variegated
colours" is 20 exactly. Both were put right in the closing message; neither changes a ruling.

**The session's calls, not hers, open to her on the previews.** The 18 variegated colours DMC's
2021 list names are unmarked, on the same reasoning as ⑤. A number only one stitchers' list names
stays out (49; 5291; E170, E305, E3868, E3870), and Lord Libidan's discontinued mark on E3821 is
not used, since DMC lists it. Variegated names carry "Variegated" first, as DMC's list prints its
eighteen. Five Color Variations take the name DMC's live pages print over the 2021 list's. The ten
pack-only Light Effects colours are unmarked: no source says they are gone. Light Effects has a
fixture file of its own. DMC's breakdown list names variegated 93, not its numerical list ("Med
Blue"). 127 loses Sirithre's "(Limited Edition)". E940, which DMC's list leaves unnamed, is called
"Glow-in-the-Dark" after its family heading. E1020 and E1050 carry the E that one archived DMC page
omits. The disputed names of six older blends are a stop-and-ask in C-1j, not settled here. **None
of this is a domain fact:** the lists stay cited sources in `build-plan.md`
and the fixtures' README.

### 2026-12-13 · D-103 · Beth's hand-entered 3884 joins DMC's, in a follow-up — ruled at `/work-item C-1d`

**What needed a ruling.** On C-1d's preview (reset from production), Beth's search for 3884 found
two: DMC's new one, marked, and one she had entered herself under "Custom (Thread)", "Medium Light
Pewter" with a grey swatch. The loader matches codes within a line, so it added DMC's beside hers,
as it would have with 3887 before D-45 moved that one under DMC.

**Surfaced to Beth** in one question: "Merge now, fix next (Recommended)" — C-1d merges as built,
and a small gated follow-up moves her 3884's project lines onto DMC's and removes the duplicate, as
3887 was fixed · "Fix it in this change" — the migration added here, C-1d then needing `/review`
and another reset · "I'll tidy it myself" — deleting hers also takes it off any project.

**Her ruling: "Merge now, fix next (Recommended)".** C-1d merges; **C-1g** is briefed in
`build-plan.md` and queued next, with `/review C-1g` after it.

### 2026-12-13 · D-102 · DMC 3890 and 3891 keep Lord Libidan's names, the same as their swaps' — ruled at `/work-item C-1d`

**What needed a ruling.** D-51 left the two turquoises' names open to Beth on the preview: the
2013 review leaves them unnamed, so C-1d took Lord Libidan's, "Light Bright Turquoise" and "Dark
Bright Turquoise". Layer-1 review of PR #235 found those are exactly the names of 3846 and 3844,
their newer swaps, the same repeat the fixtures README gives as the reason for not using the newer
list's names elsewhere. Her 3887 "Very Dark Lavender" repeats 208's name the same way.

**Surfaced to Beth** in one question: "Keep the names (Recommended)" — the only names any source
gives, each pair told apart by the number and the Discontinued mark, renameable in the app · "I'll
name them".

**Her ruling: "Keep the names (Recommended)".** Nothing changed in the fixture; the README records
the three repeats. Six older pairs that share a name went to the maintenance ledger (2026-12-13).

### 2026-12-12 · D-101 · C-1c's four answers: a stored list mark, 868 out, 967 in, zeros count — ruled at `/work-item C-1c`

**What needed a ruling.** C-1c's trap ①: nothing in the schema tells a catalogue colour from one
Beth entered, so the lock D-85 asks for had nothing to read, and a new field's shape goes to Beth.
Trap ②: Kreinik's chart text holds `1`, `01` and `001`, and `5`, `05` and `005`, so a match that
drops leading zeros might join two colours (a collision is a stop-and-ask). D-85 ④ put 868 and 967
to her one at a time.

**Surfaced to Beth** as four questions: a stored yes/no "from the list" mark the loader sets
(recommended) or checking the list files each time · remove 868 (recommended) or keep it · 967's
swatch for a fresh database: none (recommended) or leave 967 out · zeros count (recommended) or are
ignored.

**Her rulings: "Add a stored mark (Recommended)" · "Remove 868 (Recommended)" · for 967, her own
answer: "Hex code #FFDED5" · "Zeros count (Recommended)".**

**What it changed.** `Thread` and `Bead` gain `fromCatalogue` (migration
`20261212220000_catalogue_mark`), set by the loader on every row a fixture names. 868 leaves
`dmc-threads.json`, and migration `20261212220100_remove_dmc_868` deletes the row where no project
line uses it. 967 Very Light Apricot joins the fixture with `#FFDED5` and no family, matched to her
hand-entered row. The match ignores case and spaces only. **Test change (hard rule 2):** "leaves
868 unmarked" in `src/__tests__/fixtures/dmc-threads.test.ts` pinned 868's presence, which this
ruling ends; it becomes "leaves out 868, which DMC says never existed", approved by this row.
**The split (D-64, D-91 ②, no ruling needed):** the lock on screen and in `updateThread` (D-85 ①)
and the two delete dialogs (⑤) are item **C-1f**, ungated, queued after `/review C-1c`.

### 2026-12-12 · D-100 · the context meter, where a session's tokens go, and the item-brief lookup — ruled at Beth's context check

**What needed a ruling.** Beth reported sessions using "consistently more than 500k tokens", twice
her other projects, and asked whether the statusline meter was right and what to build. Measured
from the session transcripts (68 sessions here; the horse database's 77 and toplinesim's 533 beside
them): the live context here never passed **289k**, usually peaks at **163k**, and starts at
**52k** before any work. Her meter labelled Claude Code's `used_percentage` "(1M)", but since Claude
Code 2.1.336 that figure is a share of the **auto-compact window (~400k)**, so it read about 2.5×
high. Per session this project is 5.9M tokens processed plus 1.7M in review subagents, against
6.9M and 5.5M elsewhere: 10–30% more, not twice. Context growth over the last 20 sessions: 39% the
assistant's own output and thinking, 32% shell output (mostly reading documents piecemeal, then
searches, then diffs), 13% file reads (about 80% of them process documents, not app code:
`build-plan.md` at 276 KB is searched every session, `session-protocol.md` re-read in 12 of 20).

**Surfaced to Beth** as three questions: fix the meter (recommended) or leave it · which tools to
build (the item-brief lookup recommended; CI rules loaded on demand; diffs to a file) · effort level:
keep it for now (recommended), trial `high` in this project, or lower it everywhere.

**Her rulings:** "Yes, fix it (Recommended)" · "Item brief lookup (Recommended)" alone · "Trial
'high' in this project".

**What it changed.** The meter (`~/.claude/statusline-lifeos.sh`, outside the repo) now shows real
tokens and the percentage of the compact window ("212k · 53% of compact"). The effort trial needed
no change: the "xhigh" key in Beth's user settings is ignored for Opus 5.5, whose effort comes from
`modelSettings`, already `high` (and `CLAUDE_EFFORT=high` in the environment). The 39% is at `high`. Beth was told at this session's close that her effort choice changed nothing; the trial is simply the standing setting.
Item W-14, the item-brief lookup, is briefed and queued first. The two tools she did not pick are
not queued.

### 2026-12-11 · D-99 · the specialty hint shows no example, and its test is renamed — ruled during C-1a

**What needed a ruling.** C-1a removes the specialty create dialog's "e.g. Kreinik Braid" example,
stale since Kreinik became a thread (D-40). Its code box beside it read "e.g. 002HL (optional)", a
Kreinik code and stale the same way. No source says what Beth does record as a specialty item, so a
replacement example would have been invented. The test "SPECIALTY name placeholder is 'e.g. Kreinik
Braid'" (`src/components/features/supply-table/inline-create-dialog.test.tsx`) quotes the old words
in its title, and the test-removal check reads a rename as a removal (D-71).

**Surfaced to Beth** as one question: no example, the code box reading "Optional", and the test
renamed (recommended) · her own example, typed by her, and the test renamed.

**Her ruling: "No example, rename check (Recommended)".**

**What it changed.** The Product Name box has no placeholder and the Product Code box reads
"Optional". The test becomes "SPECIALTY name box shows no example, and its code box says
'Optional'"; the trailer commit on C-1a's PR quotes her words.

### 2026-12-10 · D-98 · auto-merge, and a gated merge that names its reviewed commit — ruled during W-10b

**What needed a ruling.** W-10b's layer-1 review (`/code-review high`) found that D-97 ②'s record
naming the head commit is checked when the merge is asked for, not when it happens. `gh pr merge
--auto` passes the fence and leaves GitHub to merge later, so a commit pushed after it would merge
unreviewed; a plain merge has the same gap for the seconds between check and merge. Refusing either
is a new refusal (hard rule 6).

**Surfaced to Beth** as one question: close both, refusing `--auto` everywhere and making a gated
merge name the reviewed commit with `--match-head-commit`, so GitHub itself refuses if the head moved
(recommended; nothing here auto-merges, because merging deploys) · refuse `--auto` only · log it for
`/cleanup`.

**Her ruling: "Close both (Recommended)".**

**What it changed.** The guard refuses `gh pr merge --auto` on any PR, and the review fence refuses a
review-gated PR's merge unless it carries `--match-head-commit` naming the commit its layer-3 record
names. Protocol §5, the `/review` door and `git-workflow.md` give the merge command with the flag.

### 2026-12-10 · D-97 · W-10's gate changes, its split, and auto mode's description — ruled as W-10 opened

**What needed a ruling.** W-10 (the fence's slivers, D-89) opens by asking Beth's word on each gate
change before a branch (its trap ①), and its size check (D-64) found eleven rows across about ten
review-gated files, too many for one clean session. Its row on `~/.claude/settings.json` is
machine-wide and needs her word in its own question (trap ②).

**Surfaced to Beth** in two rounds of questions, each option carrying its cost, all recommended:

- ① **The protected list** (`.claude/hooks/review-gated-paths.txt`): six files a reader would expect
  gated, in three groups. **Her ruling: all three.** "Security headers (2 files), The app's one
  address, Migration check (3 files)": `next.config.ts` and `src/lib/security-headers.ts`;
  `src/lib/canonical-host.ts`; `prisma/check-migrations.ts`, `prisma/check-migrations.config.ts`
  and `src/lib/utils/migration-check.ts`. Cost accepted: F-29's header row now merges from a
  `/review` (trap ⑥). D-80 (`.claude/agents/`) was already approved and not asked again.
- ② **The merge guard** (`merge_guard.py`). **Her ruling: both.** "Your accounts only, Note names
  the change": a review record counts only from an account with access to the repository (GitHub's
  `authorAssociation` of `OWNER`, `MEMBER` or `COLLABORATOR`; Claude's `adolwyn` comments read
  `MEMBER`), and the layer-3 record names the commit it reviewed, checked against the PR's head.
- ③ **The git guard** (`shell_commands.py`). **Her ruling: all three.** "Switching hooks off, Three
  hidden commands, Fix a false alarm": refuse `HUSKY=0`, `export HUSKY=0` and `git config
core.hooksPath`; read an unquoted heredoc tag with a hyphen or dot, `--admin=true` and a GraphQL
  auto-merge; skip heredoc bodies in the `$(…)` bracket scan.
- ④ **Node against `.nvmrc`.** **Her ruling: "Both (Recommended)"**: the start-of-session brief
  marks a mismatch, and pre-push refuses on one.
- ⑤ **The split.** **Her ruling: "Two pieces (Recommended)"**: **W-10a** the list, its comments,
  the Node check and the scope wiring check; **W-10b** the git guard, the merge guard and the
  fence's comments. Each piece is gated and gets its own `/review`.
- ⑥ **Auto mode's description of this project** (`autoMode.environment` in Beth's
  `~/.claude/settings.json`, outside the repo), shown before and after. **Her ruling: "Yes, change
  it (Recommended)"**: the five lines that called the repository private and described the GSD
  workflow now say it is public and name the session protocol and the repo's own doors. Edited in
  the W-10a session; nothing else in the file changed.

**What it changed.** W-10 became W-10a and W-10b in the build plan and the queue; W-10a carries ①,
④ and ⑥ and W-10b carries ② and ③. Every one is a gate change approved here (hard rule 6).

### 2026-12-10 · D-96 · F-22's two questions: a second code-less colour, and the beads-only footer — ruled during F-22

**What needed a ruling.** F-22's trap ③ leaves to Beth whether one brand may hold two code-less
hand-entered colours. A blank code is stored as `"CUSTOM"`, and `Thread` is unique on line and code,
`Bead` and `SpecialtyItem` on brand and product code, so the second fails today, with "Couldn't
create supply. Try again.", on every retry. The brief also carries ledger row 2026-11-01
(`supply-table-footer.tsx`), whose wording it names as hers: a table of only beads or only specialty
items reads "1 colour added · Total: 0 skeins needed".

**Surfaced to Beth** at F-22's scope check, as two questions. ① Refuse the second with a plain
message ("[Brand] already has a colour with no code. Give this one a code (any short label) so the
two can be told apart.") and change nothing about how codes are stored (recommended) · allow several,
a storage change and an item of its own. ② Word a table with no threads as a mixed table already
reads, "2 supplies added · Total: 5 items needed", a thread-only table keeping "colours" and
"skeins" (recommended) · name the type, "2 beads added · Total: 5 needed".

**Her rulings: ① "Refuse, explain (Recommended)"; ② "As a mixed table (Recommended)".**

**What it changed.** F-22 refuses a second code-less colour of any of the three types with that
message, on a project's Supplies tab and on the add-chart screen alike (the catalogue creates give
it whenever the code stored would be `"CUSTOM"`), and words a table with no threads as a mixed one.
`"CUSTOM"` keeps its meaning.

### 2026-12-06 · D-95 · a test renamed in F-21: "no fabric sent" now means `null` — approved during F-21

**What needed a ruling.** F-21 carries the 2026-11-01 ledger row's fix (D-89): the edit form leaves
`fabricId` out, and a left-out fabric now keeps what the project holds, where it used to unlink it.
So the `updateChart` test "removes fabric link when no fabricId provided"
(`src/lib/actions/chart-actions-errors.test.ts`) describes a rule that no longer exists. Its body
now sends `fabricId: null` explicitly and keeps every assertion, and its title becomes "removes the
fabric link when the save sends no fabric (null)". The test-removal check reads a rename as a
removal (D-71).

**Surfaced to Beth** at F-21's preview stop: approve the rename (recommended) · keep the old title
on the updated test.

**Her ruling: "Yes, approve the rename (Recommended)".**

**What it changed.** The trailer commit on PR #213 quotes her words; nothing else.

### 2026-12-06 · D-94 · Save during an upload joins F-21 — ruled at `/broken` (two charts with no file)

**What needed a ruling.** The `/broken` session for Cat In Alps and Censored Eggplant found every one
of production's 247 charts with a file (the `preview` copy reset from production that evening; read
only), so no other chart is without a file (a chart that kept some files and lost one would not show in that count), and found a second way to lose one beside D-84's edit-screen box:
on the add screen, Save is not held while `ChartFileUpload` is still uploading
(`StickySaveBar`'s button, `sticky-save-bar.tsx:47`, is disabled on `!canSave || isSubmitting` only,
fed from `chart-merged-form.tsx:796`; a file joins `uploadedFiles` only when its upload ends), so a chart saved mid-upload is created without that file.
Which of the two lost the two charts' files cannot be told: Beth does not remember which screen she
used, and no session holds an R2 key to look under `files/unsaved/`.

**Surfaced to Beth** in-session: add it to F-21, which rebuilds the same box and has a preview
(recommended) · fix it now on its own branch, with its own preview · only ledger it.

**Her ruling: "Add to F-21 (Recommended)".**

**What it changed.** F-21's brief carries the clause and a done-when line; the ledger row of
2026-12-06 (save during an upload) is owned by F-21.

### 2026-12-06 · D-93 · production's database password changes too, at W-9's merge — ruled during W-9

**What needed a ruling.** Both layer-1 passes on W-9's PR found the same gap: until W-9 the `preview`
key _was_ production's password, and W-9 changed only `preview`'s. So every older copy of that key
still opened production with the host swapped: Vercel's older preview deployments, the idle `dev`
branch's connection string, and the scripts past sessions ran with it (never printed, but loaded),
which is what D-37 set out to prevent. Separately, older Production deployments keep running at
public addresses with the `AUTH_SECRET` W-9 retired, readable as Config since April; with the
database password unchanged, a cookie forged with that value would reach the real data through them.

**Surfaced to Beth** in-session: change production's password now, just before W-9 merges, so the
live site redeploys once with the new database key and the new `AUTH_SECRET` (the live site cannot
reach its data for the 5–10 minutes between the reset and the deploy; closes every old copy, and cuts
older Production deployments off from the database) (recommended) · later, in a session of its own,
the risk on the record meanwhile · accept the risk.

**Her ruling: "Change it now (Recommended)".**

**What it changed.** W-9 also resets `neondb_owner` on `production` and Beth re-saves Vercel's
Production `DATABASE_URL` and `DIRECT_URL`, immediately before the merge. `docs/INTEGRATIONS.md`'s key
table says so.

### 2026-12-06 · D-92 · W-9's route: protect `production`, reset the `preview` copy's password; a new `AUTH_SECRET` as a Secret — ruled as W-9 opened

**What contradicted what.** W-9's brief (D-78) gave route ① as "mark `production` protected, reset
`preview` from it", which assumed a reset from a protected parent gives the child new passwords.
Neon's documentation, read 2026-12-06 (`neon.com/docs/guides/protected-branches`, updated
2026-11-12), says the opposite: "Resetting or restoring a child branch from a protected parent branch
preserves passwords for matching Postgres roles on the child branch". Only a branch _created_ from a
protected parent gets new passwords. The same docs say roles are branch-scoped and "Resets are
branch-scoped" for passwords (`neon.com/docs/manage/roles`, updated 2026-12-01), and say nothing on
what a reset from an _unprotected_ parent does to the child's passwords. Vercel's docs (read the same
day) do not say whether a Config variable can be turned into a Secret in place, and say a changed
variable reaches only new deployments.

**Surfaced to Beth** as W-9 opened, three questions: ① the route: protect `production`, then reset
the password on the `preview` branch alone, leaving production's role, password and the live site
untouched, with protection making later resets keep the new password (recommended) · a `preview`
password reset without protection (simpler, but a later reset could copy production's back, and the
docs do not say) · park it. ② `AUTH_SECRET` in Production: a new value, saved as a Secret, from a
script that puts it on her clipboard (recommended: the old value has been readable as Config since
April; she signs in once more on each device after the next production deploy) · the same value
re-saved as a Secret · leave it. ③ whether a script may write the new `preview` key from her clipboard
into `.env.preview-db.local`, printing only its length and host (auto mode refused a `.env` script at
W-6b without her word).

**Her rulings: "Protect + new preview pwd (Recommended)" · "New value, as Secret (Recommended)" ·
"Yes, run it (Recommended)".**

**What it changed.** W-9 takes the corrected route; route ② of the brief (a role of the app's own on
production) is not needed. `docs/INTEGRATIONS.md` records Neon's answer, the date read and which key
opens which branch.

### 2026-12-06 · D-91 · the first look-back: one-line journal notes, splits without asking, one pass on notes-only PRs — ruled at `/cleanup`

**What needed a ruling.** The look-back (D-59), due because the journal had no `LOOK-BACK` line, read
the journal from 2026-12-04 and rulings D-55 to D-90 (a delegated read). It found: journal notes
averaging about 1.3 KB against §4's "one line", December's journal at 58 KB past the brief's 40 KB
mark while nothing reads it whole; size-check splits each ruled the recommended way (D-63, D-66, D-73, D-77
and the M-4 split since 2026-12-04; D-53 the day before), put to Beth as "six times"; and the two layer-1 passes catching real faults
on code but largely repeating each other on notes-only PRs, the useful finds there coming from the
checklist pass.

**Surfaced to Beth** at `/cleanup`, 2026-12-06, as three decisions, two of them removals:
① journal notes back to one line and the journal-size mark dropped from the start-of-session brief ·
② the size-check split stops being a stop: the session splits as recommended, queues the rest and says
so at the close, reversible on her word · ③ a notes-only PR (D-69's meaning) gets the
`checklist-reviewer` pass alone; code keeps both passes. ③ narrows D-27's "the same two passes every
time" and the fence's layer-1 record check, a gate change (hard rule 6).

**Her rulings:** ① **"Yes, one line (Recommended)"** · ② **"Split, then tell me (Recommended)"** ·
③ **"Checklist only (Recommended)"**.

**What it changed.** Three queued items, briefed in the build plan: **W-11** one-line journal notes
(protocol §4's wording, the journal entry in `scripts/session-brief.ts`'s watched logs removed;
ungated) · **W-12** the split without a stop (protocol §2 step 3 and §9's stop list; ungated) ·
**W-13** one pass on notes-only PRs (git-workflow.md's before-merge list, protocol §5, and
`.claude/hooks/merge_guard.py`'s record check with its self-test; gated, `/review W-13` merges it).
Their place in the queue, after `/review W-10` and before M-6, is Claude's, not ruled: Beth was
not asked where, and is told at the close. Until each merges, today's rule stands. A dated `LOOK-BACK` line in the 2026-12 journal records it.

### 2026-12-06 · D-90 · the running order after the 2026-12-06 `/cleanup` — ruled at `/cleanup`

**What needed a ruling.** The rulings D-78 to D-89 added about twenty rows to the Up-next queue.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: W-9, W-9b and its review; the `/broken` for the two
charts with no file; F-21; the `/stitch-fact`; F-22; F-23; W-10 and its review; then M-6, then the
catalogue work as before with C-1c ahead of C-1b, and the rest beside the related queued rows, the
redesign where it was (recommended) · the everyday bugs ahead of W-9 and W-9b · the catalogues ahead of
F-22, F-23 and W-10.

**Her ruling: "Yes, that order".**

**What it changed.** The Up-next queue in `docs/process/work-log.md` as it stands after this
`/cleanup`. It stays hers to reorder anytime.

### 2026-12-06 · D-89 · the 76 unowned ledger rows are filed: folded, four new items, a second housekeeping batch, eight accepted — ruled at `/cleanup`

**What needed a ruling.** A delegated read of `docs/process/maintenance-ledger.md` at this `/cleanup`
found 76 Open rows with no owner: A-2a's 21 and A-2b's 7, the A-2a annotation on the 2026-08-19
`fileKeys` row, rows written after the 2026-10-24 triage, and two older half-rows; plus two rows whose
owner has finished and which look resolved.

**Surfaced to Beth** at `/cleanup`, 2026-12-06, as one decision: about 35 rows ride with the queued or
newly adopted item whose files they touch · a new gated item **W-10** for the fence's own slivers,
opening by asking her word on each gate change · three small items of their own (cover storage faults
after F-13; inputs that accept what the server refuses, the wording hers; the six React Compiler
findings behind the lint hold-back) · a second housekeeping batch of 17 · eight accepted · two closed.
Options: yes as recommended · fewer new sessions · stop for today.

**Her ruling: "Yes, as recommended".**

**What it changed.** The ledger's `/cleanup` triage (2026-12-06) section names every row's owner; the
eight accepted rows move to Accepted and the two finished rows to resolved. New items briefed and
queued: **W-10** fence slivers (gated; carries D-80; each gate change asked when it opens, and the
`~/.claude/settings.json` wording only on Beth's word) · **F-26** cover storage faults (gated; after
F-13) · **F-27** inputs and the server's rules agree (UI; wording Beth's) · **F-28** the lint hold-back
(the six React Compiler findings) · **F-29** housekeeping batch two (no visible change; deleting
`LocalStateAdapter`'s test needs Beth's word and the trailer). Vercel's `AUTH_SECRET` type (Config,
not Secret) rides with W-9, her dashboard step and her decision. The two `docs/domain/` staleness rows
ride with the queued `/stitch-fact`, the only write path there.

### 2026-12-06 · D-88 · knip, jscpd and Stryker take no place in the gate; two hand runs, written into briefs — ruled at `/cleanup`

**What needed a ruling.** A-2b (`docs/process/state-of-the-code-2026-12-06.md` §8) ran knip, jscpd and
Stryker once (D-58) and recommended none for a standing place in the gate (a gate change each, hard
rule 6), proposing instead two hand runs at named moments, in no door or brief until Beth said.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: no standing checks, Stryker re-run in F-10 and knip at
each redesign stage's end review, both written into those plans only (recommended) · Stryker in F-10
only · none.

**Her ruling: "Both one-offs (Recommended)".**

**What it changed.** No gate change. F-10's brief gains a done-when: Stryker over the calculator files
it changes, run as A-2b ran it (outside the working folder, no package added), its survivors named in
the PR. Stage D's forward declaration gains: each D stage's `/stage-review` runs knip once the same
way and routes what it finds. Neither is added to a door or the protocol.

### 2026-12-06 · D-87 · A-2a's six routine proposals are adopted as recommended (A2-2, A2-3, A2-5, A2-6, A2-8, A2-9) — ruled at `/cleanup`

**What needed a ruling.** The six proposed items in `docs/process/state-of-the-code-2026-12-06.md` §3
that carried no product choice, only a home.

**Surfaced to Beth** at `/cleanup`, 2026-12-06, as one decision with each home named: A2-2 its own
fix, preview first · A2-3 a small gated item paired with W-9 · A2-5 and A2-6 one "sessions read right"
fix, one preview · A2-8 a test-only item that merges on green, its gated stats-test part in F-17, and
"a failed save keeps the dialog open" a done-when of every D item · A2-9 one batch, preview first,
after F-14. Options: yes as recommended · pick one at a time · stop for today.

**Her ruling: "Yes, as recommended".**

**What it changed.** Briefed in the build plan and queued: **F-22** the supply quick-add (A2-2) ·
**W-9b** a preview build cannot migrate production (A2-3; gated, `/review W-9b` merges it) · **F-23**
sessions read right (A2-5, A2-6) · **F-24** test-honesty repairs, round two (A2-8 (a) and the
cover-upload screen tests; renaming or removing a test still needs Beth's word and the trailer) ·
**F-25** small visible fixes, second batch (A2-9). F-17's brief gains A2-8's two gated stats-query
test gaps (`completion-estimates`, `fastest-completions`). Stage D's forward declaration gains the
done-when "failure path tested, dialog stays open with Beth's typing kept" for every D item. The
running order is Beth's, asked at the end of the same `/cleanup`.

### 2026-12-06 · D-86 · the login limiter counts per address and sender together, in F-9 (A2-7) — ruled at `/cleanup`

**What needed a ruling.** A-2a's A2-7: the rate limiter's only key is the submitted email
(`rate-limit.ts:58-75`, `auth.ts:62`), so anyone who knows Beth's address can keep her correct
password refused by sending five wrong ones every 30 seconds. A trade, not a bug: keying on the
sender as well lets her through but gives a guesser on many machines more tries.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: count per address and sender together, in F-9
(recommended) · keep email-only with the risk written down · skip.

**Her ruling: "Count per device, in F-9 (Recommended)".**

**What it changed.** F-9's brief gains it. "Device" was the plain word put to her; what the server can
actually tell apart (the request's address as Vercel reports it) and how it is spoofed is the brief's
trap to check against Auth.js and Vercel's current docs (hard rule 8), and `docs/CONCERNS.md`'s
limiter section is updated to say what the new key does and does not bound. F-9 stays gated.

### 2026-12-06 · D-85 · a catalogue colour's code and brand come from its list; corrections are made in the list (A2-4) — ruled at `/cleanup`

**What needed a ruling.** A-2a's A2-4: the loader decides "missing" by the exact pair of line and code
and inserts with `createMany … skipDuplicates` (`prisma/catalogues/load-catalogues.ts:160`), while
`updateThread` (`supply-actions.ts:152-178`) lets Beth change a colour's code or brand. After such an
edit the next deploy re-adds the original beside her corrected row; a near-identical hand-entered code
(case, leading zeros, inner spaces) becomes a silent second row when C-1b, C-2 and C-3 load. D-54
ruled only on deletes.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: the list is the truth, matching D-54: code and brand
locked on a catalogue colour in the app, a wrong one fixed in the list and in the existing row
together, near-identical codes matched rather than duplicated (recommended; gated) · edit freely and
the loader remembers what it loaded (a schema change, reversing D-54) · skip.

**Her ruling: "List is the truth (Recommended)".**

**What it changed.** Item **C-1c** is briefed and queued before C-1b, gated (`/review C-1c` merges
it): code and brand read-only on a catalogue row in the app (a hand-entered colour stays editable);
a fixture correction moves the existing row rather than adding a second; the loader's match ignores
the differences the brief lists, each from a real catalogue code and none assumed; DMC's two faults
(ledger row 2026-11-02: 868 never existed, 967 missing) are the first corrections, separate ones,
each on Beth's word. The two
delete dialogs that say the wrong thing (a catalogue thread's project lines go with it; the brand
dialog promises a delete the database refuses) ride with it. How a catalogue row is told apart from a
hand-entered one is the item's first question, answered from the code, not assumed.

### 2026-12-06 · D-84 · the upload box leaves the chart edit screen (A2-1) — ruled at `/cleanup`

**What needed a ruling.** A-2a's A2-1 (`docs/process/state-of-the-code-2026-12-06.md` §3): the chart
edit screen renders `<ChartFileUpload>` (`chart-merged-form.tsx:658-663`); a file dropped there
uploads under `files/unsaved/` and is sent to `updateChart` as `fileKeys`, which `updateChart` never
reads, and the save reports success. Saving an edited chart is effectively untested.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: take the box off the edit screen, files being added
from the chart's own page through `addChartFile` (recommended; ungated, cannot collide with F-11) ·
make the edit save record them through the verified path (gated) · skip.

**Her ruling: "Remove box from edit (Recommended)".**

**What it changed.** Item **F-21** is briefed and queued right after the `/broken` row for the two
charts with no file: the box shows on creation only; the edit save's tests (chart id, redirect to
the chart's page, failure message) are written first; ungated, UI-touching, preview before merge.
If the `/broken` session finds the edit screen was the cause, its fix may be this one, and F-21 is
popped as done there.

### 2026-12-06 · D-83 · "stitches per day": one answer from Beth, then one definition, built in F-17 — ruled at `/cleanup`

**What contradicted what.** `completion-estimates.ts:57-61` and `:133-137` (gated) divide a project's
session stitches by the days since its first session, not counting today, so the estimated finish
comes early (three sessions of 100 on three consecutive days ending today average 150 a day; the
estimate's tests pin "days since the first session", so it may be intended); `pace-metrics.ts:19` divides by calendar days, today included;
`project-dashboard-actions.ts:203` divides stitches completed by days actually stitched. No fact in
`docs/domain/sessions-and-progress.md` says what an average day is. Raised by A-2a; parked for
`/cleanup`.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: ask her in the queued `/stitch-fact`, then one
definition in one place, built by F-17 (recommended) · keep three, labelled on screen · skip.

**Her ruling: "Ask me, then one way (Recommended)".**

**What it changed.** The `/stitch-fact` queued by D-81 also asks what she means by her daily
average. F-17's brief gains: every place that works out a daily average uses the recorded answer,
from one function. If the `/stitch-fact` has not run when F-17 opens, F-17 stops and asks (hard
rule 5); it does not pick one of the three.

_Answered at `/stitch-fact`, 2026-12-10: "Per calendar day: 60" — every calendar day, today counted
(**SES-004**). The month-on-month comparison F-17's brief asked beside it: the same days of last month
(**SES-005**), and no percentage after a month with no stitching (**SES-006**). F-17's brief carries all
three._

### 2026-12-06 · D-82 · the stitch total is settled inside F-17: worked out when read, not stored — ruled at `/cleanup`

**What contradicted what.** "Calculated fields at query time, never stored" (CLAUDE.md) and SES-003
(F-17 ③) against the chart form: with no count entered, `createChartAndProject` and `updateChart`
store `stitchesWide * stitchesHigh` as `stitchCount`, marked approximate (`chart-actions.ts:33-38`,
`:345-349`), and the edit form blanks a stored count equal to width × height on load
(`use-chart-form.ts:129-133`), so a full-coverage chart's exact count is saved back as approximate.
Raised by A-2a; parked for `/cleanup`.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: settle it inside F-17, which stops storing the copy,
works it out when shown, fixes the full-coverage case and counts the affected charts first
(recommended) · keep the stored copy and fix only the full-coverage case · skip.

**Her ruling: "Settle it inside F-17 (Recommended)".**

**What it changed.** F-17's brief gains it: no stored width × height copy (the existing stored copies
are a data question F-17 opens with a count from production's preview copy, and what to do with
them is Beth's word, not a guess); the total worked out when read; a chart whose exact count equals
width × height keeps it exact. F-17 stays gated.

### 2026-12-06 · D-81 · the calculator's fallback settings go to a `/stitch-fact` — ruled at `/cleanup`

**What needed a ruling.** With no fabric linked or a setting missing, the skein calculator works at 14
count, 2 strands, over one (`DEFAULT_CALC_PARAMS`, `supply-table/types.ts:26-31`, and five other
places), and since F-19 every recompute saves needs worked out at them. None is a fact in
`docs/domain/`; Beth agreed to "the 14 count default" in D-49 only as an answer about recomputing. The 20% waste
default beside them is already Q-006.
Raised by A-2a; parked for `/cleanup`.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: a `/stitch-fact` that reads the three back and records
them (recommended) · a project with no fabric shows no calculated need · skip.

**Her ruling: "Confirm via /stitch-fact (Recommended)".**

**What it changed.** A `/stitch-fact` row is queued that asks the three, and carries the other domain
questions this `/cleanup` routed there (A-2b's exact-size fabric question; see D-83 for the daily
average). What a session does if she answers differently from the code is the stitch-fact's own
routing (a calculation drift row and a fix item). D-79 (the project's own count) reduces how often
the 14 applies but does not remove it.

_Answered at `/stitch-fact`, 2026-12-10: all three are right, "Yes, all three" (**THR-018**), so the
code stands. A-2b's exact-size question: "Yes, exact fits" (**FAB-009**), which the code already does._

### 2026-12-06 · D-80 · the reviewers' folder joins the review-gated list — ruled at `/cleanup`

**What needed a ruling.** W-4a made layer 1's second pass a file,
`.claude/agents/checklist-reviewer.md`, which fixes the pass's model, effort and tools. D-57 put the
fence's own files on the review-gated list so a routine PR cannot weaken them; this file does the
same kind of job and was not on it. Raised by W-4a's layer-1 review (2026-12-04); parked for
`/cleanup`.

**Surfaced to Beth** at `/cleanup`, 2026-12-06: protect it, riding with the next session that already
touches the protected list (recommended) · leave it ungated.

**Her ruling: "Protect it (Recommended)".** This is a gate change (hard rule 6), approved here.

**What it changed.** `.claude/agents/` is added to `.claude/hooks/review-gated-paths.txt`, with a
comment citing D-80, by the item that next edits that list: the fence-slivers item **W-10** briefed
at this `/cleanup`. The list is itself gated, so `/review W-10` merges it. **Until then** a PR that
touches the reviewer gets the layer-1 review like any other.

### 2026-12-06 · D-79 · the COUNT box saves as the project's own count, used until a fabric is linked — ruled at `/cleanup`

**What needed a ruling.** On a project's Supplies tab the Skein Calculator card's COUNT box reworks
and saves every calculated line at the typed count, but a project has nowhere to keep a count, so
the box returns to the linked fabric's count (or 14) on reload and the saved figures disagree with
the stored settings (the state D-49 ruled against). Raised by `/broken fabric link keeps old
figures` (2026-11-01); parked for `/cleanup`.

**Surfaced to Beth** at `/cleanup`, 2026-12-06, as one question: does she ever settle a project's
count before she has picked the piece of fabric? Options: save the box as the project's own count
until a fabric is linked (a new field, gated) · make it a display of the fabric's count · keep it as
a try-out that saves nothing.

**Her ruling: "Yes, save my count"**: she sometimes decides the count first.

**What it changed.** Item **F-20** is briefed in the build plan and queued: a project keeps its own
count (a new field and migration, so gated: `/review F-20` merges it), used by the calculator while
no fabric is linked; a linked fabric's count wins, as today. The creation flow's box gets the same
treatment. The ledger row of 2026-12-06 on the bulk recalculation's unchecked saves
(`supply-table.tsx:98`) rides with it, since it waited on this ruling. How a linked fabric and a
saved project count interact when they differ is a question F-20 opens by asking Beth, not a guess.

### 2026-12-06 · D-78 · the preview copy gets a password of its own, in a small session near the top — ruled at `/cleanup`

**What contradicted what.** D-37 gave sessions "the preview copy's database key, never
production's", and D-16 and `docs/INTEGRATIONS.md` rest on it. Found during W-7 (2026-12-04): Neon
gives a branch the same roles and passwords as its parent unless the parent is protected, and
`preview` was made from `production`, so the role and password in `.env.preview-db.local` and in
Vercel's Preview variables are almost certainly production's; only the endpoint differs. Not tested
against production, since trying would itself break D-37.

**Surfaced to Beth** at `/cleanup`, 2026-12-06, in the four-part frame: separate passwords, by Neon's
protected-branch setting or, if her plan lacks it, a role of the app's own on production
(recommended) · accept the risk · park it again.

**Her ruling: "Separate passwords (Recommended)".**

**What it changed.** Item **W-9** is briefed in the build plan and queued near the top: check what
Neon's Launch plan offers and what a reset does to a role, then route ① (mark `production`
protected, reset `preview`, new key to `.env.preview-db.local` and Vercel's Preview variables) or,
failing that, ② (the app's own role on production, in Vercel's Production variables only). Beth's
clicks in Neon's dashboard are shown as screenshots before each Create. **Until W-9 merges:** no
session points the key at production's endpoint, as before.

### 2026-12-06 · D-77 · the codebase review is split in two: the review, then the three measurements — ruled as A-2 opened

**What needed a ruling.** A-2's stub held two jobs that can each finish and merge alone (the size
check, D-64): a reading review of the code that has changed since the August audit, and three tools
run once (knip, jscpd, Stryker on the two calculators, D-58).

**Surfaced to Beth** before this session: the question itself is not on record. No drift row and no
journal line carries it, and the queue still showed one A-2 row when the session began. What is on
record is her word in the command that opened A-2.

**Her ruling, as she typed it opening the session:** "Beth already ruled the split: A-2a the review
of what changed since August, A-2b the three measurements".

**Confirmed by Beth, 2026-12-06**, at A-2a's layer-1 review. Both passes flagged that the words
above speak of her in the third person and report a ruling instead of being one. Asked "Is the
split your decision?", she chose: "Yes, it's my decision".

**What it changed.** A-2 becomes **A-2a**, the review (run in the session that opened A-2), and
**A-2b**, the measurements, each briefed in the build plan. A-2b adds its figures to A-2a's report,
and one `/cleanup` triages both (the stub's own "one `/cleanup` to triage"). Both keep the stub's
Fable lane; she did not rule on lanes. The order after them is as D-56 left it.

### 2026-12-06 · D-76 · the two prose summaries of the protected-files list are cut, in a small session of its own — ruled at the close of `/review W-6b`

**What contradicted what.** D-55 ① gives each rule one home, and the home of what is review-gated
is `.claude/hooks/review-gated-paths.txt`. Protocol §5's Layer 3 paragraph says the list "is not
restated here" and then names every family in brackets; the `/review` door's description names
them too. W-6b added a family (D-75), the protocol's brackets fell behind, and `/review W-6b`
brought them up to date instead of flagging the copy. Beth asked: "Why do we have two lists that
list what is protected? Weren't we trying to ensure that it was only one place for everything like
that?"

**Surfaced to Beth** as: cut both summaries down to a pointer at the one list in a small session of
its own soon (recommended), or leave it for `/cleanup`.

**Her ruling: "We can list the summaries as a small session of its own".**

**What it changed.** Item **W-8** is briefed in the build plan and queued. Her word covers the two
cuts as described to her: the bracketed families leave the protocol's paragraph and the door's
description, each keeping its pointer to the list. Anything else a session wants to remove is hers
to rule. Queued at the top, ahead of M-5, on the "soon" of the recommendation; she did not say
where, so the place is hers to move.

### 2026-12-06 · D-75 · the click-through test's own files are review-gated — ruled at W-6b's layer-1 review

**What needed a ruling.** W-6b's workflow is review-gated (`.github/workflows/`), but the step that
holds `PREVIEW_TEST_PASSWORD` runs `npx playwright test`, which loads `playwright.config.ts`,
`e2e/target.ts` and `e2e/plain-reporter.ts`. Those decide which address may receive the password
(the second lock of three) and keep page text, Beth's chart names among it, out of the public
Actions log: no trace, screenshot or video, and a reporter that prints step titles only. None was
gated, so an ordinary PR merged on layer 1 could loosen them, switching the reporter to Playwright's
own `list` while debugging, say. Found by the checklist pass of PR #192's layer-1 review. Adding paths
to the gated list is a gate change (hard rule 6).

**Surfaced to Beth** as: protect them, `e2e/` and `playwright.config.ts` joining the review-gated
list (recommended; the same reasoning as D-62 and D-70), or leave them ordinary files.

**Her ruling: "Yes, protect them (Recommended)".**

**What it changed.** `^e2e/` and `^playwright\.config\.ts$` join `.claude/hooks/review-gated-paths.txt`
in W-6b's own PR, which is review-gated already.

### 2026-12-05 · D-74 · previews get their own cookie key, and the five previews that held both are deleted — ruled as W-6c opened

**What contradicted what.** D-72 rests on "the credential opens a preview, never the live site",
which keeps it inside D-16 (Claude never holds credentials to the live site). W-6a's `jwt` check made
that true of the live address and of every deployment built after it, but not of a deployment built
before it: Vercel keeps each one running at its own address with the code and variables it was
built with, there is no Vercel login wall, and this public repository's Deployments list publishes
the addresses. Every older Production deployment held the `AUTH_SECRET` previews shared, the real
database and the real bucket, and no check. `/review W-6a` showed it read-only: a cookie the test
login earned on PR #190's preview opened `cross-stitch-tracker-op62ha604-adolwyn.vercel.app`
(Production, `0c94987`, superseded). W-6c's session ran the same check again before the change,
from W-6a's last preview (`7f1mqx7ta`): the old copy answered the test user and `GET /` gave 200;
the live address answered `null`.

**Surfaced to Beth** as three options: previews get their own cookie key, a Preview-only
`AUTH_SECRET` in Vercel whose value a script puts on her clipboard, then the five previews from
W-6a's PR deleted (recommended: closes every old copy at once, no code change, no extra review);
the same separation made in the login code (no Vercel setting, but a second gated change with its
own `/review`); or Vercel's deployment protection (broadest, but a Vercel login in front of every
preview, the docs unclear on whether the live address itself would be walled, and W-6b needing a
bypass key). The question also told her plainly that the test login reads her real pattern files
and covers on a preview, and only its saves go to the copy (D-72 had recorded that her earlier
summary said only "a copy").

**Her ruling: "Separate preview key (Recommended)".**

**What it changed.** Beth edited Vercel's `AUTH_SECRET` to Production only (its value unchanged)
and added a second `AUTH_SECRET`, Preview only, as a Secret. The value was 32 random bytes from
Node's `crypto`, piped to her clipboard and never displayed; the clipboard was emptied once she had
saved, so the value exists only in Vercel. Her dialog was checked by screenshot before Save, with the
value masked, and the variables list afterwards. **The five previews built from PR #190** (W-6a's,
2026-12-05 19:04–19:25 UTC: `odwao5kn6`, `kskypwqvp`, `pqqy32tiu`, `8frkjk2cx`, `7f1mqx7ta`) held both
the test hash and the old shared key, so a cookie earned there would still open an older Production
copy; Beth deleted them in Vercel, and each address, the branch's own included, now answers 404
`DEPLOYMENT_NOT_FOUND`. No other preview carries W-6a's code. The `jwt` check stays as the
second lock. Recorded in `docs/INTEGRATIONS.md` (Authentication, Environment Configuration),
`.env.example` and security checklist §2. **The checklist line is a gate-config change**, so it went
to Beth on its own: "Update the line (Recommended)". It now names the separate key and makes giving
Preview the Production key again a review finding; it loosens nothing. **Not changed:** the Production `AUTH_SECRET` is still a
Config value Vercel flags as readable (maintenance ledger, 2026-10-25); rotating it signs Beth out
of the live site everywhere, so it stays a `/cleanup` decision.

### 2026-12-05 · D-73 · W-6 is split in two: the preview-only login, then the test — ruled as W-6 opened

**What needed a ruling.** The size check (D-64) found two jobs that can each finish and merge alone:
a small change to the login code, which is review-gated, and the click-through test with the GitHub
workflow that runs it, which is review-gated for the workflow file.

**Surfaced to Beth** as: split in two (recommended; each fits one session, and the login change is
reviewed alone), or one session through one review.

**Her ruling: "Split in two (Recommended)".**

**What it changed.** W-6 becomes W-6a, the preview-only login (built in the session that opened
W-6), and W-6b, the click-through test. Each stops at `built, awaiting review` for its own fresh
`/review`.

### 2026-12-05 · D-72 · the click-through test signs in with a login that works on previews only — ruled as W-6 opened

**What needed a ruling.** W-6's trap ①: the test must sign in to every preview, and a preview
accepts only Beth's real login, copied from Production into Vercel's Preview variables. Any way in
puts a credential somewhere new. D-16 keeps live-site credentials away from Claude, and D-01 keeps
Beth out of GitHub.

**Surfaced to Beth** as three options: a second login that only previews accept, its password
made by Claude and kept in GitHub's secret store and a hidden file on her Mac, with one Vercel
Preview setting from her (recommended: her real password goes nowhere new, and her own preview
login is unchanged; the cost is a small change to the review-gated login code). Or her real password
in a hidden file on her Mac, with the test run only by a session, never automatically. Or previews
switched to accept only the made-up password, which she would then use on previews too.

**Her ruling: "Preview-only login (Recommended)".**

**What it changed.** `authorizeCredentials` also accepts `click-test@preview.invalid` with the
password whose hash is `AUTH_PREVIEW_TEST_PASSWORD_HASH`, and only where `VERCEL_ENV` is `preview`.
The password was generated by a script and never displayed. It is the GitHub Actions secret
`PREVIEW_TEST_PASSWORD` and the gitignored `.env.preview-test.local`. Beth sets the hash in Vercel's
Preview variables alone. It is consistent with D-16, because the credential opens a preview, never
the live site, and with D-01, because Claude sets the GitHub secret. **A preview's reach is wider
than "a copy"**, and the ruling's summary said only that: the test login writes to the `preview`
copy of the database and the scratch bucket, but it reads Beth's real files, which every preview
shows from the real bucket (D-15's _read real, write scratch_). **Layer 1 found a hole and W-6a
closed it before review:** Preview and Production share `AUTH_SECRET`, so a session cookie the test
login earned on a preview would have opened the live site if copied there. The `jwt` callback now
ends any test-address session outside a preview. Recorded in `docs/INTEGRATIONS.md`
(Authentication) and `docs/process/security-checklist.md` §2.
**The checklist line is a gate-config change** (the checklist says so of any edit to itself), so
it went to Beth on its own once layer 1 had shaped it: "Keep the line (Recommended)". It adds a
check and loosens none.
**One step of it needed Beth's word twice:** creating the password file was refused by the
`.env` read-deny, because the command named the file. On her "Yes, run it", it ran as a script that
opens the file itself, the recipe CLAUDE.md names.

### 2026-12-05 · D-71 · the test-removal check: strict, by name, and its own files review-gated — ruled as W-5c opened

**What needed a ruling.** W-5c switches on a new refusal in CI (a gate change, D-58 ①): a pull
request that deletes or skips a test fails unless a commit quotes Beth's ruling. A first dry run,
horse-database's check pointed at this repository's last 100 merged changes, would have refused 17,
4 of them among the last 50. Most were tests rewritten after a ruling (D-31, D-44, D-48), and
several PRs said "no test was deleted" because their tests had only been renamed. A check that goes
by name sees a rename as a removal. Separately, the check's own files are on no review-gated list,
the same gap D-70 closed for the fast path's scripts.

**Surfaced to Beth** as two questions: how strict (by name, renames included, recommended; by count,
so renames pass but a deletion hidden behind a new test passes too; or not yet), and whether the
check's own files join the review-gated list (recommended, as D-70).

**Her rulings: "Strict, by name (Recommended)" and "Yes, protect them (Recommended)".**

**What it changed.** W-5c's brief is written out from its stub. The check refuses a PR whose test
files lose a test name, across every test file the PR touches (a test moved to another file keeps
its name and passes), or gain a skip; a commit's `Test-Removal-Approved:` trailer quoting Beth's
ruling or her dated words lets it through, and the reviewer checks the quote is real. The
review-gated list gains `scripts/check-test-removals.ts` and `src/lib/utils/test-removals.ts` with
its test, and the fence's self-test asserts all three are sensitive.

### 2026-12-05 · D-70 · the script that decides "notes only" is review-gated — ruled as W-5b opened

**What needed a ruling.** W-5b's fast path rests on `scripts/change-scope.sh`: when it answers
"notes only", pre-push and CI skip the whole gate. `scripts/` is not on the review-gated list, so a
PR carrying only a layer-1 record could change the script, or its self-test, and switch the gate off
for code without a fresh review. Changing the list is a gate-config change.

**Surfaced to Beth** as two options: review-gate the script and its self-test (recommended: a fresh
`/review` whenever they change, which should be rare), or leave them ungated.

**Her ruling: "Yes, review-gate it (Recommended)".**

**What it changed.** `.claude/hooks/review-gated-paths.txt` gains `scripts/change-scope.sh` and
`scripts/test-change-scope.sh`, and the fence's self-test asserts both are sensitive. The self-test
also gets a CI step of its own in the gated workflow, as D-62 gave the fence's.

### 2026-12-05 · D-69 · what "notes only" means to the gate: Markdown in `docs/` and at the top level — ruled as W-5b opened

**What needed a ruling.** W-5b's trap ③: what counts as notes is a gate decision, and the fast path
should agree with the fence's records (D-61) or say why not. The brief's premise, nine of the last
twenty PRs notes only, no longer held: since W-2a a record rides on the next real PR. Of the last 25
merged PRs (#148–#186), 6 changed only Markdown under `docs/` or at the top level and 1 changed only
the records. Every one of the 25 touched `docs/process/work-log.md`, which a test reads, so the fast
path has to run that test itself or no PR would ever take it.

**Surfaced to Beth** as three options: all documentation, minus any a test reads (recommended:
about 1 PR in 4; a plan or the protocol cannot change what the gate finds, and the fence still
wants its layer-1 record); the records only, as the fence has it (about 1 in 25); or drop the fast
path and do only the pins and the self-test step.

**Her ruling: "All documentation (Recommended)".**

**What it changed.** Notes, to the gate, are Markdown under `docs/` or at the top level unless a
tracked test file may read it: outside a comment it names the file, or, for a doc under `docs/`,
the `docs` folder itself (widened from "names the full path" at W-5b's layer-1 review, so a path
built from parts or a folder read counts); the tests the fast path runs itself
(`src/lib/utils/work-log.test.ts`) are the exception. The fast path is `npm run gate:notes`: the
work log's size check, `format:check` (Prettier formats Markdown, so a note can fail it) and that
one test. The fence's definition is unchanged: the two questions differ, what the gate can find
versus what needs a review. Written into `scripts/change-scope.sh` and `.claude/rules/quality-gates.md`.

### 2026-12-05 · D-68 · M-4b goes through a fresh `/review`: its Prettier rewrap touches a gated cover file — ruled during M-4b

**What contradicts what.** M-4b's brief said the item "stays ungated", because the package bump
changes none of the R2 family's files. Its own trap ② lists the four files Prettier 3.10 with the
0.8 Tailwind plugin rewraps, and one is `src/lib/actions/cover-optimization.ts`, which matches
`^src/lib/actions/cover-[a-z-]+\.ts$` in `.claude/hooks/review-gated-paths.txt`. The change is
formatting only, but the fence goes by the file, so the builder cannot merge it.

**Surfaced to Beth** as three options: one PR, reviewed (recommended: one extra short session,
and the Base UI 1.4 → 1.9 jump gets a second reader); split the Prettier pair and the rewrap into a
second, reviewed PR, so the other 13 merge on her preview word; or hold Prettier back and fold it
into F-13, which is reviewed anyway.

**Her ruling: "One PR, reviewed (Recommended)".**

**What it changed.** M-4b stops at `built, awaiting review`, and `/review M-4b` (Lane: Fable)
is queued behind it to merge, after Beth's preview check: if the builder session ends before her
word, the review session sends her the link first. The brief's "ungated" line was corrected
to say so.

### 2026-12-04 · D-67 · Dependabot's wait is seven days, and its security updates are on — ruled during W-5a

**What needed a ruling.** D-58 adopted Dependabot's cool-down without a number; the workflow review
suggested 3–7 days, and Dependabot already waits 3 when told nothing. Protocol §1 also left
Dependabot's security updates (a ready-made fix PR the day an advisory lands) off "until W-5
decides them".

**Surfaced to Beth** as two questions: the wait, 7 days (recommended: updates are monthly, so the
longer wait costs nothing in practice), 3 or 14; and security updates switched on (recommended: a
fix arrives the day the warning does, as in horse-database) or left off (the monthly maintenance
item fixes it, up to a month later).

**Her rulings: "7 days (Recommended)" and "Switch them on (Recommended)".**

**What it changed.** `.github/dependabot.yml` carries `cooldown.default-days: 7` for both
ecosystems; security updates were switched on through GitHub's API (no cool-down applies to them,
by GitHub's own statement). Nothing auto-merges either way. Protocol §1 and `docs/INTEGRATIONS.md`
say so.

### 2026-12-04 · D-66 · W-5 is split into three: Dependabot, the fast path with the pins and the self-test step, the test-removal check — ruled as W-5 opened

**What needed a ruling.** W-5's stub held six objectives (D-58, D-62) in three separable jobs, and
D-64's size check asks for the smallest piece that can still finish and merge by itself. Two of the
jobs edit the review-gated `.github/workflows/ci.yml`; the Dependabot job does not.

**Surfaced to Beth** with three options: three pieces (recommended; two review sessions), two pieces
(Dependabot, then everything in the workflow file under one review), or keep it whole.

**Her ruling: "Three pieces (Recommended)".**

**What it changed.** `build-plan.md` carries W-5a (Dependabot and the six open PRs; ungated, merges
on green), W-5b (the notes-only fast path, pinned Actions, the self-test step; gated) and W-5c (the
test-removal check; gated), each a stub but W-5a. The queue gains `/review W-5b` and `/review W-5c`
in place of `/review W-5`. W-5's gate changes divide with it: two in W-5b, one in W-5c.

### 2026-12-04 · D-65 · the Prisma skills and the borrowed ideas: none installed, three passages adopted — ruled during W-4c

**What needed a ruling.** D-55 ⑤ adopted "the official Prisma skills plus borrowed ideas", and the
independent review noted that none of those sources had been read. W-4c read each at its source
(shallow clones, 2026-12-04; nothing run or installed). Five of the report's one-line descriptions
were wrong or incomplete, and the Prisma repository has moved on: `prisma-postgres` is now a
deprecated stub and new setups there default to Prisma 8.

**Surfaced to Beth** as one question: as recommended, a walk-through one at a time, or add
nothing. The question itself carried the three skills' verdicts with a reason each and the three
additions in plain words; the declined ideas and their reasons were in the message above it, which
her window may not show beside a question. The layer-1 review raised that, so the declined list was
said back to her in plain text and the merge waited for her word on it.

**Her ruling: "Yes, as recommended (Recommended)".**

**What it changed.** Nothing is installed. Three passages went into homes that already existed:

- **A test's expected value comes from somewhere other than the code under test** →
  `.claude/rules/testing-requirements.md` (mattpocock/skills `72188b2`, the `tdd` skill, MIT; adapted
  closely from its wording).
- **Layer 1's second pass reads the diff against the brief's done-when** →
  `.claude/agents/checklist-reviewer.md`, with protocol §5 saying so (the same repository's
  two-axis `code-review`; its other axis and its fresh reviewers were already here, D-27).
- **Three Prisma 7 facts checked against 7.10.1's generated client** →
  `.claude/rules/bleeding-edge-libs.md`.

**Declined, each for the reason given.** A later session does not re-propose one without a new fact.
The report's §5 marks fourteen ideas "borrow"; one is split below, so there are fifteen verdicts
(two adopted, thirteen declined). Beth was told "fifteen ideas" in session, a miscount.

- `prisma-postgres` (prisma/skills `8bc720f`, MIT, markdown only): a 648-byte deprecated redirect
  to a skill for Prisma's hosted database; this project is on Neon.
- `prisma-upgrade-v7` (36 KB): the move to 7 is finished with nothing left over, and it teaches
  `db push`, `migrate reset --force`, unpinned installs and a `directUrl` config key the
  installed version does not have, against `docs/INTEGRATIONS.md` and CLAUDE.md.
- `prisma-client-api` (40 KB): accurate for 7.10.1 where checked, but generic; its import path,
  adapter (`PrismaPg`), eager singleton and inline `P2002` check all differ from ours, and its
  description triggers on "create", "update" and "delete". 294 bytes in every session's list.
- mattpocock: **tests only at seams agreed with the user** (a question about code interfaces,
  against §8's contract) · **`handoff`** (five sentences saved to the temp folder; D-27's six-point
  note in the work log is stricter) · **`grill-with-docs`** (asks every open question in one
  round; §8 says one at a time; its glossary is `docs/domain/`).
- obra/superpowers `22f0b46` (MIT): **"no completion claims without fresh verification
  evidence"** (§2 step 5 and the pre-push gate hold it; written as an "Iron Law") · **reviewers
  get the diff and a brief, never the history** (already here since W-4a).
- garrytan/gstack `41750a2` (MIT): **the Stop hook**. D-57 already ruled no stop hook. At source it
  blocks once and then lets the stop through, can be waived by the model, and its own README says
  the procedure ran unreliably in a later pilot.
- dietrichgebert/ponytail `ebd8654` (MIT): **the smallest-change ladder** (six rungs, not the four
  described; the reviewer already asks for the smallest change, and its test rule is not
  test-first; A-2's duplication figure is the fact that would reopen it) · **the `shortcut:`
  comment** (a second wart list beside the ledger, hard rule 7).
- trailofbits/skills `149d7b2` (CC BY-SA 4.0, so no text is copied): **differential review**
  (written for smart-contract audits; a caller count by grep with fixed thresholds, and no real
  coverage measure) · **`supply-chain-risk-auditor`** (needs `uv` and Python 3.11, neither here;
  sends `gh auth token` for whichever account is active, which `git-workflow.md` forbids relying
  on; D-58 dropped the scanner it wraps).
- vercel-labs/agent-skills `5a37a63`: **`react-best-practices`** (MIT; 108 KB, performance only,
  not a review reference) · **`web-design-guidelines`** (no licence on the skill; pinned and
  offline as the independent review said; its house style on title case and curly quotes would
  compete with canon, and Impeccable is the design tool).
- blader/humanizer `a32f244` (MIT): **the "AI writing tells"** (33 KB aimed mostly at encyclopedia
  and marketing prose; its rule for replies cuts the reasoning Beth has asked to see; it bans the
  dashes these files use).
- The report's one kept line from a toolkit it skips, "every changed line traces to the request":
  already in `checklist-reviewer.md`.

### 2026-12-04 · D-64 · the size check asks for the smallest complete piece — ruled at the end of W-4a

**What needed a ruling.** During W-4a Beth said: **"We always want to do the smallest possible job
before starting a new session -- that might need to be a rule too. lol"** Protocol §2 step 3's size
check asks only whether a brief can fit one clean session inside the context budget. W-4a did not
write it in, because that item's proof was that no rule was added (D-63).

**Surfaced to Beth** as one question at the end of the session: make it a rule by rewording the
existing size check in W-4b (recommended), keep it a preference, or decide at `/cleanup`. The
wording offered for "smallest": "the smallest piece that can still be finished, checked and merged
by itself, so work is not sliced thinner than is useful."

**Her ruling: "Yes, reword the check (Recommended)".**

**What it changed.** W-4b's brief carries it: the size check in protocol §2 step 3, and
`/plan-feature`'s "one item per session is the unit", ask for the smallest complete piece and
recommend a split when a brief holds separable jobs. One rule reworded in its home, not a second
rule beside it. Until W-4b lands, sessions apply it from this row.

### 2026-12-04 · D-63 · W-4a is split: the outside material becomes W-4c, and W-4a's finish line — ruled as W-4a opened

**What needed a ruling.** W-4a's brief was a stub holding five jobs, and it said to open by making
its done-when literal with Beth. The size check (protocol §2) found three jobs that only move and
merge text already here (one home per rule; the reviewer file; the look-back and the preview-note
shape) and two that bring text in from outside (the three Prisma skills; ideas from eight other
toolkits, none read at its source). The item's safety check is that no ruling changed, and that
proof is only clean if the same change adds no new rules.

**Surfaced to Beth** as two questions, one at a time: the size (split, recommended, or all in one
session), then the finish line for the three inside jobs, read out as six points.

**Her rulings: "Split it (Recommended)"**, and to the finish line **"Yes, that's it
(Recommended)"**. While the build ran she added: **"We always want to do the smallest possible job
before starting a new session -- that might need to be a rule too. lol"** She ruled on that before the session ended: D-64, above.

**What it changed.** W-4a's brief in `build-plan.md` carries the six points as its literal
done-when. **W-4c** (the Prisma skills and the borrowed ideas, each source read first) is briefed
as a stub and queued straight after W-4b, still ahead of any app work (D-56).

### 2026-12-04 · D-62 · the fence's self-test gets its own step in CI, built by W-5 — ruled during W-3

**What needed a ruling.** W-3's `/code-review high` pass found that `check:guards`, the fence's
self-test, runs from the `gate` line of `package.json`, a file not on the review-gated list, so a
PR with only a layer-1 record could drop it. W-3's brief left that line ungated on purpose and said
to raise it with Beth rather than add it.

**Surfaced to Beth** with three options: W-5 adds a CI step that runs the self-test from the gated
workflow file (recommended), gate all of `package.json` now (every dependency update would then
need a fresh `/review`), or leave it.

**Her ruling: "W-5 adds a CI step (Recommended)".**

**What it changed.** W-5's brief gains objective ⑥ and a third gate change. W-3 is unchanged.

### 2026-12-04 · D-61 · what "notes only" means to the review fence: the records — ruled during W-3

**What needed a ruling.** W-3's brief has the merge guard pass a "notes only" PR with no review
record, and refuse other code until its layer-1 record is there, but it never says which files are
notes. Protocol §5 has every PR take layer 1, so the line decides which PRs the fence lets through
unreviewed.

**Surfaced to Beth** as one question with three options: Markdown inside `docs/` only
(recommended: anything Claude follows as instructions, such as CLAUDE.md, the rules and the doors,
steers every later session the way code does); any Markdown file anywhere; or the work log and its
folder only.

**Her ruling: "Docs folder only (Recommended)".**

**Corrected the same session, at layer-1 review.** The checklist reviewer found the recommendation's
own reason did not hold: the session protocol, the security checklist and the build plan are
Markdown under `docs/`, so they would have merged with no review on record. Put back to Beth with
three options: records only (recommended), `docs/` minus those three rulebooks, or the ruling as it
stood. **Her ruling: "Records only (Recommended)".**

**What it changed.** A PR whose every changed file is a record passes the fence with no review
record: `docs/process/work-log.md` and `docs/process/work-log/`, `docs/process/maintenance-ledger.md`,
`docs/process/work-log-archive.md` and `docs/archive/`. Everything else, including CLAUDE.md,
`.claude/`, the protocol, the checklist, the build plan, the codebase docs and the domain and design
docs, needs its layer-1 record. A sensitive path is sensitive whatever its extension. Written into
`merge_guard.py` and protocol §5.

### 2026-12-04 · D-60 · how Beth's data is protected: Neon's paid plan, and files left as they are — ruled during W-7

**What needed a ruling.** Beth's screenshot (2026-12-04): the Neon project is on the **Free plan**
with a **History window of 6 hours**, already the slider's maximum ("Need a larger restore window?
Upgrade your account to get up to 30 days"). Since R-2 every merge migrates production with nobody
in between, and nothing else kept a copy, so damage noticed after six hours was unrecoverable. The
database is about 10 MB (read on the `preview` copy). Chart files and covers (209 `ChartFile` rows
and 132 covers on the copy before the drill reset it, 285 and 171 after) live in R2, which Cloudflare states is built for eleven nines of durability
and also states "does not prevent intentional or accidental deletion"; P8 made deleting a chart
remove its objects on purpose, and no Neon restore brings an object back. R2 shows no versioning;
its bucket locks would refuse the app's own deletes.

**Surfaced to Beth** as two questions. ① The database: Neon's **Launch** plan with the History
window at 7 days and a daily snapshot kept 30 days (recommended; usage-billed with no minimum,
compute $0.106/CU-hour, storage $0.35/GB-month, history $0.20/GB-month, snapshots $0.09/GB-month,
from neon.com/pricing and the plans page 2026-12-04; her use fits under the Free plan's 100
CU-hours today, so at most about $11 a month, likely $2–5; no credential anywhere new, no code) ·
a nightly export job (free, but it needs production's database key and a storage key where a
schedule can use them, against D-16, and is new code) · staying free with Neon's one manual
snapshot before risky changes. ② The files: does she keep her own copies of the chart PDFs?

**Her ruling: "Neon paid plan (Recommended)"** and, on the files, **"Yes, mostly elsewhere"**.

**What it changed.** Beth upgrades in her Neon dashboard from Claude's steps (D-16), sets the
History window to 7 days and a daily snapshot schedule on `production` kept 30 days. No export job,
no credential stored anywhere new, no `.github/workflows/` change. Files: no new protection; the
gap is written down in `docs/INTEGRATIONS.md` ("Backups and restore") and a "safety net for deleted
charts" wish goes to `backlog.md`.

### 2026-12-04 · D-59 · lanes by project default, and the look-back inside `/cleanup` — ruled at Fable's review of the workflow review

**What needed a ruling.** Two parts of D-55 that the independent review would build more simply.
① D-55 ④'s routing was to be written as a model and effort on every queue row. Protocol §1 already
says the queue marks lane exceptions only, each model's default effort is already the routing
(Opus medium, Fable high), and a door cannot fix a session's model, while the project's settings
can set the model every new session starts on. ② D-55 ①'s shape added a monthly `/retro` door.

**Surfaced to Beth** as one question: both simplifications (recommended), either one alone, or
neither.

**Her ruling: "Both (Recommended)".**

**What it changed.** No model or effort column. W-1 sets Opus 5.5 as this project's starting model;
the queue keeps marking only **Lane: Fable**; W-2b's start-of-session brief warns when the row's
lane and the session's model differ. No `/retro` door: W-4 adds the look-back, with its "one change
must be a removal" rule, as a step of `/cleanup`.

### 2026-12-04 · D-58 · the shorter list of security and quality checks — ruled at Fable's review of the workflow review

**What needed a ruling.** D-55 ⑥ adopted about fifteen new checks. The independent review found
the repository is public, so GitHub's secret scanning, push protection and code scanning are free,
and all three were off (checked through GitHub's API, 2026-12-04); that Dependabot's alerts are
already on; and that most of the rest cost upkeep a one-person app does not repay.

**Surfaced to Beth** as one question: the shorter list (recommended), the full list as ruled, or
only GitHub's free features for now.

**Her ruling: "The shorter list (Recommended)".**

**What it changed.** D-55 ⑥ narrows to: GitHub's three free features switched on (W-1); the
test-removal check after a dry run, the docs-only fast path, Actions pinned, Dependabot's cool-down
and grouping, and the six open Dependabot PRs closed or folded into maintenance (W-5); one
click-through test of a deployed preview in WebKit (W-6). knip, jscpd and Stryker on the two
calculators run once, inside the codebase review (A-2), and become standing checks only where a
finding keeps returning. Dropped: gitleaks, osv-scanner, dependency-cruiser, Semgrep, Lighthouse,
and vitest-axe as a workflow item. Each addition that can block a merge is still named to Beth in
its own item before it goes in.

### 2026-12-04 · D-57 · the review fence: session memory, two passes, no stop hook, and the fence's own files gated — ruled at Fable's review of the workflow review

**What needed a ruling.** D-55 ③ adopted a merge guard, fixed-model reviewers and a stop-hook
contract. The independent review found that the horse-database guard the report pointed to is the
unlock file the report also said not to copy (`.claude/run/FFH_REVIEW_PASS`: any session can create
it, and its ledger records Beth typing the unlock "twice for one merge"); that three reviewers per
PR would have changed D-27's "the same two passes every time" without saying so; and that the
fence's own files are on no sensitive list. It also found that D-55 ③ reverses the standing ruling
**D-03** ("no `guard-merge`"), which the workflow review never named.

**Surfaced to Beth** as one question: the simpler fence with its own files protected
(recommended), the simpler fence only, or the fence as the report described it.

**Her ruling: "Simpler fence, and protect it (Recommended)".**

**What it changed.** W-3 builds a merge guard that remembers which session opened a PR and refuses
that session's merge of a sensitive one; nobody creates a file and Beth types nothing. Layer 1
stays two passes (D-27). No stop-hook contract. `.claude/hooks/`, `.claude/settings.json`,
`.github/workflows/` and `.husky/` join the review-gated paths when W-3 merges, so W-3 itself, W-5
and W-6 each stop at `built, awaiting review`. **D-03 is superseded by D-55 ③ as narrowed here**,
and W-3 says so wherever D-03 is cited (protocol §1 and §5, the `/review` door, the path list's
header). What the fence can and cannot do is written down with it: builder and reviewer share one
GitHub account, so it makes a review impossible to forget, not impossible to fake.

### 2026-12-04 · D-56 · every workflow item before more app work — ruled at Fable's review of the workflow review

**What needed a ruling.** D-55 ⑨ put W-1 to W-3 ahead of C-1a and left the rest to be slotted. The
independent review recommended data safety second (since R-2 every merge migrates production, and
the restore window is unknown) and offered features after W-2, with W-3 before F-17.

**Surfaced to Beth** as one question: features sooner (recommended), the fence first as ruled, or
the report's order.

**Her ruling: "I'd like to do ALL these changes and tweaks before beginning more work on the app
please."**

**What it changed.** All of Stage W and the codebase review run before C-1a, in this order: W-1 ·
W-7 (data safety, moved up from last) · W-2a · W-2b · W-3 and its review · W-4a · W-4b · W-5 and its
review · W-6 and its review · A-2 (the codebase review) · then C-1a. Read here as: the codebase
review counts as part of "these changes", as the workflow review's own order had it; Beth can move
it with a word. W-2 and W-4 are two sessions each, by the independent review's size check.

### 2026-12-04 · D-55 · the workflow review's nine decisions: all adopted — ruled after the workflow review

**What needed a ruling.** Beth paused before C-1a for a review of the machinery: sessions start
about 20% full and most process rules rely on memory. The review
(`docs/process/workflow-review-2026-12.md`) found that the eight path-scoped rules load every session
(`globs:` is not a key Claude Code reads; `paths:` is), the log files are about half Prettier padding
and mostly finished history, `/work-item` reads an estimated 50–100k tokens before code, and only
four of about seventeen key rules are machine-checked. Sensitive-core review has nothing behind it:
`review-gated-paths.txt` is read by no tool, and `settings.json` pre-allows `gh pr merge`.

**Surfaced to Beth** as nine decisions, each recommended yes: ① the proposed shape (thin doors, one
home per rule, machine-checked); ② slim the logs and cap the work log in CI (a gate change);
③ unskippable review: fixed-model reviewer agents, a merge guard, a stop-hook contract, with a
GitHub-side review only if the guard leaks; ④ model and effort routing (Opus 5.5 builds; Opus 5.5
high review helpers; Fable 5.2 high for gated `/review`, planning, `/stage-review` and design;
Sonnet 5.5 research; Haiku 5.5 lookups); ⑤ the official Prisma skills plus borrowed ideas, nothing
else installed whole; ⑥ the security and quality checks, staged, each named in its item's brief;
⑦ data safety (Neon window, nightly backup, quarterly restore drill); ⑧ switch off unrelated
connectors and skills for this project, remove the dormant i-have-adhd plugin, measure Impeccable's
hooks; ⑨ W-1 to W-3 before C-1a.

**Her ruling: "I agree with your recommendations on all 9."** She also asked for a second
perspective from Fable in a fresh session before the work starts.

**What it changed.** The queue gains the Fable review session (which also writes Stage W's briefs),
then W-1 to W-3, all ahead of C-1a. W-4 to W-7 and the codebase review are slotted with Beth by that
session. Each gate change in ② and ⑥ is still named in its own item's brief, so Beth sees it there.

### 2026-12-04 · D-54 · a catalogue colour deleted in the app comes back at the next deploy — ruled during `/review C-1`

**What needed a ruling.** A spec gap found at review. D-42's loader adds every missing fixture
row on every deploy, and `deleteThread` (like the bead delete) removes any row outright, so once C-1
is live a catalogue colour Beth deletes is re-added by the next deploy. Before C-1 the seed ran
only by hand, so a deletion stuck. Neither the brief nor the fixtures README said so. Nothing
returns at C-1's own deploy: the `preview` copy of production read `0 added, 495 already present`.

**Surfaced to Beth** as one question: it comes back and the README says so, a permanent removal
being a fixture change (recommended); a deleted catalogue colour stays deleted (a remembered
deletion, a schema change and its own gated item); or park it for `/cleanup`.

**Her ruling: "Comes back; write it down (Recommended)".**

**What it changed.** One rule in `prisma/fixtures/README.md` ("The loader's rules"), in C-1's PR.
No code changed. A remembered deletion is the upgrade if it ever bites, in the same way a stable
key is for renames (C-1 trap ⑤).

### 2026-12-03 · D-52 · the catalogue loader's folder joins the review-gated paths; the fixtures do not — ruled when `/work-item C-1` opened

**What needed a ruling.** Raised 2026-10-25 by `/plan-feature thread catalogues`. Stage C's loader
(`build-plan.md` §Stage C, C-1) is deploy-time code: it runs after `migrate deploy` on every
Vercel build and inserts catalogue rows into that environment's database, the same kind of code as
the deploy step gated in **D-38**. Its folder, `prisma/catalogues/`, matched no line of
`.claude/hooks/review-gated-paths.txt`. The fixtures it reads (`prisma/fixtures/`) are data. A
gate-list change is hers (hard rule 6).

**Surfaced to Beth** as one question: gate the loader's folder and not the fixtures (recommended),
gate neither, or gate both (each catalogue item would then need its own fresh `/review`).

**Her ruling: "Gate the program (Recommended)".**

**What it changed.** `^prisma/catalogues/` joins `.claude/hooks/review-gated-paths.txt` and
protocol §5 in C-1's PR. `prisma/fixtures/` stays ungated, so C-1b, C-1d, C-2 and C-3 stay data
plus a preview and merge on her word.

### 2026-12-03 · D-53 · C-1 splits: the line in the label, the sorter and the two stale texts become C-1a — ruled at C-1's size check

**What needed a ruling.** Protocol §2's size check. C-1's brief (loader, schema and migration with
its data steps, the null state in every reader of four colour columns, the sorter, the line in the
label on seven surfaces, two stale texts, the fixtures README, a two-pass rehearsal and a preview)
cannot fit one session inside D-14's budget. The brief's trap ⑨ names the label as the seam.

**Surfaced to Beth** as one question: split off the line-in-the-label, the sorter and the two stale
texts as C-1a after C-1's review (recommended); split the label only (the brief's own seam); or
keep it whole.

**Her ruling: "Split off C-1a (Recommended)".**

**What it changed.** C-1 keeps the loader, the deploy step, `seed.ts`, the schema and migration
(four nullable colour columns, `Bead.line`, the mark's two columns, "Size not listed", the eight
marks), every null reader, the fixtures README and the rehearsal. **C-1a** — ungated, UI-touching,
preview before merge — takes the sorter (`naturalSortByCode` to a true natural order), the line in a
thread's and a bead's label on every surface the brief lists, and the two stale texts. It runs after
`/review C-1` and before C-1m and C-1b: C-1b's suffixed codes need the sorter, and C-1b's lines are
told apart only by the label (brief trap ⑥). `build-plan.md` and the queue follow.

### 2026-11-02 · D-51 · discontinued colours: the mark and its substitute, Kreinik's missing sizes, which DMC colours, and the rest of DMC's list — ruled during `/plan-feature discontinued colours`

**What needed a ruling.** D-43 ④ said discontinued colours load, visibly marked, and asked this
session to plan the mark, Kreinik's substitutions table and Beth's DMC wish. Reading the sources
turned up two problems the plan did not know about. **Kreinik:** its size matrix has no row for a
discontinued colour, so "exactly the colours the chart marks for each size, discontinued ones
marked" could not be built for 33 of the 36 colours of the kinds she uses (32 after layer-1 review)
(`build-plan.md` §Stage C, the paragraph under the sources table). The plan's "greys out
discontinued colours" was wrong too: page 1's grey is on cords and 9132 only. **DMC:** nothing
checkable comes from DMC. Stitchers' lists name the sixteen colours of 2013 (3880–3895, her 3887
among them) and seven older colours, which are already in the catalogue. An eighth, 868, may never
have been a DMC number, and the fixture gives it 869's name. (Two things the session first told her
here were wrong; see the corrections below.)

**Surfaced to Beth** in four questions, option labels as she saw them. On the preview copy of her
data, 504 is on one project and 3887 on two, all unstarted; the other seven are on none.

1. **The mark:** "Beside the mark (Recommended)" — the word "Discontinued" with the substitute under
   the name, shown to her as a mock ("DMC 3887 Very Dark Lavender [Discontinued] / Usual swap: 208"
   and "Kreinik · Very Fine #4 Braid · 5525 Lemon [Discontinued] / Kreinik suggests 5725 Lollipop
   Lemon") · "Only in the edit form". Both options assumed a tick box and a note box on the edit
   form, threads only, and left out the stats page.
2. **The 33 Kreinik colours with no size:** ""Size not listed" group (Recommended)" — a fourth
   Kreinik group holding each once, the skein figure typed by hand if she uses one · "Put them in
   all three sizes" — 99 entries, some of them sizes Kreinik never made · "Leave the 33 out".
3. **DMC's eight:** "Seven, not 868 (Recommended)" · "All eight" · "None of them".
4. **How much of DMC's list:** "The 16 only (Recommended)" — the variegated, Variations and Light
   Effects threads to the wish list · "The 16, then the rest" — those get their own planning session
   straight after, ahead of Mill Hill, because facts from her are needed first.

**Her rulings:** ① **"Beside the mark (Recommended)".** ② **""Size not listed" group
(Recommended)".** ③ **"Seven, not 868 (Recommended)".** ④ **"The 16, then the rest"**, against the
recommendation.

**What it changed.** **C-1** is re-briefed: `Thread.discontinued` and `Thread.substituteNote`, the
"Size not listed" line (length unknown, THR-011; used whole, THR-013), and the marks on 3887 and the
seven, all in its migration, because the loader only inserts. **C-1m** is a new ungated item for the
screens and the tick box, so C-1 stays one session. **C-1b** loads 026L, 027L and 029L into her three
lines on an archived Kreinik chart's stars, the other 33 once each under "Size not listed", and marks
051F–055F as temporary. **C-1d** is a new data item for DMC's sixteen. A new queue row,
`/plan-feature DMC's other threads`, sits ahead of C-2. This also closes D-45's note: 3887's mark
reaches the row that already exists, and its discontinued status rests on Beth's own word (D-45 ②)
and the lists. Order: C-1 → `/review C-1` → C-1m → C-1b → C-1d → `/plan-feature DMC's other threads`
→ C-2 → C-3 → F-16b. 868 went to the maintenance ledger.

**The session's calls, not hers, open to her on the previews.** Threads only. The substitute is free
text, not a link to another thread, because Kreinik's entries are often sentences. 3887 keeps her name, "Very Dark Lavender". She was told the names
would come from a 2013 review; **that review leaves 3890 and 3891 unnamed**, so those two are Lord
Libidan's. **None of this is a domain fact:** the lists stay cited sources in `build-plan.md` and the
fixtures README, as D-42 set up, and nothing goes into `docs/domain/`.

**Corrections the same session, after layer-1 review of PR #161.** Two statements put to Beth were
wrong, and each went back to her:

- **⑤ The replacements.** She was told the lists agree on one usual swap for each of the sixteen
  (3887 → 208) and that the swaps come from stitchers, not DMC. Lord Libidan says DMC gave out the
  lists itself, and that a newer one (about 2023) differs from the older on 11 of the 16 (3887 →
  3837). Put to her: "Show both (Recommended)" — newer first, "Usual swap: 3837 or 208" · "Newer list
  only" · "Older list only". **Her ruling: "Show both (Recommended)".** The mark's mock she chose in ①
  showed the older swap alone.
- **⑥ The eight.** She was told one site calls them "never actually discontinued". That quote is
  about a 1990s test set; the same article says the eight were officially discontinued in 2015, and
  DMC told stitchers 868 "does not, and has never existed". Put to her: "Yes, seven, not 868
  (Recommended)" · "Change it". **Her ruling: "Yes, seven, not 868 (Recommended)".**

**The review's other finds, as the session's calls, open to her on the C-1b preview.** 9132 Lemon
Grass is starred on the 2021 chart (Blending Filament and #8), so it goes there under ②'s own rule,
and "Size not listed" holds **32**, not the 33 she was told. 033L and 042L left Kreinik's matrix
with no entry in its discontinued table; they load, marked, in the three lines the archived charts
star, with a note saying only that. DMC's sixteen go into the existing DMC fixture rather than a
file of their own: the reason given for a second file (a test that would loosen) was wrong. The
mock in ① showed "Very Fine #4 Braid · 5525 Lemon"; 5525 has no size, so it lands under "Size not
listed".

### 2026-11-01 · D-50 · the CodeRabbit trial ends: switched off — ruled during `/review F-19`

**What needed a ruling.** D-33 set a trial of three gated reviews with CodeRabbit asked for a
second opinion, and its rule: no real catch the others missed → switch it off; at least one → Beth
rules on keeping it. `/review F-19` was the third run, so the tally in `notes.md` went to her.

**What was put to her.** The three-review record: R-2 — 1 finding, real, in neither layer 1's
record nor the review's own pass, a wrong number in a comment and a doc, not code; F-16a — 2
findings, both real, both already in our own record (one widened a known case); F-19 — 2 findings,
one not real (it read `calculateSkeins` where the migration mirrors `threadNeed`), one real but
already on the backlog from the F-16a review, where it corrected the builder's dismissal reason. In
three reviews it found no code or data defect our own layers missed; each run costs a request, a
wait of several minutes and a tally step. Options: "Switch it off (Recommended)" · "Keep it".

**Her answer.** "Switch it off."

**What it changed.** CodeRabbit leaves the review layers. Switching off is removing the app from the
repository — a GitHub setting, done in Beth's browser with her OK, the dialog shown to her first —
and only once it is confirmed gone are `.coderabbit.yaml` deleted and the trial wording retired:
protocol §5's CodeRabbit paragraph, the `/review` skill's line, the tally note in `notes.md`, and
the trial mentions in `build-plan.md` and the work log's status table. Deleting the file first
would leave the app running on its defaults (every PR reviewed once the repository has 10 stars,
descriptions rewritten). Queued as `Switch off CodeRabbit` (`chore/coderabbit-off`): a review's
branch carries one concern, so none of it happens on F-19's.

**Carried out 2026-11-02.** The app's access was "All repositories", which also covered
`ffh-horse-database`, and this ruling covers only the tracker, so it was narrowed rather than
uninstalled: "Only select repositories", with `ffh-horse-database` the one selected. Beth saved it
herself in Safari, her choice, because the Claude extension was not connected; her screenshot was
checked before she pressed Save, and GitHub then reported the installation as `selected`. GitHub's
page says an app keeps read-only access to public repositories, which is no more than anyone has.
The app's pending request for updated permissions was left unanswered. Whether it stays on the
horse database is outside this ruling. The tally moved to `docs/process/work-log-archive.md`.

### 2026-11-01 · D-49 · saved figures follow the length Beth cuts: every calculated need recomputed from today's settings — ruled during `/work-item F-19`

**What needed a ruling.** F-19's opening question. A cut change moves a figure only when it is
worked out again, so did the saved figures follow? D-40 ③, as corrected, had kept DMC rows as saved
because a saved need could disagree with its project's settings, and the open 2026-10-25 ledger row
said fixing that needs her ruling on which value is right.

**What was put to her,** read from the `preview` copy she reset from production that day: 2,183
thread lines on 132 projects; 1,457 calculated figures on 91 of them (a stitch count, not marked);
**1,440 match today's maths**, and 23 of those, on 15 projects, drop by one skein at her cut, none
with thread in hand against it; **17 do not match**, on Nara Forest with Deer (13), Mini Mountain (3)
and Fairy Forest (1). All 17 match the maths at 18-count. That is the session's arithmetic, not a
fact, and they were put to her as "look worked out for 18-count". No project has a fabric linked and
all 132 sit on the default settings, so a recompute reads them at the 14-count default. Options:
"Move only the 23 (Recommended)" · "Leave every saved figure" · "Recompute everything", which said
34 figures change, 23 down by one and 11 up by 1 or 2, mostly Nara Forest with Deer (52 to 61 skeins
in total), that those rises come from the 14-count default rather than her cut, and that a number
typed into the add-a-supply row saves without its mark, so it cannot be protected.

**Her answer.** "I'd like to recompute everything so it matches the fabric. So if the three that
would have worked at 18 count aren't actually saved as 18 count, then they should be recalculated
for the 14 count default. Nothing in the app right now is actively being stitched or kitted while we
work through these so none of them are assigned fabric, etc. Is there a way to recalculate everything
if they ARE assigned to 18 count fabric without clicking recalculate on each line?"

**What it changed.** ① F-19's migration recomputes every `ProjectThread` with a stitch count, not
marked, on a line the calculator can read, from its project's settings today: the rows the supply
table reworks when a setting changes. On the reset copy that is **35 figures**: the 34 put to her
plus Arctic Owl 3's DMC 310, 30 to 22 (D-47). ② **It answers the ledger row's question:** where a
stored setting and a saved need disagree, the stored setting wins. ③ **Her question, answered in
session:** choosing a fabric on a project's Supplies tab reworks every calculated line on that
project, no clicking per line; a marked line stays. Choosing one anywhere else does not, which is
the rest of that ledger row, queued as `/broken fabric link keeps old figures`. She was told about
the Fabric page and Pattern Dive; **the chart edit form has the same gap (the row names
`updateChart`)**, found after she was told, and her close says so. ④ **Claude's call, within the
brief:** the cut lives on the line, `ThreadLine.cutLengthInches Int?`. A cut chosen by strand
structure, which the F-16a note expected, would give any six-strand line of a brand she has not
described 24 inches (D-44, hard rule 5). So F-16b's third opening question fires.

### 2026-11-01 · D-48 · a bead line keeps no count — ruled during `/broken bead need not saving`

**What happened.** A bead's or specialty item's Need would not save on a project page, because every
Need save carried the typed mark and only thread lines have a place for it. That half was a plain
defect. The "Bead count" box was the contradiction: `CROSS_STITCH_TRACKER_PLAN.md` §4.2 and §5 give
every supply link a stitch count "if known", and DesignOS's README says the same, but DesignOS's own
bead rows and `types.ts` show none, and `ProjectBead` has no such column. The box had been live since
the table was built: changing it on a saved bead failed, the add row threw the number away, and a
bead row always read 0. Nothing was worked out from it, since a bead's Need in packs is always typed.

**Put to Beth.** Remove the box (recommended), or keep it and save it as a note, which needs a
database change, its own build and a separate review. Her choice of removal was worded to approve
changing the tests that expected the box.

**Her answer.** "Remove the box (Recommended)".

**What it changed.** ① A bead line shows Need and Have, like a specialty item: `--` where the count
was, no arrow, and the add row goes straight to Need with its 1 selected, so typing replaces it.
The new-chart form's supply total counts threads only, as the edit page always did, so a count left
in an older draft stays out of it. ② `addBead` takes no count on any adapter.
③ `updateProjectSupplyQuantity` refuses a stitch count or typed mark on a bead or specialty line, so
it cannot report a save it did not make. ④ **The plan's wording stands as written, and this ruling
supersedes it for beads**, as D-35 does for "Kitted". A bead count coming back is a planned feature,
and working packs out from one would need a pack-size fact from Beth first.

**Tests, on the record (hard rule 2).** None deleted or skipped. Five were rewritten to expect the
opposite, under her approval: in `supply-table-data-row.test.tsx`, "renders stitches EditableNumber
for BEAD type (shows bead count)" and "renders arrow icon for THREAD and BEAD types, hidden for
SPECIALTY"; in `supply-table-add-row.test.tsx`, "renders quantity input for BEAD type after item
selection"; in `use-supply-table.test.ts`, "selecting a BEAD item returns focusTarget 'stitches'" and
"commitRow calls adapter.addBead with (beadId, quantity, need) for BEAD". One pinned the defect and
now expects the right payload: "maps SPECIALTY to lowercase 'specialty'" in
`server-action-adapter.test.ts`. The adapter tests' `addBead` calls lost the count argument.

### 2026-10-31 · D-47 · the six marked needs: a way back, and a cleanup — ruled during `/broken need marked as typed`

**What happened.** Opening a thread's Need cell and leaving it marked the need as typed by hand, so
it stopped following the calculator for good, with nothing on screen to undo it. PR #151 fixes the
cell. Six lines on the reset `preview` copy already carried the mark, out of 2,183, and only Arctic
Owl 3's DMC 310 read a wrong figure (30, where today's calculator gives 23). The options put to Beth
were a "back to calculated" button, a one-time cleanup, or leaving them.

**Her answer.** Both, against the recommendation of the button alone: "Build the button but also
clean up the ones that are already like this. I didn't manually change any of the estimated skeins
on purpose."

**What it changed.** ① The button is queued as `/tweak back to calculated`, the next session; the
backlog row carries it. ② **All six marks clear**, so the question of which ones she typed is closed.
③ **Only Arctic Owl 3's DMC 310 changes number.** Censored Eggplant's DMC 327 already matches. The
four with no stitch count keep theirs (Pink Clouds' 2, 2 and 3, Violet Tulip's 1): the calculator
has nothing to put in their place, and clearing the mark loses nothing, because a stitch count
entered later now works the need out. That is Claude's call on the data, told to Beth. ④ **The
cleanup goes in F-19's migration, not its own.** Changing production's data is a migration, which is
gated, and F-19 is the next gated item, so this adds no review session. It also has to land by then
regardless: F-19's recompute would skip these lines, and Arctic Owl's figure would otherwise change
twice. It takes F-19's figure, not 23. The six row ids are in F-19's brief.

### 2026-10-31 · D-46 · F-16a's migration is not safe for the code it replaces — fix forward only, a one-off exception — ruled during `/work-item F-16a`

**What contradicts what.** `docs/INTEGRATIONS.md` (Migrations) and protocol §9's recovery step
hold that every migration is safe for the code it replaces, which is what makes `git revert` of a
bad merge survivable. PR #150's layer-1 review found F-16a's migration is not: `Thread.lineId`
becomes required with no default, so the previous code cannot create any thread (catalogue form,
quick-add, chart form); and `ProjectThread.quantityRequired` becomes nullable, so a need made
unknown after deploy reaches previous code that compares it as a number — the old shopping list and
cart read `acquired >= null` as in hand, and the old `updateSupplyAcquired` clamps with
`Math.min(n, null)`, storing 0 acquired. Neither can be made safe without giving up the feature:
an unknown need is the point of the item. On deploy itself the exposure is the seconds between the
migration and the traffic switch, and production holds no unknown need at deploy (the trap ⑬
re-read and the preview build's read-back, 2026-10-31).

**Surfaced to Beth** as one question; option labels as she saw them: "Fix forward only
(Recommended)" — if F-16a ever has to be undone, the cure is a quick fix rather than a plain
switch-back; recorded as a one-off exception, checked again at review · "Add a partial safety net"
— a database trigger so the old version could still add threads, which still cannot stop the old
shopping list reading unknown lines as bought · "Park it for /cleanup".

**Her ruling: "Fix forward only (Recommended)".**

**What it changed.** Nothing in the code. PR #150 states that F-16a is fix-forward only: a
production problem after its merge is cured by a `fix/` branch, not by reverting the squash commit
(a revert would leave thread creation failing until a fix ships). `/review F-16a` checks the
exposure again before merging. The rule itself stands for every other migration — this is not a
change to it.

### 2026-10-31 · D-45 · production's data seen: F-16a writes no skein maths in the database, and DMC 3887 moves under DMC — ruled during `/work-item F-16a`

**What needed a ruling.** F-16a opens by seeing production (its first scope bullet, trap ⑫), and
its size check fired again (trap ⑭ names the seam: the recompute). Beth reset the Neon `preview`
branch from production on 2026-10-31 (the "Reset data" dialog shown to the session first — "All
databases and roles on `preview` will be replaced with the latest data from `production`"), and the
session read it, read-only (`BEGIN READ ONLY`): **migrations** — the March one, the baseline and
`pipeline_check`, all finished; **brands** — DMC (`THREAD`, 496 colours), "Custom (Thread)"
(`THREAD`, **one** colour: 3887 "Very Dark Lavender", added 2026-10-26) and Mill Hill (`BEAD`,
no beads); **no brand named or near-named** Kreinik, Weeks, Gentle Art or Anchor, of any type, and
**no specialty items at all**, so trap ①'s stop-and-asks do not fire; **project thread lines** —
2,116 across 129 projects: DMC 2,114 (1,457 with a stitch count, 6 overridden, 1,455 calculated),
"Custom (Thread)" 2 (both 3887, stitch counts 16 and 131, need 1, calculated); every project with
thread lines has its strands within 1–6, none over two and no fabric linked. **So the only saved
figures F-16a's recompute would reach are the two 3887 lines — and only by making them unknown.**
No saved figure sits on a line whose length changes (Weeks Dye Works, The Gentle Art and Kreinik do
not exist until the migration creates them), so the formula half of the recompute — the skein maths
written a second time in SQL, and trap ⑩'s rehearsal proving the two agree — has nothing to work on.

**Surfaced to Beth** in two questions, then one follow-up; option labels as she saw them.

1. **The recompute:** "Drop it (Recommended)" — any figure on a line whose length is unknown or
   changed reads "unknown" instead (today only the two 3887 lines), re-typing the stitch count gives
   the right number, the build re-checks before the preview runs that there are still none, "on your
   data the result is the same as the full plan" · "Build it anyway, later" — the database maths as
   insurance, split off into its own reviewed follow-up.
2. **3887:** "Yes, it's DMC (Recommended)" — moved under DMC, its two lines keep their figures ·
   "No, it's another brand" · "Leave it as is".
3. **Follow-up** to her answer on 2: "Move it now (Recommended)" — F-16a moves 3887 under DMC, and
   the discontinued-colours plan gets a note that it is already there and needs the mark · "Wait for
   that work" — it reads unknown on two projects until then.

**Her rulings:** ① **"Drop it (Recommended)".** ② "It's DMC - but one of the discontinued colours
that we have planned to add at some point." ③ **"Move it now (Recommended)".**

**What it changed.** F-16a is re-briefed in `build-plan.md`, and is **one fresh session — no split,
no follow-up item** (trap ⑭ resolved). Its migration does **no skein maths**: every `ProjectThread`
with a stitch count, `isNeedOverridden = false`, on a line that is not 8 m six-strand gets an
**unknown** need — the same rule as D-40 ③, as corrected, with "recomputed" replaced by "unknown";
re-entering the stitch count works it out from the line. Trap ⑩'s SQL-against-TypeScript rehearsal
is retired with it; the migration is still rehearsed on a local Postgres 17. The migration also
**moves 3887 from "Custom (Thread)" to DMC**, only where DMC has no 3887 of its own, so its two lines
keep their saved needs. F-16a relies only on "it's DMC" — Beth's correction of her own entry, a
data ruling. That 3887 is _discontinued_ is a claim about DMC's range, not a domain fact here
(`/stitch-fact` owns those): **`/plan-feature discontinued colours`** takes it from its documented
source or a `/stitch-fact` before relying on it. For that plan too: 3887 is already a DMC colour,
unmarked, so a catalogue that adds missing rows only will skip it — the mark has to reach colours
that already exist. F-19's own recompute question is unchanged; its references to F-16a trap ⑩
are annotated. The layer-1 review of PR #149 then made the build's pre-push check firm: Beth resets
`preview` once more before the push (a re-read without a reset sees nothing new), any other "Custom
(Thread)" thread goes to her, a failed check is a stop-and-ask, and `/review F-16a` asks again
before merging (F-16a trap ⑬).

### 2026-10-29 · D-44 · Beth's cut length contradicts the skein formula's 18-inch cut — fixed in its own item after F-16a — ruled during `/stitch-fact`

**What contradicts what.** THR-006's 255, and every figure F-16a's trap ⑪ pins, rests on the cited
source's 18-inch cut with 15 inches stitched. Asked Q-008, Beth said she cuts about 24 inches of
floss and loses about 3 ("reasonable, if generous"), and cuts Kreinik "much shorter - 12-18"", also
losing about 3 (THR-016). A domain fact that contradicts a calculator constant is drift plus a fix
item (protocol §7).

**Surfaced to Beth**, with the effect in plain figures: switching makes a DMC or Anchor skein about
7% more useful (the app tells her to buy slightly more than she needs), a Weeks Dye Works or Gentle
Art skein about 2% less, and Kreinik about 5% more. **That Kreinik figure was wrong.** It was put
to her before she said she cuts Kreinik shorter, and with her cut the app's Kreinik figures are up
to about 10% short. She was told so in-session, before the two Kreinik questions below. _(That 10%
is the 12-inch end of her range. At the 15 inches she then chose, it is about 7% at most — Very
Fine #4 Braid 7%, Blending Filament 4%, Fine #8 Braid 1%. Caught at layer-1 review of PR #148 and
told to her at the session's close.)_ Options:
"Small item after F-16a (Recommended)" — F-16a keeps 18 inches, so "DMC numbers unchanged" still
proves its rebuild broke nothing; a follow-up then switches, seen before and after on a preview ·
"Inside F-16a" · "Leave it at 18 inches". Then, for that item, Kreinik's figure from her 12–18 inch
range: "15 inches, the middle (Recommended)" · "12 inches, the short end" · "18 inches, the long
end"; and Kreinik's loss: "About 3 inches too" · "Less than 3" · "More than 3" · "Not sure".

**Her rulings:** ① **"Small item after F-16a (Recommended)"**. ② **"15 inches, the middle
(Recommended)"**. ③ **"About 3 inches too"**.

**What it changed.** New item **F-19** in `build-plan.md` Stage F (gated: the skein calculator),
queued straight after `/review F-16a` with its own review, then R-3. **F-16a is unchanged in
substance:** it builds on 18/15 on purpose and cites THR-016 as the figure F-19 adopts; the figures
its trap ⑪ pins are F-19's to change, by this ruling. Q-008 struck. F-19 opens by putting the
saved-needs question to her, since D-40 ③'s correction reasons about a cut change as it did about
a length change. **Which lines take which cut:** 24/21 for the six-strand floss lines she has
described (DMC, Anchor, Weeks Dye Works, The Gentle Art — THR-008, THR-009); 15/12 for every Kreinik
line, since she said it of Kreinik, not of particular lines; any other brand has no cut until she
gives one — her general "about 24 inches usually" was not put to her for those brands, so that
joins Q-009. `/review F-19` is now the third gated review, so the CodeRabbit trial's third
run and its tally move there from `/review C-1` (protocol §5: whichever gated review runs third).

### 2026-10-29 · D-43 · the catalogue facts: the three Kreinik lines get colour lists (corrected the same session), Kreinik's full names, discontinued colours loaded and marked, the mark planned before the loader — ruled during `/stitch-fact`

**What needed a ruling.** Stage C's `/stitch-fact` row (D-42) asked which Kreinik lines Beth uses,
what she calls them, and what happens to the colours Kreinik's chart marks discontinued. Her answers
about Kreinik itself are facts (THR-012–THR-015); what she decided for the app is recorded here.
She raised one of them herself: "I don't know if those should be added manually? Or if all the
lines should be added in preparation for maybe eventually opening things up to multiple users?"

**Surfaced to Beth**, option labels as she saw them. The multi-user point was answered inside the
first question: the app is built for her alone, opening it to others would be its own project, and
adding Kreinik sizes then is a small job.

1. **Which Kreinik threads get a colour list:** "The ones I use (Recommended)" — Blending Filament,
   Very Fine #4 and Fine #8 braid, plus any ticked next · "Every size on the chart" — all ten, with
   001 Silver showing up to nine times in a search · "Only filament and #4" — #8, ribbons and the
   rest typed in by hand when a project needs them.
2. **Other sizes her projects have needed** (pick any): 1/16″, 1/8″, 1/4″ ribbon · "None of these".
3. **Names:** "Kreinik's full names (Recommended)" — Very Fine #4 Braid, Fine #8 Braid, Blending
   Filament · "Short names" — #4 Braid, #8 Braid.
4. **Discontinued colours:** "Load them (Recommended)" — a list kept with the catalogue, no mark on
   screen · "Leave them out".
5. **On her answer to 4, where the mark is planned:** "Plan it before the loader (Recommended)" — a
   short `/plan-feature` (the mark, Kreinik's suggested substitutes, DMC's discontinued colours)
   before C-1, so the mark's field joins C-1's database change rather than needing its own review ·
   "Plan it after Kreinik loads" · "Load them unmarked for now".

**Her rulings:** ① **"Only filament and #4"**, against the recommendation — **corrected the same
session, see ⑥**. ② "None of these" — asked as an add-on to ①'s colour lists, after she had written
that "a few projects also need … some of the ribbons", so it records no more colour lists, not that
she never uses ribbon; she gave no ribbon width. ③
"Kreinik's full names (Recommended)". ④ In her own words, neither option: "Load them, but we should
find a way to visually identify them so I know they'll be hard to find and can find a substitute.
By the way, we didn't load the DMC discontinued/hard to find threads and we should probably queue
that at some point too." ⑤ "Plan it before the loader (Recommended)".

**Correction to ①, the same session.** Option ①'s description promised that #8 and ribbon colours
would be "typed in by hand when a project needs them". Layer-1 review of PR #148 found that F-16a
refuses a new thread in a brand with several lines until F-16b, twelfth in the queue, after all
three catalogues — so her #8 projects could not have recorded their #8 colours for that whole
stretch. Put back to her: "Add #8 to the Kreinik list (Recommended)" — Fine #8 Braid gets its colour
list in the same Kreinik item, no extra session, each colour shown up to three times in a search ·
"Keep it, wait for F-16b". **⑥ Her ruling: "Add #8 to the Kreinik list (Recommended)".** Ribbon
colours still wait for F-16b, which is where a ribbon line can first be added.

**What it changed.** **F-16a** still creates the three Kreinik lines D-40 ⑤ set up, now named
**"Blending Filament"**, **"Very Fine #4 Braid"** and **"Fine #8 Braid"** (THR-012). Those exact
strings are what C-1b's fixture must match. It creates **no other Kreinik line**: the ribbon D-40
mentioned is hers to add when a project needs one (F-16b) — she gave no width, which D-40 left
hers — length unknown (THR-011). **C-1b** loads colours into all three lines (⑥). **Discontinued
colours load, marked.** The plan had no
field or screen for that, so a new queue row, `/plan-feature discontinued colours`, sits before C-1.
It plans the mark, whether Kreinik's "Discontinued colors & suggested substitutions" table is
shown, and her DMC wish (no source for DMC's discontinued colours has been looked for yet). It
re-briefs C-1 if the mark needs a column in C-1's migration. Until it lands, C-1b's rule for
discontinued colours is "loaded and marked, as that plan says". The DMC wish sits in `backlog.md`
until that session takes it.

### 2026-10-25 · D-42 · the supply catalogues: three makers, Kreinik first after F-16a, no stand-in swatches, the whole Mill Hill sheet — ruled during `/plan-feature thread catalogues`

**What needed a ruling.** D-41 sent the catalogue wish to a planning session before F-16a. Beth
opened it with "Let's work on /plan-feature thread catalogues" and added, mid-session: "and we
should build in bead catalogues to the plan too since they're related." Four decisions were hers:
which makers, the order (D-41 said the order comes back to her if a catalogue has to follow F-16a —
and Kreinik does, because a Kreinik colour belongs to a size and the sizes are F-16a's thread
lines), what a colour shows when its maker publishes no colour value, and whether Mill Hill loads
whole. The session found and checked the sources first: Kreinik's official chart (names every
colour, says one number spans its sizes, gives no values; the session read only its first page and missed the per-size availability matrix on page 2 — caught at layer-1 review, see below); Wichelt's
official Mill Hill inventory sheet (~500 beads, twelve lines, codes and names, dated 2010, no
values); for Anchor no official list online, and a dataset (no licence file; "ISC" in its `package.json`) reconciled from Anchor's
colour card with eight doubtful colours tagged. Sources and what each lacks are tabled in
`build-plan.md` §Stage C.

**Surfaced to Beth** in one round; option labels as she saw them.

1. **Catalogues** (pick any): "Kreinik (Recommended)" · "Mill Hill beads (Recommended)" · "Anchor
   (Recommended)" · "Hand-dyed brands later" (Weeks Dye Works, Gentle Art, Classic Colorworks and the
   rest: a second planning session).
2. **Build order:** "Kreinik first (Recommended)" — F-16a, its review, then the loader with Kreinik
   (one review), then Mill Hill and Anchor as data with previews, then F-16b · "Beads first" — the
   loader with Mill Hill now, F-16a, Kreinik with the loader extended (a second review) · "Everything
   after F-16b".
3. **Swatches** where the maker gives no value: "No swatch (Recommended)" · "Read off Kreinik's
   chart" (a script reads an approximate colour from each photographed swatch; beads still none) ·
   "Borrow the nearest DMC" (via the Mill Hill–DMC conversion chart).
4. **Mill Hill:** "The whole sheet (Recommended)" · "Only the lines I use".

**Her rulings:** ① **Kreinik, Mill Hill beads, Anchor, and "Hand-dyed brands later"** — all four
chosen. ② **"Kreinik first (Recommended)".** ③ **"No swatch (Recommended)".** ④ **"The whole sheet
(Recommended)".**

**What it changed.** **Stage C** in `build-plan.md`: C-1 (the loader + Kreinik; gated), C-2 (Mill
Hill), C-3 (Anchor), C-4 (hand-dyed, not briefed). The queue: a `/stitch-fact` row heads it (the
Kreinik lines Beth uses and their names; the cited-source facts the briefs lean on), then F-16a,
its review, R-3, C-1, its review, C-1b, C-2, C-3, then **F-16b, which now follows C-3** — the session's
reading of ruling ②'s option text, which placed the brand form last. **F-16a and F-16b re-briefed**
(D-41 allowed it; the catalogue plan's version wins): every thread belongs to a line with
uniqueness per line and code; F-16a creates every Kreinik line Beth names, length unknown where
she gave none; the line-in-the-label and the two stale Kreinik texts moved from F-16b to C-1.
**Ruling ③ reaches Anchor too:** the dataset's RGB are its own "screen approximations", not a
maker's value, so Anchor loads without swatches as well; the declined options are in `backlog.md`
as a later `/tweak`. **Ruling ④'s consequence:** "Royal Blue" is seven Mill Hill beads, so a bead
gets a line (a text column, C-1) shown in its label. **The mechanism was the session's call, not
hers, recorded here so it is on the record:** a catalogue is a fixture applied at deploy, missing
rows only, by one gated loader that never creates a brand or a line and never fails a build (it
skips a catalogue it cannot place, with a log line) — not a migration per catalogue, which would
cost a `/review` each and could jam deploys (D-37). The CodeRabbit trial's third review moves from `/review F-17` to
`/review C-1` (protocol §5: whichever gated review runs third). One gate-list question is open above.
**Layer-1 review of PR #146 then corrected the plan in three places:** the deploy step writes rows
while the outgoing code still serves (`INTEGRATIONS.md`), so the first rows with no swatch must land
one deploy after the code that shows them — the Kreinik data split off C-1 into **C-1b**, and
"Kreinik first" means C-1 then C-1b, five sessions from here rather than the four the option text
said (the order itself is unchanged); the Kreinik chart's second page is a per-size availability
matrix, so each line loads exactly the colours the chart marks for that size and the over-inclusion
the session had described to Beth as forced never was; and the Anchor dataset has no licence file
(a one-word `package.json` field only), so C-3 opens by putting the basis to her. **D-42 ③ departs
from `CROSS_STITCH_TRACKER_PLAN.md` §4.2**, which gives each thread and bead a swatch ("hex value or
image"); the plan line stays as written, as D-35 and D-40 left theirs.

### 2026-10-25 · D-41 · the thread catalogues are planned before F-16 is built — ruled during `/work-item F-16`

**What needed a ruling.** Answering D-40's Kreinik question (round 1), Beth asked: "Should the first
step in this be populating the database with the kreinik stock first? We wanted to bulk add these
large thread/specialty thread catalogues, right?" They are in her plan, but only as a future idea:
`CROSS_STITCH_TRACKER_PLAN.md` §9 ("Additional supply brand pre-seeding: Mill Hill bead catalog,
Kreinik catalog, Anchor thread catalog — pre-seeded like DMC if catalog data is available") and the
source question in §10 item 4. Neither the build plan nor the backlog carried them.

**Surfaced to Beth** (round 2, alongside D-40 ⑤), with three reasons for building F-16 first: a
Kreinik catalogue needs F-16's lines to load into ("today the app would refuse 'Kreinik 001' twice,
so #4 braid 001 and #8 braid 001 can't both exist yet" — **that example assumed Kreinik reuses colour
numbers across lines, which is not a recorded fact**; trap ② of F-16 sends it to `/stitch-fact` if
the build needs it); a catalogue needs a trustworthy source for codes, names and swatch colours,
which §10 left open; and F-16 fixes figures that go wrong the day she adds a non-DMC thread. Options:
"Plan it right after F-16 (Recommended)" · "Plan it after the current queue" · "Catalogue first,
before F-16" ("Plan it now and build F-16 after. The catalogue would have to wait for, or include,
the thread-line change anyway.").

**Her ruling: "Catalogue first, before F-16".**

**What it changed.** A `/plan-feature` session for the catalogues (Fable lane) is the queue's top
row, ahead of F-16a — superseding D-36's "Right after R-2" for F-16. **The build order is still
hers:** she voted for the catalogue first, so if planning finds the catalogue build has to follow
F-16a (it needs the thread lines), that session puts the order back to her rather than leaving
F-16a where this session queued it. It may re-brief F-16a and F-16b; its version wins. The wish is
in `backlog.md` (Feature wishes) in Beth's words.

### 2026-10-25 · D-40 · F-16's opening answers — split in two, Kreinik as one brand with lines, only changed lengths recomputed, "unknown" never counts as in hand — ruled during `/work-item F-16`

**What needed a ruling.** F-16's done-when opens with Beth's answers to traps ⑧ (Kreinik may not be
a thread in the app) and ⑨ (stored figures do not move by themselves), and the session's size check
fired. Before asking, the session read the Neon `preview` branch (a copy of production's data as of
2026-08-17, plus whatever preview deployments have written since), read-only: **every thread is
DMC** — the brands are DMC (496 colours), "Custom (Thread)" (none) and Mill Hill (no beads), and
all 643 project thread lines are DMC, 5 of them overridden by hand. There is no Kreinik anywhere, as
thread or specialty, so trap ⑧'s move has nothing to move. Production since August was not visible.

**Surfaced to Beth** in two rounds; option labels as she saw them.

Round 1:

1. **Split** F-16 into F-16a, "the right numbers" (the database change, the calculator using each
   brand's own length, "unknown" wherever a skein count appears; gated, fresh review), and F-16b,
   "the brand form" ("a box on each thread brand where you type its skein length and whether it's
   split into strands or used whole"; preview, live on her word): "Split in two (Recommended)" ·
   "Keep it as one item".
2. **Kreinik**: "One brand per line (Recommended)" (three brands, simplest to build) · "One Kreinik
   brand with lines inside" ("noticeably more to build and review") · "Keep it a specialty item".
3. **Saved needs** not typed by hand: "Recompute them (Recommended)" — described as every saved need
   not typed by hand worked out again from its brand's own length, a brand with no length showing
   "unknown", and "DMC numbers come out identical" · "Leave them alone".
4. **An unknown need** in the shopping list and the kitting percentage: "As not yet in hand
   (Recommended)" — it stays on the shopping list marked unknown, and the project cannot read 100%
   kitted until the length is set or the need typed · "Left out until known".

Round 2 (with D-41's question): 5. **Set-up** — add Anchor (8 m), Weeks Dye Works (5 yd), The
Gentle Art (5 yd) and Kreinik with its #4 braid (11 m), #8 braid (10 m) and blending filament (50 m)
lines, none of them in the app yet: "Add them, lengths filled in (Recommended)" · "Only fill in DMC".

**Her rulings:** ① "Split in two (Recommended)". ② **One Kreinik brand with lines inside**, against
the recommendation: "I think option 2 is the best option - not being able to tease out Kreinik (the
brand) from its properties (#4, #8, blending filament, ribbon, etc) seems like a problem?" ③
"Recompute them (Recommended)". ④ "As not yet in hand (Recommended)". ⑤ "Add them, lengths filled
in (Recommended)".

**Correction to ③, the same session.** PR #145's layer-1 review found the premise false: a saved
need was worked out with the project's settings at the time, and before F-7 (2026-10-24) the chart
form saved none of them, so recomputing from today's settings could move DMC figures — or, where the
stored setting is the wrong one, make them wrong. Put back to her: "Only lines whose length changed
(Recommended)" · "Every line, DMC included" · "Count first, then decide". **Her ruling: "Only lines
whose length changed (Recommended)"** — recompute only threads whose line is not an 8 m six-strand
skein, or has no length or strand structure; DMC and Anchor rows stay exactly as saved. The stale
settings themselves are a maintenance-ledger row (2026-10-25).

**What it changed.** F-16 is re-briefed as **F-16a** and **F-16b** in `build-plan.md`. Kreinik is
a thread, so `calculateSkeins` reaches it, and a **thread line** joins the schema, carrying a length
and a strand structure. This **withdraws the product spec's "Kreinik is most common"** under
Specialty Item Database (`CROSS_STITCH_TRACKER_PLAN.md` §4.2) as the place Kreinik
goes — the plan line stays as written, as D-35 left its lines. Her "ribbon" names a Kreinik line
THR-010 does not give a length for: under THR-011 it reads unknown until she enters one (F-16b), and
it is not a domain fact until `/stitch-fact` records it. Ruling ④ also bears on F-18's trap ③c: a
line whose need is unknown is not in hand; how much of a line it counts for is F-18's to put to her.
R-3 sits after `/review F-16a`, the session's reading of D-39 ("after F-16 — the first change that
will add a migration"), since F-16a carries that migration.

### 2026-10-25 · D-39 · a check that the migrations add up to the schema — ruled during R-2

**What needed a ruling.** PR #142's layer-1 checklist pass found the gap R-2 opens: once deploys
apply migrations, nothing checks that `prisma/migrations/` builds exactly what `schema.prisma`
describes. A schema edit with no migration would pass every gate, merge, and leave production's code
asking for a column the database does not have. Adding a check is a gate-config change (hard rule 6).

**Surfaced to Beth** in-session: queue it as a small item, placed after F-16 — the first change that
will add a migration (recommended) · park it for `/cleanup` · no new check (review alone).

**Her ruling: "Queue it as a small item (Recommended)".** New item **R-3** (`build-plan.md`
Stage R), queued after `/review F-16`.

### 2026-10-25 · D-38 · the deploy-time migration path is review-gated — ruled during R-2

**What needed a ruling.** R-2 added three files that decide what happens to a database on every
deploy — `vercel.json` (the build command), `prisma/migrate-deploy.ts` (the step that migrates) and
`src/lib/utils/migration-baseline.ts` (which migrations are recorded as applied **without running**).
`prisma/migrations/` was gated; these were not, because they were new — the staleness D-22 names.
A wrong line in them could mark a migration done on production without doing it. Changing the gated
list is a gate-config change (hard rule 6).

**Surfaced to Beth** in-session: add the three to the list (recommended — one extra review whenever
one changes, which should be rare) · leave the list as it is.

**Her ruling: "Add them to the list (Recommended)".** `.claude/hooks/review-gated-paths.txt` and
protocol §5 now name all three, plus the `build:deploy` line of `package.json` — reviewed as if
gated, since gating `package.json` whole would be too broad.

**Extended the same day.** PR #142's layer-1 review found a fourth file on the path: `prisma.config.ts`
picks the database every deploy-time Prisma command uses, so an unreviewed edit could point them
somewhere other than the address the runner checks. Surfaced as its own gate change; **her ruling:
"Add it too (Recommended)"**. It is on the list and in protocol §5.

### 2026-10-25 · D-37 · a session gets the preview copy's database key, never production's — ruled during R-2

**What needed a ruling.** R-2's brief (trap ③) says reaching Neon needs "a credential from Beth's
dashboard" without saying which database's; D-16 says Claude never holds credentials to the live
site. Recording the baseline ("this database is already up to date, start counting here") has to
happen once on each database, so either a session holds production's key for that one step, or the
deploy does it.

**Surfaced to Beth** in-session: the preview copy's key only — the session checks and prepares
everything on the copy, and the first deploy after the merge records the baseline on production
itself, only if Prisma confirms the database matches exactly, otherwise stopping with the live site
untouched; the same code runs first on the copy through the PR's own preview (recommended) · the
real database's key too, this once — the standard by-hand procedure, but production's key would sit
in the conversation record, and making it useless again means a password reset plus two Vercel
settings.

**Her ruling: "Preview copy only (Recommended)".** D-16 stands whole. The key is kept on Beth's
machine in the gitignored `.env.preview-db.local`. **What it changed:** the baseline is recorded by
`prisma/migrate-deploy.ts`, not by hand; and recovering a migration that fails **on production**
needs a key no session holds, so that case is a stop-and-ask for Beth (`docs/INTEGRATIONS.md`,
Migrations).

### 2026-10-25 · D-36 · today's answers contradict the app in five places — three fix items, placed by Beth — ruled during `/stitch-fact`

**What happened.** Every answer Beth gave this session was checked against the code. Five disagree
with what the app does today: ① one 8 m skein for every brand (THR-005 against THR-008–THR-011);
② "this week" counts from Sunday while the weekly displays start on Monday (SES-001); ③ the server
refuses a session date the logging box offered when she is ahead of Edmonton (SES-002); ④ the
dashboards, session picker and completion estimates read 0% for a chart with no stitch count, where
the gallery uses width × height (SES-003); ⑤ the kitting percentage counts skeins, not lines
(KIT-005). A fact contradicting a baked-in constant is drift plus a fix item, not a doc edit
(protocol §7). The sixth answer, KIT-006, matches the app as it is (D-35).

**Surfaced to Beth** as three items and where to put them: the skein fix needs R-2's migration
pipeline, so straight after R-2's review (recommended, the only one fixing numbers she sees wrong
today), after the gated run, or at the end; the two smaller fixes after the skein fix (recommended),
before her visual bugs, or at the end.

The kitting question carried the session's recommendation and its reason — "the fabric is usually
the biggest purchase and shouldn't weigh the same as one skein" — which is the session's reasoning,
not a fact of Beth's, so it is recorded here rather than in KIT-005.

**Her ruling:** "Right after R-2" and "After the skein fix".

**What it changed.** Items **F-16** (per-brand skein length, gated — schema and skein calculator),
**F-17** (the stitching calendar and the progress total, gated — the stats layer) and **F-18**
(kitting counts each line once, ungated) are briefed in `docs/process/build-plan.md` and queued in
that order after `/review R-2`. **The CodeRabbit trial follows protocol §5** — three gated reviews in
which it ran, whatever the queue order — so with this order its three are `/review R-2`,
`/review F-16` and `/review F-17`. The placement question told Beth the trial "stays on the three
changes it names (R-2, P9c, F-9)"; that was the session's error, not her ruling, caught by this PR's
layer-1 review and corrected with her told.

### 2026-10-25 · D-35 · "Kitted" is a status Beth sets — KIT-001 corrected — ruled during `/stitch-fact`

**What happened.** KIT-001, seeded from the plan, says kitted "is calculated, never stored — the app
derives it … rather than letting anyone tick a 'kitted' box". The app has never done that: Kitted is
one of the project statuses Beth picks from a list, and the kitting percentage looks only at supplies
and fabric (conditions 4–7), not at the other five. A seeded domain fact contradicting the schema — and
the product spec asks for the calculation outright: `CROSS_STITCH_TRACKER_PLAN.md` §Status System
("the app should be able to determine this automatically based on whether all kitting conditions are
met") and its feature list ("'Kitted' status auto-calculation based on supply completeness + other
conditions").

**Surfaced to Beth** as: keep it hers to set, with the percentage as a guide (recommended); the app
moves the status itself when every condition is met (a bigger build); or the app suggests and she
confirms.

**Her ruling:** "I set it myself."

**What it changed.** Recorded as **KIT-006**; KIT-001 keeps its ID with a correction note pointing
at it, and its nine conditions stay open under Q-004. **It withdraws the plan's two auto-calculation
lines quoted above** — a later `/plan-feature` must not rebuild Kitted as a calculated status from
them. The plan's "80% kitted — still needs 3 DMC colors and fabric" feedback is the kitting
percentage and stands, as the guide KIT-006 names. No code changes: the app already works this way.
The backlog's auto-status wish carries a pointer.

### 2026-10-25 · D-34 · a skein length comes from Beth, brand by brand, when she sets a brand up — ruled during `/stitch-fact`

**What happened.** Answering Q-001, Beth gave lengths for five brands (THR-008–THR-010) and named
five more she buys, "and probably others as well" (THR-007). Kreinik's length depends on the thread
type, so a length per brand alone cannot hold it. The per-brand build needed to know where every
other length would come from.

**Surfaced to Beth** as: the app asks her for a length when she sets up a brand or thread line, and
one without a length shows its skein count as unknown, never a guess (recommended: a new brand
never needs a developer); or she gives a fixed list in a later `/stitch-fact`, with any brand not on
it needing another session.

**Her ruling:** "App asks me."

**What it changed.** Recorded as **THR-011**; built by **F-16**, whose brief has the migration fill
in only the lengths she stated (THR-008–THR-010).

### 2026-10-25 · D-33 · CodeRabbit gets a three-review trial on gated pull requests — ruled in its own session

**What needed a ruling.** D-27 left CodeRabbit for a session of its own: it ran on every PR,
unconfigured, and nothing in the process mentioned it. The record shows it reviewed **one PR of
roughly a hundred**, #50 in May. On the others it hit the free plan's hourly limit (May) or, from
August on, skipped: its plan reviews a public repository under 10 stars only when asked (this one
has none), yet its check still reads "pass". On #50 it posted 20 findings. Three were real bugs, all
fixed at the time: two places in the designer and genre lists where a screen reader could read out
the wrong label, and a cover preview that stayed hidden after one failed load. The other seventeen
were formatting notes on planning files since archived. Its free plan needs the repository to stay
public, which it is today.

**Surfaced to Beth** as three options: a trial on the gated changes only (recommended, since a
different vendor's reviewer has different blind spots, and the gated cores are where a miss costs
most); switch it off; or a review of every PR (not recommended: minutes of waiting in every session,
when every PR already gets two automatic reviews).

**Her ruling:** "Trial on risky changes (Recommended)", on the terms put to her: Claude asks it to
review the gated pull requests during the Fable `/review`, with settings that carry the house rules.
After the next three (R-2, P9c, F-9) the record is judged, and if it caught nothing the other
reviews missed, it is switched off. No extra work for Beth.

**What it changed.** `.coderabbit.yaml` is new: automatic review stays off even if the repository
gains stars; every feature that would commit to a branch (auto-fix, generated tests, generated
docstrings) is off, though the app itself keeps the access GitHub gave it; it cannot approve a pull
request; and it reads CLAUDE.md, `.claude/rules/`, the conventions doc, the security checklist and
`docs/domain/` as its review criteria. Protocol §5 has the trial steps inside the `/review` flow,
the `/review` skill points at them, and the tally table is a note in `notes.md`. Two terms were
settled in this PR's own review: a review in which CodeRabbit did not run does not count toward the
three (two in a row go to Beth), and switching off means removing the app first, the settings file
only after.

### 2026-10-25 · D-32 · a chart carries at most 50 genres — ruled during M-2

**What happened.** The M-1 layer-1 review found `chartFormSchema.genreIds` had no upper limit
(maintenance-ledger row 2026-10-24) — the exact shape of the zod advisory M-2 clears. It called
`genreIds` the only such collection; M-2's own review found a second, `fileKeys` (ledger row
2026-10-25, its cap still Beth's to set). The ledger row said the cap "should come from Beth, not a guess" and named M-2
as the place to ask.

**Surfaced to Beth** as: a limit of 50 (recommended, far above any real tagging); a limit of 20; no
limit, recorded as her choice; or decide at the next `/cleanup`.

**Her ruling:** "Limit of 50 (Recommended)". A 51st genre is refused with "A chart can have at most
50 genres": the schema carries the cap, and the chart form's own message table names it, so the
form says that rather than its generic "This field has an error". Built test-first in M-2.

### 2026-10-24 · D-31 · the closed row's quick size look: 14, 18, 25 over 1 · 28, 32, 36 over 2 — ruled during the one-count-list `/tweak`

**What happened.** Making the size reference read the shared ten (D-29) left one more count list
in the same screen: a closed project row on Pattern Dive → Fabric Requirements shows a quick size
look at **14, 18 and 25**, a choice from the original design, never from Beth. Since F-4 (D-17)
that look applied the project's own over-count, so an over-two project showed 14 count as if it
were 7.

**Surfaced to Beth** as: keep 14, 18 and 25, tied to the list of ten (recommended); three
different counts; or remove the quick look.

**Her first answer:** "Keep 14, 18, 25 — but all three should always be over 1." Built that way,
both layer-1 reviewers then flagged the same side effect: on a row marked "stitched over 2" the
unlabelled over-1 sizes read as what the project needs (about 14" × 21" short for a 200 × 300
design at 14 count), and could disagree with the row's own "Fabric too small" badge. Put back to
her with that example, she said the always-over-1 was not what she meant — _"You're right that the
always over 1 is weird when they're specifically marked over two."_ — and chose from: over-2 rows
show three over-2 counts (recommended); 14, 18, 25 at each project's own over-count (as before);
or always over 1 with a note.

**Her ruling:** over-1 rows show **14, 18, 25**; over-2 rows show **28, 32, 36**, each sized at
the project's own over-count — so the quick look always agrees with the fit badge and D-17's fix
stands everywhere. These six are her display choice, not a fact about which counts are stitched
over two (that is still Q-002). The test that pinned the old behaviour ("sizes an over-two project
at the effective count in the row summary") was replaced, not deleted: it now asserts the 28, 32,
36 labels and their over-2 sizes. Her ruling is the approval on the record (hard rule 2).

### 2026-10-24 · D-30 · picking a fabric on the Supplies tab attaches it — ruled during a `/broken`

**What happened.** On F-7's preview Beth picked a fabric in a project's Supplies-tab calculator
and believed it was attached. It was not: the picker there only changed the figures on screen
and was gone on reload, while the identical picker on the new-chart screen attaches the fabric
on Create. Neither the product spec nor DesignOS says which the Supplies tab should do — a gap.

**Surfaced to Beth** as: attach it, like the new-chart screen (recommended); keep it a labelled
preview that saves nothing; or remove the picker there.

**Her ruling:** attach it. Choosing a fabric links that piece to the project, clearing it returns
the piece to the stash; trying a different count without attaching stays possible through the
COUNT box.

### 2026-10-24 · D-29 · one list of fabric counts, the same ten everywhere — ruled during F-7

**What happened.** Checking F-7's preview, Beth opened Pattern Dive → Fabric Requirements and found
the size reference stops at 28 count. The app holds **two** count lists: `FABRIC_COUNTS` in
`src/types/fabric.ts` (14, 16, 18, 20, 22, 25, 28, 32, 36, 40 — the fabric picker) and a private
copy in `fabric-requirements-tab.tsx` that ends at 28, written in phase 08 before over-count
reached fabric sizing. Neither traces to Beth or `docs/domain/`. Over two is where the gap bites:
32, 36 and 40 are the counts stitched over two.

**Surfaced to Beth** as: the fabric picker's ten as one shared list (recommended), or a different
set.

**Her ruling:** "they should be the same everywhere. The same 10 as the fabric picker." The ten are
now Beth's stated list, not a developer's guess — `/stitch-fact` records them in
`docs/domain/fabric.md` (queued), and the size reference then reads the one shared list (queued).

_Recorded 2026-10-24 as **FAB-008**. The size reference reads the shared ten as of the
one-count-list `/tweak`, 2026-10-24 (`fix/one-count-list`); the closed row's quick look is
D-31._

### 2026-10-24 · D-28 · Next.js may not stop a build to nudge an upgrade — ruled during M-1

**What happened.** M-1 moved Next.js 16.3.1 → 16.4.3 for its advisories. Reading the 16.4 source
(hard rule 8) found a new default, `experimental.agentUpgrade: 'security'`: when `next dev` or
`next build` detects a coding agent and a newer Next carries a security advisory, the first run
**exits with code 1** and prints upgrade instructions addressed to the agent
(`node_modules/next/dist/lib/upgrade/nudge.js`). CI and Vercel are unaffected (no agent
detected), and it was dormant on the day because 16.4.3 had no open advisory. But the build step of
`npm run gate` runs in the pre-push hook from Claude Code, so the next Next.js advisory would turn
any unrelated session's push red. It is the same family as the 2026-08-17 `agentRules` ruling (a
dependency acting on the process), though it writes no file, so that ruling did not cover it.

**Surfaced to Beth** in-session as two options: switch it off, or keep it as an early alarm between
monthly runs.

**Her ruling:** switch it off. `experimental.agentUpgrade: false` now sits in `next.config.ts`
beside `agentRules: false`, with the reason in a comment. Catching security fixes stays the
dependency recurrence's job (Stage M). If the flag is ever lost, restore it.

### 2026-10-24 · D-27 · the process, tuned for Opus 5.5 and Fable 5.1 — ruled before M-1

**What needed a ruling.** Beth asked whether the workflow, skills, rules and hooks should change
now that Opus 5.5 and Fable 5.1 are out. Both prompting guides were read against the repo's setup.
Most of it already fits: the tone is calm, no model version is pinned anywhere a version could go
stale, and nothing in either guide argues against the Opus-builds / Fable-reviews lanes. Three
gaps were found. ① The guides say both models follow an explicit list of what a handoff summary
must keep, and the protocol's handoff note had four loose headings. ② Both models sometimes end a
turn early, by announcing the next step or asking "shall I?". The guides say naming those habits
fixes it, and this repo has stops that must stay. ③ The layer-1 review was improvised per session,
sometimes a subagent and sometimes `/code-review`, and Opus 5.5 is notably stronger at code review.

**Surfaced to Beth** as three changes with a recommendation of yes, plus a CodeRabbit question.
CodeRabbit runs on every PR, unconfigured and absent from the process.

**Her ruling (2026-10-24):** "Yes, the three changes you recommend I agree with." On CodeRabbit:
"maybe a separate session to figure out how to use it? Right now it's the free plan but I don't
really think it's doing much?"

**What it changed.** Protocol §9 now lists six things a handoff note must keep, and adds a
session-wide rule naming the wanted and unwanted stops. Protocol §5 layer 1 is now the same two
passes every time: `/code-review high` plus one delegated subagent for the checklist. CodeRabbit is
a queued process session of its own. Nothing about it changed here.

### 2026-10-24 · D-26 · three small visible fixes — ruled at the `/cleanup`

**What needed a ruling.** Three ledger rows whose fix changes what Beth sees, with no design
reference: a genre add that fails says nothing; a cover whose thumbnail fails to generate leaves the
old thumbnail in the lists; a missing completion estimate cannot be told apart from a failed one.

**Surfaced to Beth** one at a time, each with options and a recommendation.

**Her rulings (2026-10-24):** ① a message under the genre box ("'Animal' is already on the list."),
not a toast or a silent pick of the existing genre · ② show the new full cover, not the old
thumbnail · ③ a quiet line for each case — "Not enough stitching logged yet to estimate" and
"Couldn't work out an estimate right now".

**What it changed.** Item **F-14** (`docs/process/build-plan.md`), UI-touching. No code changed in
the cleanup PR.

### 2026-10-24 · D-25 · four small changes into the housekeeping batch — ruled at the `/cleanup`

**What needed a ruling.** Four ledger rows that are trivial to fix but need Beth's word: one removes
a test (hard rule 2) and two change the gate (hard rule 6). ① `PlaceholderPage` has no call sites
since P16, and deleting it deletes its test. ② The test run has no timezone pin, so a local-zone
display regression passes on CI's UTC runners. ③ `src/generated/` (the Prisma client) is linted
under `--max-warnings 0`, so a generator update could redden the gate. ④ `test-utils` does not
re-export `userEvent`, which the testing rule says to import from it; 43 files import it directly.

**Surfaced to Beth** as one decision: approve all four · only ① and ④ (no gate change) · later.
Recommendation: all four.

**Her ruling (2026-10-24): approve all four.** The test removal is approved on the record.

**What it changed.** All four join **F-8** (`docs/process/build-plan.md`). No code changed in the
cleanup PR.

### 2026-08-20 · D-24 · schema changes reach the database automatically on deploy — found at the start of P9, ruled at the 2026-10-24 `/cleanup`

**What contradicts what.** P9's brief and the protocol both assume migrations are how schema
changes reach the database: the brief's done-when is "**one migration carries the indexes +
uniqueness**", and protocol §2's definition of done says "migration committed in the same PR
(`prisma migrate dev`; never a bare `db push` for work that merges)". The repository does not work
that way today. The evidence, all verified this session:

- `prisma/migrations/` holds **exactly one** directory — `20260328163529_add_chart_project_designer_genre`
  — whose `migration.sql` creates **5 tables** (`Designer`, `Genre`, `Chart`, `Project`,
  `_ChartToGenre`). `prisma/schema.prisma` now declares **18 models**. Every model added since
  March — `StitchSession`, all supply, fabric, storage and stitching-app models — reached the
  database by `prisma db push`, out of band.
- There is no `migration_lock.toml`.
- **Nothing runs `prisma migrate deploy`.** `package.json`'s `build` is `prisma generate && next
build`; `.github/workflows/ci.yml` runs `npx prisma generate` against a throwaway
  `postgresql://ci:ci@localhost:5432/ci` and never applies anything; Vercel runs the same `build`.
  A migration file committed to this repo is therefore inert — merging it changes no database.
- This working copy has **no `.env.local`** (only `.env.example`), so no session on this machine
  can reach Neon at all: `npx prisma migrate status` fails at the datasource, and
  `prisma migrate dev` — which needs both the real database and a shadow database — cannot run.

**Why it matters.** P9's index work is the half that makes the other half worth doing: the schema
has three `@@index` declarations in total, and `Project.userId` — the column every user-scoped query
filters on — is unindexed. But an index only helps once it exists **in Neon**, and there is
currently no route by which this repo puts one there. Writing `migration.sql` by hand and merging it
would produce a green PR, a satisfied done-when, and a production database entirely unchanged —
a wrong number of exactly the kind the drift rule exists to stop. The same blocker sits under the
ledger's StorageLocation/StitchingApp row: `@@unique([userId, name])` is a database constraint, and
the friendly "that name is already taken" message P9 would add is unreachable until the constraint
is real.

**Surfaced to Beth** on 2026-08-20 with the P9 size check, as one decision: what P9 builds today,
given its schema half cannot be finished from here.

**Her ruling (2026-08-20):** **the invisible speed-ups** — P9 splits, and today's session builds
only the fixes that change nothing on screen. The two paginated lists and the database half each
become their own item.

**What it changed.** P9 became three items (`docs/process/build-plan.md`): **P9a** — the query-shape
fixes on the four ungated action files, no visible change, ships on green; **P9b** — the two
paginated lists (`/sessions`, `/supplies`), UI-touching, preview before merge; **P9c** — the gated
half: the four whole-table scans in `src/lib/queries/stats/`, the index migration, and the
StorageLocation/StitchingApp uniqueness. **P9c stays blocked** until the question this row opens is
answered, and that question is still open: _how does a schema change reach the live database?_ It
is not P9c's to answer inside its own build — it decides whether P9c can exist at all, so it comes
back to Beth as its own decision with options before P9c is queued. Until then the ledger's
StorageLocation/StitchingApp row and the index work both wait here, named, rather than looking done.

**Surfaced again at the 2026-10-24 `/cleanup`**, as its own decision: automatic on deploy (baseline
today's database, then each deploy applies pending migrations; previews only ever touch their own
Neon branch) · a manual step at merge (a session pushes the change by hand after Beth's yes; no
record, and a push can drop data) · no database changes for now (drop P9c's database half).
Recommendation: automatic on deploy.

**Her ruling (2026-10-24): automatic on deploy.**

**What it changed.** New item **R-2 — a migration pipeline** (`docs/process/build-plan.md` Stage R),
gated as schema + migrations, so a fresh `/review` merges it. P9c is no longer waiting on a
question; it waits on R-2. Protocol §2's "migration committed in the same PR" stays as written —
R-2 is what makes it true.

### 2026-10-14 · D-23 · Safari's empty date boxes wait for the design track — ruled during a `/broken`

**What needed a ruling.** Beth reported that adding a chart shows today's date in Start, Finish
and FFO Date and that she cannot delete them. Located, not theorized: `use-chart-form.ts` starts
all three as `""` and the submit maps `""` to `null`; Beth confirmed she was in **Safari** and that
a chart she saved with the boxes untouched **did not** get the dates. So the data is right and the
app matches its reference — DesignOS's `ChartAddForm.tsx` / `ChartFormModal.tsx` use the plain
native `<input type="date">` — but Safari on macOS paints today's date into an **empty** date box,
indistinguishable from a real value, and offers no obvious way to take a set date back out.
Classified a **gap**, not a defect: built = spec; the spec never considered how a browser draws an
empty date. Changing how the boxes look has no reference, so it is Beth's call (hard rule 4).

**Surfaced to Beth** in-session: fix now (a faint "No date" for an empty box plus a "Clear" link on
a filled one, previewed in Safari) · wait for the design work · leave it alone.

**Her ruling: wait for the design work.** Filed as a design-track input in `backlog.md` (whole-app
— every native date box, not only the chart form). No code changed.

### 2026-08-21 · D-22 · the review gate covers the storage family, not a list of filenames — ruled during P16

**What needed a ruling.** `.claude/hooks/review-gated-paths.txt` named the R2 core one filename at
a time. P16 added two files doing the same work — `cover-optimization.ts` re-points a chart's row
at a pair of storage keys, `cover-backfill-actions.ts` issues the delete that supersedes the old
ones — and neither matched a line. P16 itself was gated anyway (it edits `upload-actions.ts` and
`r2.ts`); the gap was the **next** change, one confined to the two new files, which would have
merged on green with no fresh `/review` behind it even though it can delete a picture with no copy
anywhere. That file's own header predicted this: "gate growing families by directory, not
filename — a per-filename line goes stale the day a sibling is added." Found by P16's layer-1
review; adding a path is a gate-config change, so it is Beth's ruling, never a quiet edit (hard
rule 6).

**Surfaced to Beth** in-session as a decision: cover the whole photo family · add just the two new
names · leave the list alone.

**Her ruling: cover the family.** Anything that writes to or deletes from photo storage needs the
second review, so a file written later is covered the day it exists rather than the day someone
remembers.

**What it changed.** The three per-filename R2 lines became a family block with
`^src/lib/actions/cover-[a-z-]+\.ts$` beside them, and `session-protocol.md` §5 and CLAUDE.md's
hard rule 3 were reworded in the same PR to say "the R2 storage family". **One honest gap
remains:** `cover-` is a name prefix, not a directory, because these files sit beside ungated
action files — a new sibling called something else would still slip through. The durable form is a
`src/lib/actions/storage/` directory, which is a move of gated files and therefore its own item;
it is a maintenance-ledger row rather than something P16 rides along.

### 2026-08-20 · D-21 · the cover-shrinking button lives on Settings — ruled at the start of P16

**What needed a ruling.** P16's done-when says Beth can start the conversion and see it finish
without running a command, so the item needed a button — and hard rule 4 forbids inventing a
screen. There was no reference to build from: `docs/design/screens/` is still empty, and DesignOS
never drew a Settings screen (it only put the link in the nav). The Settings page itself has been
a "coming soon" placeholder since the shell was built, reachable from the sidebar and the mobile
menu but leading nowhere.

**Surfaced to Beth** in-session as a decision, with the fact that mattered: whatever it looks
like now, DS-1 sets the direction later, so this is a question of _where the control belongs_,
not what it should look like. Options: a card on the Settings page · a self-hiding banner across
the top of Pattern Dive · both.

**Her ruling: the Settings page.** A one-off housekeeping job belongs out of the way of daily
use, and it gives Settings its first real content.

**What it changed.** `src/app/(dashboard)/settings/page.tsx` stopped being a placeholder and now
renders one card (`CoverOptimizationCard`) built from the app's existing `Card`/`Button`
primitives and semantic tokens — no new visual vocabulary, so DS-1 restyles it with everything
else. It also orphaned `PlaceholderPage`, which is now a maintenance-ledger row rather than a
deletion inside this diff, because removing it removes its test.

### 2026-08-19 · D-20 · P13 splits — the form-input half ships, the upload half waits — ruled at the start of P13

**What needed a ruling.** P13's brief promised "one validation boundary", but the item had
accumulated five ledger rows and, with them, seven distinct fixes. Three of the seven — merging
the two byte-identical upload allowlists, settling the extension-vs-MIME rule that
`chart-file-list.tsx` and `getPresignedUploadUrl` disagree about, and the submitted-cover-key
ownership check P15's review added — all land in `src/lib/actions/upload-actions.ts`, a
review-gated core. Building all seven together would therefore hold the four harmless ones behind
a `/review` session, unreleased. This is the same shape as the P11 size check two days earlier.

**Options put to her:** (a) split — the four form-input fixes ship today, the three upload fixes
become their own gated item; (b) keep it whole, one item, one review, nothing live until the
review runs. Recommendation (a).

**Her ruling: (a) — split it.** Stated in-session, 2026-08-19, before any code was written.

**What it changed.** **P13** is the form-input half: one trim/blank-is-absent convention across
every boundary schema, the storage-location/stitching-app twins collapsed to one definition, both
error arms shared, and every ungated action typed from its own schema. **P13b** carries the three
upload fixes and the one question they raise for her — which chart-file formats she actually keeps,
which is what decides whether the client's extension fallback or the server's MIME-only rule is
right. P13b is gated, so a `/review` row follows it.

### 2026-08-19 · D-19 · the quick-add colour picker is required, not defaulted — ruled during P11b

**What needed a ruling.** Her 2026-08-17 ruling said quick-add "gains a colour-family picker —
one extra tap, honest filter", which leaves one thing open: whether the picker arrives
pre-filled. A picker that starts on Neutral and is not touched files the supply under Neutral —
exactly the silent behaviour the ruling exists to end — so the two readings produce opposite
outcomes whenever she is in a hurry.

**Options put to her:** (a) required — the picker starts empty and "Create & Add" stays disabled
until a family is chosen; (b) pre-set to Neutral, changeable. Recommendation (a).

**Her ruling: (a) — must pick before saving.** She was shown both as mockups and chose the
greyed-out button.

**What it changed.** `InlineCreateDialog` starts with no family and disables its submit until one
is chosen (threads and beads only — specialty items carry no colour family). The server matches:
`createAndAddThreadSchema` lost its `.default("NEUTRAL")` and `createAndAddBeadSchema` gained a
required `colorFamily`, so no future caller can re-create the silent Neutral from the back. The
one route that can still reach a missing family is the Enter key, which now names the field
rather than doing nothing.

### 2026-08-18 · D-18 · over-count changes which stash pieces are offered — ruled during F-4

**What contradicts what.** FAB-006 is tagged `[stated by Beth 2026-08-17]` and says that for a
project with **no fabric assigned**, each spare piece is judged at **its own count** — "a 28ct
piece is measured against the 28ct requirement, not the project's, because the project has none".
F-4 makes every fabric size divide by the project's over-count, so for an over-two project that
28ct piece is now measured against the **14ct** requirement. Her stated rule still holds in the
sense she meant it (the piece's own count, not another piece's), but the parenthetical is
literally false for an over-two project, and the visible effect is real: pieces that used to
appear under "Fabrics That Fit" for an over-two project with no fabric assigned are now hidden,
because at over two they genuinely are too small.

**Why it needs her.** This is a Beth-stated domain fact and a list she ruled on twelve hours
earlier. F-4's behaviour follows necessarily from FAB-004 — over-count changes every size figure —
so the code is not in question; what needs her word is whether FAB-006 should now say so, and
whether hiding those pieces is what she wants. The alternative (judging candidates as if the
project were over one) would offer her fabric that is too small, which is the defect F-4 exists to
remove.

**Also for her word, in the same conversation:** F-4 edited **FAB-005**'s formula line from
`stitches ÷ fabricCount + 6` to `stitches ÷ effectiveCount + 6`, and added that the margin does
not scale with over-count. That is the doc following the code and FAB-004, and the provenance tag
was left untouched — but `docs/domain/README.md` says no session edits a fact on its own
initiative, so it is named here rather than passed over.

**Options for her:** (a) record the over-count behaviour on FAB-006 via `/stitch-fact` and keep
the code as built — recommended; (b) she wants every piece offered regardless of over-count, with
the too-small ones marked — that is a new item, not a doc edit; (c) park it for `/cleanup`.

**Raised by:** the layer-1 review of PR #98 (F-4), 2026-08-18. **Not silently resolved:** the code
ships the behaviour F-4's brief specified, FAB-006 is left exactly as Beth stated it, and this row
carried the mismatch until she ruled.

**Closed 2026-08-18** — F-4 merged as #98 with her ruling recorded below and FAB-007 written;
what remains is the build, which is item **F-5**, the queue's top row.

**Ruling (2026-08-18, in the F-4 session): show them, with the qualifier — and as its own item.**
Beth's question was the better answer than either option offered: _"Is there a way to add logic
that says 'this fits if you're stitching over 1, but not if you're stitching over 2'?"_ — so a
piece that fits only at over one is **shown with that qualifier**, not hidden. Her reasoning, on
the record: a project with no fabric assigned may not have a settled over-count, and hiding the
piece assumes a decision she has not made. A piece too small either way stays unoffered.

She also ruled the **sequencing**: F-4 ships as built rather than growing new behaviour at review
time, and the qualifier becomes **build-plan item F-5**, queued straight after F-4's review. Until
F-5 lands, the only pieces hidden are ones that do not fit the way the project is currently set —
strictly better than the wrong sizes F-4 replaced.

Recorded as domain fact **FAB-007** (`docs/domain/fabric.md`), which also carries the correction
FAB-006's parenthetical needed; FAB-006 keeps its ID with a pointer, per `docs/domain/README.md`.
The FAB-005 formula edit named above stands with it. Q-002 and Q-005 are untouched and stay open.

_(Beth's rulings D-01–D-14, which set the process itself up, are in
`WORKFLOW-OVERHAUL-HANDOFF.md` §2.)_

### 2026-08-17 · P1 made `src/lib/validations/auth.ts` load-bearing for auth, and it is not review-gated — moved to Ruled at the 2026-10-24 `/cleanup`

**What contradicts what.** The review-gated list (`.claude/hooks/review-gated-paths.txt`, mirrored
in `session-protocol.md` §5) gates "auth, session, and rate limiting — the mechanisms AND the routes
that apply them", and its own comment says to gate growing families **by directory, not filename**.
P1 moved the rate limit inside `authorizeCredentials`, which made that function an unauthenticated
boundary — so the layer-1 review required a Zod parse there, and the schema it parses with is
`loginSchema` in **`src/lib/validations/auth.ts`**. That file is not on the gated list.

**Why it matters.** Three of the protections P1 added now live in that schema rather than in
`auth.ts`: the `.max(254)` that bounds the rate-limiter key, the `.trim().toLowerCase()` that makes
both login entry paths key and match identically, and the email format check itself. Deleting
`.max(254)` is a one-line edit to an ungated file that silently reopens the unbounded-store hole the
review caught. That is the same shape as the `proxy.ts` argument Beth already ruled on (③, PR #72
review): the file whose one-line edit can quietly undo the control belongs on the list.

**Why it needs Beth.** Adding a path to that list is a gate-config change (hard rule 6), and P1's
builder must not make it unilaterally — the same reasoning that put the four PR #72 additions in
front of her. **Not applied in the P1 branch.**

**Options.** (a) Add `^src/lib/validations/auth\.ts$` — one line, no code, and consistent with the
③ precedent. (b) Gate the whole `^src/lib/validations/` directory — follows the by-directory lesson,
but pulls ~9 non-auth schemas into review-gating and taxes many future items. (c) Leave it, and
move the three auth-critical rules back into `auth.ts` so the gated file holds them — no list
change, but it duplicates the email rule the form action also needs, which is exactly what P13
(one validation boundary) exists to remove.

**Recommendation: (a).** It closes the gap the way she has already ruled once, costs one line, and
leaves the single-boundary shape P13 is heading towards intact.

**Ruling (2026-08-17, in the P1 session): (a) — add the one file.** Beth chose adding
`^src/lib/validations/auth\.ts$` over gating the whole `validations/` directory or moving the
rules back into `auth.ts`. Applied in the P1 branch: one line in
`.claude/hooks/review-gated-paths.txt` and the matching prose in `session-protocol.md` §5, which
is kept in step by the same rule. No code changed. **This row moves to Ruled at the next
`/cleanup`.**

### 2026-08-17 · D-17 · over-count is missing from the fabric size calculation — ruled during P7

**What happened.** P7 read all three copies of the fabric formula and found something none of
them do: **none divides the fabric count by the project's over-count.** Stitching over two
threads means each stitch spans two fabric threads, so 28ct linen worked over two behaves like
14ct for size and the design comes out about twice as large. `skein-calculator.ts` already does
this division (`effectiveCount = fabricCount / overCount`); `fabric-calculator.ts` never has.
`Project.overCount` exists in the schema, defaults to 1, and no fabric-size code path reads it.

This is a genuine contradiction, not a preference: **FAB-004** in `docs/domain/fabric.md` states
that the effective count is what "both calculators use". The doc and the code disagree, and for
any over-two project the app currently understates the fabric needed. Distinct from Q-002, which
asks how over-count is _decided_ — this is about applying the value Beth has already set.

**Surfaced to Beth** in-session, with the size of the error named and the sequencing trade-off:
P7's whole job was collapsing three copies of the formula into one, and the over-count fix is a
one-place change afterwards versus a three-place change alongside.

**Her ruling: record it now, fix it in a short session straight after P7.** Filed as build-plan
item **F-4**, queued directly behind P7's `/review`. No calculation changed in P7 itself — the
unified calculator preserves today's over-count-blind arithmetic exactly, so P7 neither fixes nor
worsens the error, and F-4 changes it in exactly one place.

**What it changed — closed by F-4, 2026-08-18.** `calculateRequiredFabricEdge` /
`calculateRequiredFabricSize` now take the project's `overCount` as a **required** argument and
divide by it (`calculateEffectiveCount`, exported so the one division has one home); all three
call sites pass the project's real value — `pattern-dive-actions.getFabricRequirements` now selects
`overCount`, and it is on `FabricRequirementRow` so the UI can label what it is showing. There is
deliberately **no default of 1**: a default is the shape the bug had. FAB-004 and FAB-005 in
`docs/domain/fabric.md` follow the code again.

### 2026-08-17 · fabric matching now shows only pieces that fit — ruled during P7

**What happened.** P7 inherited F-2's domain question (its trap ②): what should a project with no
assigned fabric be matched against? Reading the code answered half of it first — the behaviour
had already been written in May 2026 (commit `18859b3`) without anyone asking her, so the
"missing" F-2 fix was in fact a **guess sitting in production**: every unassigned piece was
listed, each judged at its own count, fitting and non-fitting alike, under a heading reading
"Fabrics That Fit".

**Surfaced to Beth** as the decision it always was, including the heading contradiction.

**Her ruling: only show pieces that actually fit — and the same rule applies to both halves of
the list**, the same-count suggestions for a project that already has fabric as well as the
all-counts suggestions for a project that has none. Recorded as domain fact **FAB-006**
(`docs/domain/fabric.md`), which is where the behaviour now lives.

**What it changed.** `matchingFabrics` filters on `doesFabricFit` in both branches;
`fitsWidth`/`fitsHeight` left `FabricRequirementRow` because every row on the list now fits by
construction, and the tab's warning-triangle branch went with them. **Six tests were rewritten to
the ruled behaviour** — three that asserted non-fitting pieces are listed, three that asserted the
fit flags — plus one existing `updateFabric` test given the ownership mock its new precondition
needs. Nothing was deleted to get green: each rewritten test still asserts the same scenario,
against the answer Beth gave.

### 2026-08-19 · P11 was seventeen fixes, three of them gated — split, ruled during P11

**What happened.** P11's own brief carried the trap "honestly too big for one session if each fix
sprouts discussion — apply the protocol §2 size check and split rather than marathon." The size
check found seventeen distinct fixes, and — the part the brief did not anticipate — **three of them
touch review-gated paths**: the display-clamp unification reaches `src/lib/queries/stats/`, merging
the two upload allowlists reaches `upload-actions.ts`, and the comment sweep's last references sit
in `prisma/schema.prisma` and `fabric-calculator.ts`. Batched as one PR, all seventeen would have
stopped at `built, awaiting review`, holding fourteen harmless fixes — a wrong number in an error
message, an unwired delete button, a stray config line — behind a review session, unable to deploy.

**Surfaced to Beth** as a four-option decision with a recommendation, before any code was written.

**Her ruling:** two sessions plus two reroutes. **Batch one** — the fourteen ungated fixes — ships
and deploys the same day. **P11b** carries her two 2026-08-17 rulings, the ones that change what she
sees: the quick-add colour-family picker and the over-logging confirm with the display clamp. It is
gated and UI, so it takes both a preview and a `/review`. The two remaining fixes go to the items
that already own the same decision: the upload allowlists to **P13** (which owns the row about those
two lists disagreeing) and the `schema.prisma` comment to **P9** (which already opens that file).

**What it changed.** The queue gained a `P11b` row; the build plan carries both briefs; the ledger's
P11 closer list records the split and both reroutes. **The generalisable part:** the §2 size check is
not only about token budget — **an item's gated paths are part of its size**, because they decide
whether the work can deploy at all. Batching ungated fixes with gated ones is how a one-line copy fix
ends up waiting on a review of something else. Future size checks split on that seam first.

### 2026-08-17 · the covers already in the library — ruled during P15

**What happened.** P15 put chart covers on the same pipeline session photos use, so a cover is
now stored as a 1200px WebP plus a thumbnail instead of at full upload size. That is
forward-only: it fires when a cover is uploaded or replaced. Every cover already in Beth's
library keeps its full-size original, which is exactly the complaint the item opens with — the
chart she opens today is usually one whose cover was uploaded months ago.

Converting them is a different shape of work: hundreds of stored pictures, each needing a
download, two `sharp` encodes and three R2 calls, which cannot finish inside one request and
cannot be exercised at all from a machine with no R2 credentials. Riding it along would have put
an untestable production job inside an already review-gated item.

**Surfaced to Beth** in-session as a decision: queue the conversion as its own session · or leave
the old covers alone and let each one shrink only if she happens to replace it.

**Her ruling: queue it.** New covers shrink from today; a follow-on session converts the ones
already there. Recorded as build-plan item **P16**, and it is also the remaining pre-condition
for the `covers/unsaved/` lifecycle rule P8 parked — the maintenance-ledger row is updated to say
so.

**What it changed.** No code beyond P15 itself. New build-plan item P16, a queue row, and the
pre-condition text on the abandoned-uploads ledger row.

### 2026-08-17 · retiring the old cover code's tests — ruled during P15

**What happened.** P15 collapses two image paths into one, which retires `generateThumbnail` —
the cover-only, thumbnail-only path. Its tests go with it: five naming it directly and a dozen
whose descriptions did. Hard rule 2 makes a test removal Beth's call, on the record, whatever the
reason.

**Surfaced to Beth** in-session as a decision, with the fact that mattered: every assertion moves
to the new path _before_ the old copies go, so nothing stops being checked.

**Her ruling: retire them.** Test removals approved, on the record.

**What it changed.** The key-pin and ownership proofs moved onto `processAndStoreImage`;
`chart-actions-thumbnail.test.ts` became `chart-actions-cover-image.test.ts` with fifteen clauses
where it had twelve; the auth file's `generateThumbnail` case folded its assertion into the
`processAndStoreImage` case. The retirement itself left the suite count unchanged at 2747; the
layer-1 review's follow-on fixes then took it to 2753.

### 2026-08-17 · the reconciliation story for abandoned uploads — ruled during P8

**What happened.** P8's fourth defect was a decision, not a bug: the chart form uploads a cover
photo or a chart file to R2 **before** Beth presses Save, under the literal prefixes
`covers/unsaved/…` and `files/unsaved/…`. Close the form without saving and the object stays in
storage with nothing referencing it — and nothing in the app can enumerate storage, so no code
can ever find it again. Rate: one stray object per abandoned form, a few pence a year.

The obvious remedy — a Cloudflare object-lifecycle rule deleting anything under those prefixes
after N days — **is a landmine today**, because a cover or file uploaded from the _create_ form
keeps its `unsaved/` key permanently once the chart is saved: those keys are live, not scratch.
Switching the rule on now would delete pictures Beth is still using. Item **P15** (cover
shrinking) is what moves saved covers off the prefix; only after it does is the rule safe.

**Surfaced to Beth** in-session as a decision with three options: leave it and write the plan
down · queue a follow-on item after P15 that turns the storage rule on · build a reconciliation
sweep into the app (list storage, compare to the database, delete what nothing references).

**Her ruling: leave it for now and write down the plan.** No automatic cleanup, no sweep. P8
closes the three real leaks and records this; the abandoned-upload residue is logged on the
maintenance ledger with its exact pre-condition, so a later session can switch on the bucket rule
once P15 has made it safe. Nothing about the app changes for her today.

**What it changed.** No code. A maintenance-ledger row (2026-08-17) carries the residue and the
pre-condition; `docs/INTEGRATIONS.md`'s object-lifecycle section states the decision beside the
mechanics it belongs to.

### 2026-08-17 · the dead cover-optimizer — ruled during P2

**What happened.** P2's brief left one thing for Beth: `confirmUpload` in
`src/lib/actions/upload-actions.ts` has had zero non-test callers since the cover flow moved to
`generateThumbnail`, yet every export of a `"use server"` file is a live POST endpoint — so it sat
there Zod-less, writing a caller-supplied string into a chart's cover fields. It was also the only
code path that would ever have _optimized_ a cover, so chart covers are stored at full upload size
today while session photos are not. Deleting it takes its tests with it, and the 2026-08-17
test-removal approvals named only P3 and P12, so this needed her word (hard rule 2).

**Surfaced to Beth** in-session as a decision: delete and queue the shrinking separately · delete
and drop the idea · wire cover optimization up inside P2. She asked what a senior developer would
recommend, was given the reasoning — dead code that is also an unchecked endpoint is pure risk;
a behaviour change should not ride inside a hardening fix; and when it is built it should be built
on the session-photo pipeline that already runs in production, not on code that never has — and
chose the recommendation.

**Her ruling:** delete `confirmUpload` and its tests in P2 (**test removal approved, on the
record**), and queue cover-image optimization as its own item **after P8**, since P8 owns the same
cover-replace and orphan-cleanup code. Nothing about the app changes for her today.

**What it changed.** `confirmUpload` and `VALID_CHART_FIELDS` are gone; the seven `confirmUpload`
tests went with them. New build-plan item **P15** carries the shrinking, queued behind P8.
`docs/ARCHITECTURE.md`'s "three-step" upload description — which documented `confirmUpload` as
step 3 and had been false since the flow changed — is corrected in the same PR (descriptive
staleness, protocol §6).

### 2026-08-17 · review layer 2 asked Beth to check a preview she could not log into — CLOSED by R-1

**What contradicts what.** `session-protocol.md` §5 layer 2 (and CLAUDE.md's summary of it) says a
UI-touching PR is confirmed by Beth on its Vercel preview before merge — that is the stated safety
valve on D-01, because merge deploys production instantly. **Preview deployments cannot
authenticate.** Every preview returns HTTP 500 on `/api/auth/csrf`, `/api/auth/session` and
`/api/auth/providers` (Auth.js's "problem with the server configuration"), while production returns
200 on all three: the Vercel **Preview** environment is missing `AUTH_SECRET` and probably the rest
of the auth vars. So the only page Beth can actually see on a preview is `/login`.

**Pre-existing, not caused by P10** — verified two ways this session: previews built from code
without the P10 diff fail identically, and the same endpoints return 200 locally the instant a
secret is present. P10 only surfaced it, by being the first item that needed the preview for its
own done-when.

**Why it needs Beth.** Layer 2 is written into the process as a merge precondition. Either the
preview environment gains the auth vars so layer 2 works as written, or layer 2 needs a different
answer for anything behind the login (confirm in production after merge, with `git revert` as the
undo, is the honest alternative — the recovery protocol already covers it).

**Owner if it becomes work:** R-1, which already owns preview-deployment environment topology
(bucket ruled read-real/write-scratch); setting the Preview auth vars belongs beside that.
Maintenance-ledger row carries the evidence.

**CLOSED 2026-08-17 by R-1.** Previews now authenticate and show real data: Beth signed into PR
#85's preview with her production credentials, saw her real chart covers, and uploaded a new one that
landed in the scratch bucket while production's copy stayed put. **Layer 2 works as written for the
first time** — a UI-touching PR can now be shown to Beth on its own preview before merge, which is
what D-01's safety valve always assumed. The interim precedent below (confirm in production after
merge, revert as the undo) is therefore spent, and stands only as the record of how one low-risk
dependency PR shipped while the preview was blind.

**Ruling:** _closed; the standing question is answered by D-15 and D-16._ **Interim precedent set 2026-08-17:** asked whether P10
should merge with its "app demonstrated working" clause unmet, Beth ruled **merge now** — the
advisories were live in production, every automated check was green, and `git revert` of the squash
commit is a one-minute undo. So the working answer today is _signed-in surfaces are confirmed in
production after merge, with revert as the safety valve_. That is a precedent for one low-risk case
(no source change, dependencies only), **not** a general replacement for layer 2: a real UI change
still has nowhere for Beth to preview it, which is why this row stays open.

### 2026-08-17 · D-15 and D-16 · what a preview deployment is allowed to touch — ruled during R-1

**What happened.** R-1 opened on a ruled bucket question (read real, write scratch) and hit two
things the ruling did not cover. First, a preview needs a _database_ before it can show any image
at all, and nothing had ever said which one. Second, the settings a preview needs live in Beth's
Cloudflare and Vercel accounts, and no session can reach them from this machine — no CLI, no
stored credentials, no `.env.local` (checked). Both were put to her in-session.

**D-15 — a preview reads a copy of the database, not the real one.** Previews get their own Neon
branch: real charts, real numbers, honest review, and a click that edits or deletes something
changes only the copy. Rejected: pointing Preview at the production database, because a preview is
a working app — the same hazard the R2 ruling already refused for files, and there is no undo for a
deleted chart. This is the database half of _read real, write scratch_, and the two together are
now the documented shape of a preview (`docs/INTEGRATIONS.md`, Deployment topology).

**D-16 — the keys stay with Beth; Claude writes the steps.** Asked whether to do the settings
herself with an exact list, or hand over a Cloudflare token and a Vercel token so Claude could do
all of it, Beth chose to do it herself. So the standing shape for infrastructure settings is:
**Claude never holds credentials to the live site; it produces the numbered steps and verifies the
result afterwards.** The cost is accepted — a session that needs a new environment variable stops
and asks rather than setting it. Note this is not the same as the file/command contract (protocol
§8): Beth is still never asked to edit a repo file or run a command, and dashboards are not that.

**What happens after.** R-1's code half merges through `/review`; the settings list lives in
`notes.md` tagged R-1; the preview clauses of R-1's done-when are demonstrated once Beth has done
the dashboard pass. The open row above — _review layer 2 asks Beth to check a preview she cannot
log into_ — stays open until then, and D-15/D-16 are what will close it.

### 2026-08-17 · Next.js may not co-author CLAUDE.md — ruled during P10

**What happened.** The P10 security bump moved Next.js 16.2.4 → 16.3.1, and 16.3 ships a new
default (`agentRules: true`) that makes `next dev` append its own marked block to `CLAUDE.md`
and re-add it whenever it is removed. The block's content is benign — "this version differs from
your training data, read `node_modules/next/dist/docs/` before writing code," which is hard rule 8
almost verbatim. The contradiction is about **authorship**, not content: CLAUDE.md declares itself
and `session-protocol.md` the process authorities, and a dependency that edits the authority file
on every `npm run dev` contradicts that.

**Surfaced to Beth** in-session, as a two-option decision: switch it off (one config line) or
accept an upstream-maintained section inside the rulebook.

**Her ruling:** switch it off. `agentRules: false` now sits in `next.config.ts` with the reason in
a comment. Verified: `next dev` no longer touches `CLAUDE.md`.

**What it changed.** CLAUDE.md stays authored only by this project. Future sessions: if the block
ever reappears, the flag was lost — restore it rather than committing the block. Any future
tool that wants to write into the process-authority files is the same question again, and it is
Beth's, not a session's.

### 2026-08-17 · smaller rulings from the post-audit `/cleanup`

Product decisions Beth made during the A-1 triage that bind future sessions — none started as a
contradiction, recorded here per this file's "Also here" rule.

- **Quick-add supplies must ask for colour family.** Today the quick-add path silently files
  every supply under `colorFamily: "NEUTRAL"`, hiding it from the catalogue's colour filter.
  Ruled: quick-add gains a colour-family picker — one extra tap, honest filter. Rejected:
  an "uncategorised" bucket; keeping the silent Neutral. Folds into audit item P11.
- **Logging past 100% warns but allows.** A session that would push a project past its total
  stitch count gets a confirm — "this takes the project past 100%, sure?" — and saves on her
  word; progress _displays_ cap at 100% everywhere (the display unification is P11 regardless).
  Rejected: blocking (wrong whenever the chart's own total is what's off — miscounts, frogging,
  borders outside the count); silent allowing (an extra-zero typo goes straight into stats).
  The warning itself folds into P11; closes the parked question from the 2026-08-16 ledger row.
- **F-3 folds into the chart-form redesign.** The supply stitch-total hint's visibility fix is
  routed to the design track rather than built now — it becomes an input to DS-2/D-2 (the brief's
  trap ① raised the overlap; the cheap version would be work done twice). F-3 leaves the Stage F
  queue; the gap stands until D-2 lands.
- **Test removals approved, on the record (hard rule 2), twice.** ① **P3**: the superseded
  shopping feature (`getShoppingList` — no `userId` filter; `markSupplyAcquired` — no ownership
  check; `shopping-list.tsx`) and the six orphaned components go, **with their ~750 lines of
  green tests** — dead code deleted at the root rather than patched in place. ② **P12**: the
  ~40 phantom tests that cannot fail (self-asserting literals, `toBeDefined()` on typed
  constants) come out; `tsc` already does their real work. Both approved 2026-08-17.
- **Preview deployments: read real R2, write scratch.** R-1's bucket ruling — previews display
  the real bucket's images (honest design review) but their uploads/deletes land in a separate
  scratch space, never production storage. Rejected: full sharing (preview pokes mutate real
  storage); full isolation (previews stay visually blind). R-1's brief builds to this shape.
- **Two gate-config changes approved (hard rule 6).** ① The 55 standing eslint warnings get
  fixed in their own session and the lint step then runs with `--max-warnings 0`, so warnings
  block from then on. ② CI is changed to literally run `npm run gate` instead of re-implementing
  its seven steps, so local-green and CI-green cannot drift apart. Both strictly tighten; both
  approved 2026-08-17; they land together as one gate-alignment fix item.

### 2026-08-16 · two gate questions raised by the layer-1 review of PR #72

**What happened.** The independent pre-merge review of the overhaul branch found two things that
are Beth's to rule on rather than a session's to decide.

**① `gh pr merge` is now auto-approved.** Step 1 added a `permissions.allow` entry for it in
`.claude/settings.json`. Before that, running the merge command surfaced a permission prompt — a
mechanical stop before a production deploy. What replaces it is convention: her word (protocol §5
layer 2, §8). It was in the plan and is not smuggled, but it was never raised as a gate-config
change the way the formatter exclusion was. **Options:** (a) confirm it — recommended, since the
merge already requires her word and the prompt was answered by the same session that would be
merging, so it stopped nothing a rule doesn't; (b) remove the entry and keep the prompt as a
second, mechanical pause. Either way the `--admin` bypass stays blocked by the guard.

**② Should the `revalidateTag("stats")` callers be review-gated?** The stats _cache_ is gated by
its query directory, but the mutations that invalidate it — `chart-actions.ts`,
`supply-actions.ts`, `session-actions.ts` — are not. That trap caused two of the bugs the ledger
was seeded from. **Options:** (a) leave as is — most items touch one of those three files, so
gating them makes almost every build item need a fresh `/review` session, which is a real tax on
a one-item-per-session process; (b) gate them and accept the tax on the ground that the cache
layer is where bugs have actually hidden; (c) let A-1 look first and decide with evidence —
recommended. Recorded in `.claude/hooks/review-gated-paths.txt` as an open question so it cannot
be quietly forgotten.

**③ Four paths were added to the review-gated list during this same review, and she should know.**
The list is the whole of hard rule 3's enforcement (no `guard-merge` exists, D-03), and the review
found it missing files that protocol §5 already names in prose: **`proxy.ts`** — the matcher
deciding which routes are protected at all, so a one-line edit there can silently unprotect the
app — plus `src/lib/r2.ts` (the module that builds the R2 client from the credentials, where the
two gated upload actions only _use_ it), and the `src/app/(auth)/` and `src/app/api/auth/`
directories, where the only `checkRateLimit` caller lives. These were added rather than parked,
because each closes a gap against policy she has already ruled on rather than extending it — but
adding to that list is a gate-config change either way, so **it is hers to confirm or reverse**.
Recommended: confirm. `session-protocol.md` §5 was updated to match.

**What happens after she chooses.** All three are one-line edits to a config file, no code.

**Ruling (2026-08-17, at `/cleanup`):** all three ruled in one sitting.
**① Confirmed** — `gh pr merge` stays pre-approved; her word is the gate (protocol §5), and
the `--admin` bypass stays blocked by the guard. **② No gating** — the `revalidateTag("stats")`
caller files are **not** added to the review-gated list. On the A-1 evidence (report §5:
every defect was writer-side, and the worst offenders call `revalidateTag` from no file a
path gate could watch), the protection adopted instead is the **per-mutation test rule**:
every stats-visible mutation carries a test asserting its `revalidateTag("stats",
{ expire: 0 })` call — audit item P5 completes it, and it becomes the standing pattern for
new mutations. The open-question block in `.claude/hooks/review-gated-paths.txt` is closed
with this ruling. **③ Confirmed** — the four paths added during the PR #72 review
(`proxy.ts`, `src/lib/r2.ts`, `src/app/(auth)/`, `src/app/api/auth/`) stay on the
review-gated list.

### 2026-08-17 · kitting % for a project with no supplies — the rule was decided inside a test file

**What happened.** The A-1 audit found `pattern-dive-actions.test.ts` carrying a test titled
_"returns 100% kitting for project with no supplies needed"_ whose assertion is **0%**, with the
reasoning for the flip written as a comment inside the test rather than surfaced anywhere; a
sibling test hardens _"fabric alone doesn't make a project kittable."_ Both encode product/domain
rules — what the kitting figure should say when a chart has no supplies attached, and whether
fabric counts toward kitted — that trace to no `docs/domain/` fact (KIT-001's nine conditions
are themselves still unconfirmed with Beth, and say nothing about the empty case). The code
ships the 0% reading today.

**Why it needs Beth.** "Kitted" is her practice, not an inference (hard rule 5). Today the
What's Next tab shows a supply-less chart at 0% kitted; the test's title believed it should read
100% ("nothing to gather = ready to start"). Either reading is defensible; only she knows which
matches how she decides a project is ready.

**Her options.** (a) 0% as built — "no supplies recorded" means "not ready; kit list unknown".
(b) 100% — "nothing left to gather" means ready. (c) Neither — show "no kit list" as its own
state instead of a percentage; the only option that never overstates in either direction, at
the cost of a slightly bigger change.

**What happens after she chooses.** The ruling is recorded via `/stitch-fact` (it is a domain
fact about what kitting % means), the test is retitled or reshaped to match, and the What's
Next surface follows — small work, foldable into the audit's P12 or the design track's
DS-3/DS-4.

**Ruling (2026-08-17, at `/cleanup`):** **Keep 0%** — option (a). "No supplies recorded"
means _not ready; kit list unknown_, and fabric alone does not make a project kittable.
Recorded as domain fact **KIT-004** (`docs/domain/kitting-and-storage.md`). The code already
ships this reading, so the only work left is retitling the mis-titled test — folded into
audit item P12.

### 2026-08-16 · gate-config change, applied out of necessity at overhaul step 5

**What happened.** `.planning/` was excluded from both `format:check` and `lint`. Step 5 moved it
to `docs/archive/planning/` — 663 files renamed, 660 of them markdown — and `docs/` **is** inside the
formatter's scope, so the move would have pulled every one of them into `npm run gate` and turned
the gate red on history nobody is going to reformat. The exclusion was carried across the rename:
`.prettierignore` now ignores `docs/archive/`, and `eslint.config.mjs` ignores `docs/archive/**`
where it ignored `.planning/**` (its `// GSD tooling` comment went with it).

**Why it needs Beth.** Hard rule 6 makes any gate-config change drift, and this one was made
inside the migration rather than brought to her first — so it is recorded here for her yes or no
rather than filed as done. **No live code and no live doc lost coverage.** Precisely: 647 of the
archived files genuinely fail `prettier --check` today, which is what would have turned the gate
red. Five files moved _out_ of the formatter's scope that were in it on main — the four
`docs/superpowers/` plan/spec pairs and `docs/tech-stack.md`, all now archived; all five pass
`prettier --check` as they stand, so nothing is being hidden.

**Her options.** (a) Confirm the carry-over — recommended; archived history is preserved
byte-for-byte, and reformatting it would rewrite the record. (b) Reverse it and let the gate
format the archive once — one large mechanical commit, after which the archive is no longer
verbatim. (c) Move the archive out of `docs/` entirely so the question does not arise.

**What happens after she chooses.** (a) changes nothing and this row moves to Ruled. (b) or (c)
is a small `chore/` branch.

**Ruling (2026-08-17, at `/cleanup`):** **Confirmed** — option (a). The archive keeps its
formatter exclusion and stays verbatim, byte for byte. No further work; the carry-over
stands as made.

## Noted at seeding — not drift, recorded so no one re-finds them

Three staleness findings from the 2026-08-16 migration read. **None is a drift row**: each is
descriptive staleness in a file that overhaul step 5 archived, so no contradiction is left to
rule on. They are here only so a future reader of the archive is not misled. All three paths
below are now under `docs/archive/planning/`.

- **`REQUIREMENTS.md` shows POLISH-01 and POLISH-04 as "Pending"**, and their
  checkboxes unticked — but both shipped in Phase 39, and that phase's own
  `39-VERIFICATION.md` records them SATISFIED with the evidence. The requirements table was
  simply never updated after the phase closed. Anyone reading the archive should trust the
  verification file over the table.
- **The `999.x` backlog in CLAUDE.md was substantially stale** — phases 35–39 shipped fixes for
  roughly 30 items without striking them off. Every candidate was re-checked against the working
  tree during the step-2 split; the results are the table in `maintenance-ledger.md`'s seeding
  note.
- **`STATE.md` describes a live GSD process** (`gsd_state_version`, phase/plan
  progress, a resume file) that no longer exists in any form. It is history from 2026-07-02 and
  is superseded by `docs/process/work-log.md` as of this file's creation.
