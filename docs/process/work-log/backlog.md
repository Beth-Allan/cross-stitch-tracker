# Cross-Stitch Tracker — Backlog

**What this is:** things that could be built but are not queued — **feature wishes** and **design
backlog**. Nothing here is a commitment and nothing here is a defect.

**Where things go instead:** defects and code-health warts → `docs/process/maintenance-ledger.md`
· contradictions and spec gaps → `docs/process/work-log/drift.md` · briefed, ordered work →
`docs/process/build-plan.md`. A backlog item leaves this file by becoming a build-plan item
through a `/plan-feature` session, or by Beth ruling it out at a `/cleanup`.

**How things arrive:** `/tweak` (Beth wants something different — logged in her own words), the
drift rule's third branch (an improvement idea, never applied mid-item — protocol §6), and
`/stage-review` (improvement ideas found during review go here, never applied mid-review).

**Seeded 2026-08-16** at workflow-overhaul step 2 from the `999.x` list that lived in CLAUDE.md
(git history, commit `2860057`) and from `docs/archive/planning/REQUIREMENTS.md`'s Future Requirements
section, which had already sorted most of them as `FEAT-F01`–`F16`. Old ids are kept in brackets
purely so a reader can trace a line back through the archive.

---

## Domain-fact-gated — these need Beth before they can be planned

**This wish cannot be specified at all until Beth rules on a cross-stitch fact.** It is one of the
project's two documented scars — the reason hard rule 5 and `/stitch-fact` exist — so it leads
this file rather than sitting in the list below (the other, per-brand skein length, is built: F-16a). **The fact comes first, through `/stitch-fact`
into `docs/domain/`; the feature is planned second.** Guessing the constant is the banned move.

- **Auto-infer overCount from fabric count** _(old 999.14 / FEAT-F10)_ — when a fabric is linked
  to a project, infer whether stitching is over 1 or over 2 from the fabric count, with Beth able
  to override. The old backlog wrote the thresholds as "≤25 → over 1, ≥28 → over 2", **which were
  invented, not sourced** — and 26 and 27 are unaccounted for either way. What the thresholds are,
  whether they are thresholds at all, and what should happen to an existing manual override are
  all Beth's practice. Touches the calculators — review-gated.

- **The best fabric for a project, one piece or shared** · **Beth's wish, 2026-12-27 (D-148 ④): "I would
  like to build a feature later that sorts out the best fabric for a project - single piece or shared."**
  For shared projects the app shows sizes and gives no verdict (Stage G, G-7). Judging several designs on
  one piece needs her facts first: how she lays them out, the gap she leaves to cut between them, and
  the border round one design, which is still unverified (FAB-005, Q-005). `/stitch-fact`, then
  `/plan-feature`. Touches `fabric-calculator.ts`, which is review-gated. **Again on 2026-12-31 (D-181): "I think doing
  the 'fit' calculations and warning me if it looks like things won't work would be super helpful".** Asked whether to
  bring a warning forward, she kept D-148 ④ as ruled, passing over two options: a warning for designs that cannot fit
  however arranged, which needs no margin, and a full check after a `/stitch-fact` sitting. · —

- **Half stitches and blended threads, then French knots and backstitch** · **Beth's list, 2026-12-27 (her item 9):**
  _"Better ways to input half stitches, blended stitches, French knots, backstitch?"_ Asked the main trouble:
  _"Both of the above but mostly if I add half stitches as whole stitches, then the number of stitches the chart
  creates feels 'wrong'. Blended stitches are really annoying to input now because if a design needs 310 for 300
  stitches, then has a blended colour that uses 310 (and 3799 for example) with 400 stitches, that's only like
  half the skein use, but where do I add those? I have to manually add half the stitches to each colour, etc,
  etc. Mostly half stitches and blended stitches are what are very annoying/frustrating to me."_ Nothing records
  a kind of stitch today: a project's thread line is one thread and one count, the same thread cannot be on a
  project twice, and a session is one count. How each kind uses thread, and how each counts toward a chart's
  total, are her facts and are not in `docs/domain/` (her "like half" is not yet one). `/stitch-fact` first, then
  `/plan-feature`. Touches the skein calculator, which is review-gated. · —

## Feature wishes

Ordered roughly by how often the old backlog note suggested Beth ran into them; the order carries
no commitment.

Each line: wish · what it is · old id (`—` where there was none).

- **Statistics, more interesting: a whole section of work** · **Beth's wish, 2026-12-28, at `/tweak` on her "more
  series information in statistics" (tweak list, 13):** _"Honestly - I feel like "make statistics more interesting"
  should be a whole work section. Maybe better to take it off tweaks and move it into a whole work section after SAL
  and Series?"_ Asked now or later, she chose "Later". `/plan-feature`, after Stage S and her series wishes (next
  entry); the queue holds its row. **The series wishes have no row of their own**, so a session that reaches this one
  before they are planned asks her which goes first. **What she picked for series**, each an option's label with what the
  option said:
  - "Series progress (Recommended)": a ranked list like Designer Completion, each series with its percent finished
    and the count ("Celtic Santas 43% (3/7)"), closest to finished first, a name opening the series. It counts the
    charts she owns, as the series boxes do.
  - "Most stitched series": a ranked list like Most Stitched Genres, the stitches logged in each series and how many
    projects they came from; a series with nothing stitched stays off it.
  - "Series at a glance": how many series she has, and how many are finished, in progress and not started.
  - Offered and not picked: "Still to collect" (owned out of each series' total, and how many are left to get).

  **What the planning session has to bring:** what would make the rest of the page more interesting is not asked yet;
  no design shows series on the Statistics page (hard rule 4), and its redesign is DS-4 → D-4, so the two are planned
  together; the entries here that touch the page are "Stats from library data", "The thread line on the stats page",
  "Estimated completion dates" and "A picture of a chart's colours". Review-gated (`src/lib/queries/stats/`). · —

- **Series: several designers, kinds of series, a quick pick of the series' colours** · **Beth's list, 2026-12-27 (her item 5):** _"Series work - multiple designers, shared colours (quick colour select?), different kind of series - freebies vs from one designer?"_ Asked what shared colours means: _"I think we built this already - it's being able to have a quick select of colours already used in the series so I can easily pick repeats. Similar/the same to how SAL colour picking we built works."_ That picking is S-10's, between the parts of one project: designed (DS-7), queued, not yet built. Nothing offers a series' colours to another chart in it. Several designers shipped 2026-12-28 (D-162, PR #350): a series names whoever designed its charts. It has no kind. This is not Stage G, which shares one lot of thread. `/plan-feature`, after S-10 so it can reuse its box. · —
- **Company and designer as two names** · **Beth's list, 2026-12-27 (her item 10):** _"Designer vs Company name (ie: Unconventional XStitch and the designer would be someone else? Or the artist?)"_ Asked which names a chart should hold, she chose "Company and designer" over a third name for the artist. Today a chart has one designer name, and the designer form's own example is a company. What she calls each and which a chart must have are her vocabulary: `/stitch-fact`, then `/plan-feature`. A schema change. · —
- **A picture of a chart's colours** · **Beth's list, 2026-12-27 (her item 17):** _"some sort of visual representation of charts and their colours — a heatline or something using the overall stitches and the number of stitches of each colour."_ New. A colour's count exists where she entered one; a colour with no published swatch (D-42 ③, D-138) has nothing to draw. Where it shows (the chart's page, cards, stats) is not asked yet: `/plan-feature`, with a `/design-session` for the look. · —
- **Genres, tidier** · **Beth's list, 2026-12-27 (her item 18):** _"re-org genre tag structure (nested?)"_ Asked what shape, she chose "Not sure, just tidier". Genres are one flat list of names, a row of pills on the chart form, and Browse has no genre filter. The shape is worked out with her: `/plan-feature`. · —
- **Kreinik: stay a thread, or go back to a specialty item?** · **Logged by `/tweak`, 2026-12-13, to decide later. Not queued, and it holds up nothing.** Beth asked why Kreinik is a thread. Told it was her ruling D-40 ② (2026-10-25, F-16), she said: _"I'm not sure I fully understood what you were asking. Let's put that into our future list of tweaks - to figure out whether it should remain as thread or go back fully to specialty item."_ D-40 put the question as an option list: three brands, one Kreinik brand with lines inside, or keep it a specialty item. Re-ask it as **what each answer does for her**. **As a thread** (today): the app works out spools needed from each line's own length (THR-010; used whole, THR-013), Kreinik joins the shopping list and the kitting figure the way DMC does, and it carries C-1b's colour list and discontinued marks. **As a specialty item**: she types the count herself, with no spool maths, and it leaves the thread screens. Going back would undo built work: F-16a's Kreinik lines, C-1b's catalogue and the colours on any project lines, so it needs its own `/plan-feature`. The spec's original placement (`CROSS_STITCH_TRACKER_PLAN.md` §4.2, "Kreinik is most common" under Specialty Item Database) is what D-40 withdrew. A ruling either way goes to `drift.md`. · —
- **Part skeins: a need like 2.5** · **Beth's wish, 2026-12-25 (D-131): "Can't it allow decimals? Maybe I don't need a whole skein?"** Need and Have are whole numbers in the database, so F-27 rounds a part up instead. Doing it changes three supply tables (review-gated), and asks her what a part means for the shopping list (does 2.5 still mean buy 3?), for Have, for beads and specialty items, and for the calculator, which works in whole skeins. · —
- **Thread and specialty-thread catalogues** · **Planned 2026-10-25 as Stage C — C-1 Kreinik (with the loader), C-2 Mill Hill beads, C-3 Anchor (D-42); the briefs in `docs/process/build-plan.md` are the spec now. Weeks Dye Works is C-4a, briefed 2026-12-26; her other hand-dyed brands are C-4, not yet briefed: "Hand-dyed brands later" — a second `/plan-feature` when she asks.** Beads joined the plan on her word: "and we should build in bead catalogues to the plan too since they're related." Pre-load other brands' catalogues the way DMC's ~500 colours are. Beth's words: "We wanted to bulk add these large thread/specialty thread catalogues, right?" — first Kreinik ("populating the database with the kreinik stock first"). The plan names Mill Hill beads, Kreinik and Anchor (`CROSS_STITCH_TRACKER_PLAN.md` §9) and leaves the data source open (§10 item 4); beads are in, on her word (D-42 ①). A Kreinik catalogue needs F-16a's thread lines to load into (D-40). · —
- **Catalogue swatches where the maker publishes none** · **Beth ruled no stand-in swatch (D-42 ③, 2026-10-25):** a Kreinik, Mill Hill or Anchor colour shows its code and name with a "no published colour" mark. The two options she declined stay available as a later `/tweak`: an approximate colour read off Kreinik's own chart by a script (metallics would look dull), and the nearest DMC's swatch for a bead via the Mill Hill–DMC conversion chart. The Anchor dataset C-3 reads (`Kate-nc/cross-stitch`, ISC) also carries RGB it calls "screen approximations", left out under the same ruling — switching them on is the cheapest of the three. · —
- **A restored chart draft re-reads its threads' lines** · A draft saved in the browser keeps each thread row's need and the line it was worked out from. If a thread's line changes between saving and restoring — F-16a's deploy (rows saved before it carry no line at all), or a thread moved to another brand in the catalogue — the restored need is the old line's figure, and it reaches the saved project as a calculated need. Rare and short-lived (a draft lives only until the chart is saved), and never a wrong figure for DMC, which is all production holds. Fix: on restore, look each thread up by its id and recompute the needs not typed by hand from the current line, unknown where the line is unknown. Raised by CodeRabbit at `/review F-16a` (2026-10-31), widening the pre-deploy case PR #150 already records. **Widened again by F-19** (CodeRabbit at `/review F-19`, 2026-11-01): a draft saved before F-19's deploy restores each thread row with `line: null` and the need worked out at the old 18-inch cut — up to about a skein high — until a stitch count is edited, so "never a wrong figure for DMC" no longer holds for a draft that straddles that deploy. PR #154's layer-1 dismissal ("reads unknown rather than wrong") was half right: the line reads unknown, the need does not. · —
- **The supply searches find a brand's or a line's name** · **A project's supply search does this since 2026-12-28** (her tweak 4); the Supplies page is what is left. Since C-1e the BRAND column reads "Kreinik · Very Fine #4 Braid", but the Supplies page's search (`supply-catalog.tsx`, the thread and bead filters) matches only the code and the colour's name, as it always has for the brand, so typing "Braid" finds nothing. The shopping list's search already matches the brand and, since C-1e, the line. Worth adding when C-1b's Kreinik colours make it bite: a line name and a brand name in the two filters, test-first. Raised by C-1e's layer-1 `/code-review` (2026-12-11). · —
- **Estimated completion dates** · "at this pace, finish on <date>", computed from session averages and remaining stitches, shown on project detail and dashboard cards. The estimate engine already exists (`queries/stats/completion-estimates.ts`) — this is largely about putting it where Beth looks. · 999.7 / FEAT-F08
- **The thread line on the stats page** · C-1 shows a several-line brand's line (Kreinik Very Fine #4 Braid, Fine #8 Braid…) on the supply screens (moved there from F-16b by D-42); the stats page's thread insights (`src/lib/queries/stats/thread-insights.ts`) still name a thread by brand and colour code only. Left out because the stats queries are review-gated; a small gated item if Beth wants it once she has Kreinik colours logged. · —
- **Duplicate chart detection** · warn before creating a chart that may already exist. At 500+ charts this is a real risk, and the warning has to be a nudge rather than a block — near-duplicate names are legitimate in a series. · 999.0.4 / FEAT-F01
- **Quick-add missing supplies from project detail** · create a supply inline, without navigating away and losing the page. · 999.0.10 / FEAT-F02
- **Supply detail modal** · read-only view of a supply with a "used in projects" list. Detail note at `docs/archive/planning/backlog/999.1-supply-detail-modal.md`. · 999.1 / FEAT-F05
- **Bulk supply editor** · edit many supplies at once instead of one at a time. Detail note at `docs/archive/planning/backlog/999.2-bulk-supply-editor.md`. · 999.2 / FEAT-F06
- **Fabric type hierarchy** · replace the flat fabric-type dropdown with a hierarchy. **Partly a domain question** — what the hierarchy's levels are is Beth's vocabulary, so this needs a `/stitch-fact` pass before planning. Detail note at `docs/archive/planning/backlog/999.3-fabric-type-hierarchy.md`. · 999.3 / FEAT-F07
- **Auto-status from kitting activity** · auto-move a project to "Kitting" when supplies start being added. **Also domain-gated**: whether Beth wants her status column moving without her is her call, and `/stitch-fact` records what "kitting" means before anything automates it. _2026-10-25: for **Kitted** she has ruled — she sets it herself (KIT-006); whether **Kitting** should move by itself is still hers to say._ · 999.10 / FEAT-F11
- **Stats from library data, not only from sessions** · thread colours, designer completion, stitched genres and similar sections show nothing until sessions are logged, though the collection itself could populate them. Beth's framing: these should be available on a library basis. Probably the highest-value wish here — it makes the stats page useful on day one instead of after months of logging. _2026-12-27: the opening is out of date. Read from the code at `/tweak`, the thread, designer and genre lists already read the whole library. For genres she has since ruled the other way (D-149 ①): Most Stitched Genres ranks what she has stitched, and the Genre Distribution chart stays the library's view._ · 999.67 / FEAT-F13
- **Project supplies as a separate tab** · move supplies off the chart detail page into `/charts/[id]/supplies`. Written 2026-04-10 when the page was shorter; **the design track will answer this on its own** at the chart-detail redesign, so it is here as an input rather than a feature to plan separately. Detail note at `docs/archive/planning/backlog/999.4-project-supplies-tab-layout.md`. · 999.4
- **Collapsible projects in shopping list** · collapsed as the default state. · 999.0.12 / FEAT-F03
- **SearchToAdd side-by-side layout** · desktop two-column grid while active, mobile overlay fallback. Design-track input as much as a feature. · 999.0.15 / FEAT-F04
- **Thread detail pages** · `ThreadInsightList` items are not links because there is nowhere to link to — the wish is the destination page, not the link. · 999.43 / FEAT-F15
- **StatusGroup per-group deselect** · "Select all" is additive-only today; make it a toggle. · 999.59 / FEAT-F14
- **Visible commit affordance on the supply table's add row** · Enter works, but a mouse-first user has nothing to click. Design-track input. _2026-12-27: the add row now has a tick button ("Add supply to table"), so this may be done: for `/cleanup` to say._ · 999.15

- **A progress photo for each part stitched in a session** · **Beth's wish, 2026-12-30 (`/walkthrough S`):** _"Let's
  leave it how it is for now, but in the future, I'd like to have it as B."_ B, as put to her: "One photo per part
  you stitched. Each part's number box gets its own photo, so you could see each part grow over time. Projects
  without parts stay at one photo." Today a session has one photo (`StitchSession.photoKey`), however many parts
  share it. Needs a column on `StitchSessionPart`, so a migration, and the session photo's storage: both
  review-gated. Still to ask her: what the one photo becomes on a project with parts, "Not for a part" stitches
  and photos already saved included, and where a part's photos are seen together. · —

**Cross-reference:** old `FEAT-F12` (StorageLocation/StitchingApp multi-user hardening, 999.0.17)
is **not** in this list. Its access-control half — no ownership validation on writes — is a
security wart and lives in the maintenance ledger, where the A-1 audit will pick it up. Only the
multi-user _feature_ would be a wish, and this is a single-user app.

## Beth's tweak list, 2026-12-27 — queued, one per `/tweak`

Beth brought the rest of her notepad list, sixteen items (her numbers are kept). She ruled these eight be built
"Soon, after the visual bugs" (D-149 ②). **The queue's `/tweak` row takes the top one not yet marked taken or closed**,
shows it to her on a preview, and marks it taken here with its PR; the row leaves the queue with the last. Each
is a change to a screen without canon, so it follows what is built there and DesignOS (hard rule 4) and stops for
her where neither shows the control. The order is the logging session's, most-hit first, and hers to change. The
rest of her list is in the other sections of this file (9 above; 5, 10, 17 and 18 under Feature wishes; 7, 24 and
the spacing half of 23 under Design-track inputs), and 25 is a fault (maintenance ledger, 2026-12-27).

1. **Taken 2026-12-27, PR #330 · Her 14 · A colour just added shows at the top** · _"better way of adding
   supplies, especially with long lists of colours (scrolls off the bottom of the screen so it's hard to see what
   colour has been added)"_; at `/tweak`: _"colors I add show at the top of the list instead of the bottom"_. Newest
   first in every section, on a project's Supplies tab and in a new chart's supplies step; A-Z is unchanged.
   **The earlier try she remembered:** sketches 001 and 002 (May 2026) and the table's design (`docs/archive/planning/`,
   `10-UI-SPEC.md`, "newest first within section") had it, but the next step kept the older rule, the order added, so
   that a pattern's list can be checked for gaps (D-21 in `07-CONTEXT.md`). It never reached the app, so it was never tried and dropped.
2. **Closed 2026-12-28, nothing to build · Her 12 · Backing out of a colour picked by mistake** · _"Way to cancel out
   of adding a new supply other than adding it, then deleting it"_. The way out was there and did not show. Watched in
   Safari's engine: a picked colour is not saved, and the small X beside the Stitches box, or Esc while typing in
   Stitches or Need, clears it. Offered a "Cancel" by the tick or a bigger X, she said: _"I hadn't noticed the x, but
   now that I see it, it should work. We don't need to change anything."_
3. **Taken 2026-12-28, D-153, PR #336 · Her 3 · The chart's stitch count, from the supplies step of a new chart** · _"Better way to adjust stitch
   count other than clicking back from supplies"_. Her case: "Adding a new chart". The supplies step shows the
   total in its bar, read-only, and "← Details" is the only way back to it. Her reason, at `/tweak`: the count is
   an estimate from width × height, and her colours' exact stitches are "the number I usually want to use".
4. **Taken 2026-12-28, D-154, PR #337 and #338 · Her 4 · The supply search answers faster** · _"Speed up supply searching?"_
   Asked what is slow when adding colours to a project, she chose "Waiting for results" over finding the right
   colour. Two jobs, both on her word: _"Yes, let's move to Oregon and queue the instant search thing."_ The app moved
   from Virginia to Oregon, beside its database (#337); then the colour list is loaded once and searched in the browser,
   on a project's Supplies tab and in a new chart's supplies step (#338). **Her question:** _"Will the instant search
   option add a large memory overhead or anything to my browser?"_ Checked when built: about 60 KB to download, for 635 KB
   of list. The same search now finds a brand typed with the name, and ignores a space round the text and the shape of
   an apostrophe.
5. **Taken 2026-12-28, D-155, PR #339 · Her 20 · "Want to start next" in one click** · _"quick way to indicate I want
   to start a chart soon without having to find the pattern, click, edit, etc."_; at `/tweak`: _"marking a chart want to
   start in one click/step"_. A star on Browse cards and rows, What's Next cards and the chart's own page. What's Next
   now lists the starred charts, then those at least 90% kitted; the Dashboard shows six, then a link.
6. **Taken 2026-12-28, PR #340 and #341 · Her 21 · A chart's series, where she looks** · _"put series information on the pattern dive page"_. Pattern
   Dive has a Series tab and a Series filter already. She wants all three places offered: the chart's own page,
   Browse cards and rows, and more on the Series tab itself. These are the design inputs already below (the
   series name under pattern details; on gallery and project cards; cover previews per series), now hers to
   have sooner. At `/tweak`, 2026-12-28: _"showing a series in more places"_. **Built (#340), in DesignOS's
   wording:** the series beside the designer on Browse cards, list rows and the table, and under the title on
   the chart's own page, whose Pattern Details also links to the series and says how many are in it.
   **Then the covers (#341)**, at `/tweak`: _"more series work (covers?)"_. Offered a row of four, a strip to scroll
   or every cover small, she chose the row of four, "+3" on the last when there are more, on Pattern Dive's
   Series tab and the Series page both. What else she wants soon is 10 to 14, below.
7. **Taken 2026-12-28, D-149 ③ and D-156, PR #342 · Her 23 · The shopping list shows what a project needs before it is
   ticked, and its size** · _"shopping list - should be able to expand to see what items are needed before selecting
   as a chart. ... Should also have the size tag (mini, small, medium, large, etc) on the project details and stitch
   count."_ Each row opens unticked, counts only what is left to buy, and shows its stitch count and size tag (the
   tag's boundaries are still Q-003). The spacing half of her item is a design input (below, DS-5).
8. **Taken 2026-12-28, D-149 ① and D-157, PR #343 · Her 16 · Most Stitched Genres counts what she has stitched** · _"stats page - most stitched genres
   should have the number of projects (like top thread colours), and most stitched genres is technically wrong?
   I haven't stitched any of the genres showing up - they're just ones I want to stitch."_ Each genre
   shows its stitches done and the number of projects they came from; a chart with nothing logged adds nothing, and a
   finished one adds only what was logged.
9. **Taken 2026-12-28, D-158, PR #344 · New, at her 20 · Charts to kit up first** · _"It might be helpful to do a separate tweak for indicating
   charts that I'd like to focus on kitting up with priority as a separate tweak though."_ A shopping bag beside the
   star marks a chart. Marked charts lead the shopping list and have their own list on What's Next, until fully kitted.
   Where it should live for good is a design input (below, "Whole-app").

10 to 14 are what she picked or typed on 2026-12-28, asked what else about series she would like soon:

10. **Taken 2026-12-28, PR #345 · Show how many you own** · on a series' box, where its total was entered: "3 of 7
    finished · 7 of 12 owned", on Pattern Dive's Series tab and the Series page both. A series with no total still
    reads "3 finished · 7 charts", and 11 is what lets her enter one afterwards.
11. **Taken 2026-12-28, D-159, PR #346 · Edit a series properly** · once a series existed only its name could be
    changed. At `/tweak`: _"editing a series properly please"_. The pencil on a series' page opens one box with its
    name, designer, total and notes; the notes show on the page; "Add Series" offers the designer too.
12. **Taken 2026-12-28, D-160, PR #347 · Add charts from the series** · "Add Chart" on a series' page opens a search of
    every chart outside it; a click adds one and the box stays open for the next. A chart in another series says which,
    and a click moves it. The bin on each row takes a chart out, asking first; the chart is never deleted.
13. **Closed 2026-12-28, moved, not built · Series in the statistics** · _"more series information in statistics"_.
    Asked what she wants to see, she picked three things, and asked that statistics become a section of work of its
    own: "Statistics, more interesting", the first entry under Feature wishes, holds her words and her picks.
14. **Taken 2026-12-28, D-162, PR #350 · Several designers on one series** · _"Allowing series to have multiple
    designers"_; at `/tweak`: _"letting a series have mutliple designers."_ Offered names she picks, the charts' own
    designers or both, she chose "From its charts": a series names whoever designed the charts in it, and the Designer
    box 11 added is gone. No schema change after all. On the preview: _"have the designer also on the series tiles
    when I click on a series"_, so each chart's row on a series' page names its designer, as DesignOS draws it.

## Tweaks taken on the spot

A `/tweak` Beth chose to have built **now** is logged here in her own words and marked taken, so
the wish is on paper even though it never waited in the list above.

- **One permanent preview address** _(2026-12-28, D-161, PR #348 — taken now)_: _"I'm not looking at the previews
  because it's too annoying to log in every time lol"_, and _"is there a way to log into the preview more easily"_.
- **30 count** _(2026-12-27, D-152 — taken now, `fix/thirty-count-fabric`)_: _"we need to add 30 count to the list
  of possible fabrics (or an "other" option where I can manually enter the count?)"_ Offered both, she chose 30 on
  the list, without the "Other" box.
- **One count list everywhere** _(2026-10-24, D-29 / D-31 — taken now, `fix/one-count-list`)_:
  _"they should be the same everywhere. The same 10 as the fabric picker."_ Pattern Dive's size
  reference stopped at 28; it now reads the fabric picker's ten. On the closed row's quick look,
  first _"Keep 14, 18, 25 — but all three should always be over 1"_, then, on seeing over-1 sizes
  beside "stitched over 2": _"You're right that the always over 1 is weird when they're
  specifically marked over two"_ — so over-1 rows show 14, 18, 25 and over-2 rows 28, 32, 36.

## Design-track inputs

**Not wishes and not queued work** — these are the things a `/design-session` must have in front
of it when it reaches the relevant screen. Beth's ruling D-10 dissolved Phase 40 and the display
half of Phase 41 into this list, on the reasoning that **polishing UI that is about to be
redesigned is work done twice**: every item below sits on a surface the D-07 redesign order
reaches. Nothing was dropped.

**These move to `docs/design/screens.md` (the manifest **file** — not `docs/design/screens/`, the directory canon lands in)** when that manifest is scaffolded at overhaul step 8,
filed against the screen each belongs to. Until then this is their only home — do not let step 8
leave them behind.

**Whole-app, "Kit up first":**

- **Where the kit-up-first mark belongs** _(Beth, `/tweak`, 2026-12-28, D-158)_: _"Add a note for our redesign (when
  we get there) to think carefully about where this should go properly."_ Today a bag sits beside the star on Browse,
  on a chart's page, on What's Next and on the shopping list, and the marked charts gather at the top of the shopping
  list and under a heading on What's Next. The Dashboard and a Browse filter were offered and not taken. Weigh the star
  and the bag together, on every screen that carries them.

**Whole-app, every date field:**

- **Empty date boxes in Safari look filled.** Safari on macOS draws today's date into an empty
  `<input type="date">`, so a blank Start/Finish/FFO Date reads as set and cannot visibly be
  cleared — the value really is empty and saves as no date (Beth confirmed, 2026-10-14). Every
  native date box in the app inherits it (chart form, session log), and any future date field will too. A session deciding date
  fields should cover: what an empty date looks like, and how a set date is taken back out. Beth
  deferred the fix here rather than patch it ahead of the redesign (D-23). _(from a 2026-10-14
  `/broken`)_

**Whole-app, any image-bearing screen** — no single redesign owns it:

- **How should images load?** P14 turned `@next/next/no-img-element` off (2026-08-20, Beth's
  ruling) because it asks for something this app cannot do: every image is a presigned R2 URL
  expiring in an hour, so `next/image`'s optimizer cannot cache or transform it, and the three
  components already on `next/image` all pass `unoptimized`. That silenced the warning, **not the
  question** — the app renders **16** raw `<img>` tags across the gallery, dashboard, chart tabs and
  the session modal (a 17th is a test's mock), with no shared component, no consistent placeholder or failure state, and no
  answer on sizing, `loading`/`decoding` defaults or layout-shift. The real shrinking happens at
  upload (`processAndStoreImage`, P15; P16 backfills the library), which is the right layer — what
  a design session owns is what the browser is asked to draw. _(from the 2026-08-16
  maintenance-ledger row, which flagged this as a design-track question, not a lint opinion)_

**Whole-app, the palette itself** — DS-1, the foundation session:

- **Four pairs of today's colours fall short of the contrast a reader needs** (WCAG AA: 4.5 to 1 for text,
  3 to 1 for a box's edge), worked out from the tokens in `src/app/globals.css` by the Impeccable audit at
  `/stage-review S`, 2026-12-30, and not seen on a screen. A form's hint text (`text-muted-foreground/70`,
  `form-primitives/form-field.tsx`) is 2.74 to 1 on a card and 3.97 in dark mode; Stage S leans on it, since
  "No date. It will read…" is the only sign that an emptied date box is empty. `text-primary` as a small link
  is 3.67 to 1 on a card, and so is white on the primary button; the open part's actions are such links.
  Grey on grey (a part row's number square, "5 of 24 ticked") is 4.42. An input's border is 1.49, and the
  destructive button's text 3.99. Whatever palette DS-1 lands should clear these by its tokens, not screen
  by screen.

**Chart form + detail** — redesign #1 (D-07), design item DS-2 → build item D-2:

- **The cover's crop guide dims the whole page.** In focal-point edit mode the 4:3 guide dims
  everything outside it with a `9999px` box-shadow and no clipping ancestor, so the title, buttons
  and header darken too, not just the picture. What the edit mode should look like is a design call
  — Beth handed it here at the 2026-10-24 `/cleanup` (ledger row 2026-10-14 ①). _(from the ledger)_

- The supply stitch-total hint is visible only in Details mode — nothing warns, while actually
  working in supplies, that the stitch count is missing or stale. Was build item **F-3**;
  rerouted here by Beth at the 2026-08-17 `/cleanup` (fixing placement on a screen about to be
  redesigned is work done twice). The redesign owns where the hint lives; smallest honest
  surface, not a new layout region. _(old 999.73, FIX-02)_ **A new chart's supplies step has it since D-153**; an
  existing project's Supplies tab still does not.

- Chart form has an unexplained gap above the breadcrumb/SummaryBar in supply mode. Not a Phase
  27 regression — the Activity component predates it. _(old 999.74, POLISH-05)_
- `InlineCreateDialog` labels are generic across supply types; they should contextualize per type
  ("Colour Name" for beads, "Product Name" for specialty) and say what is optional. _(999.17,
  POLISH-05)_
- Focal-point action bar overlaps the hero image in edit mode, making the bottom ~25% of the
  image unreachable for focal-point placement. Needs the controls moved off the image or floated.
  _(999.20, POLISH-03)_
- Series name should appear under pattern details on `/charts/[id]`. _(999.87, SERIES-02; built, PR #340)_
- Cover image preview aspect ratio — `object-contain` or a dynamic ratio instead of the current
  crop. _(999.6, FEAT-F16)_
- The supply stitch-total hint is invisible outside Details mode — **this one also exists as
  build item F-3**, which is a live overlap Beth rules on at the Stage F `/cleanup`: fix it small
  now, or fold it into this redesign. Recorded in both places on purpose so neither loses it.
  _(999.73, FIX-02)_

**Browse + gallery** — redesign #2, DS-3 → D-3:

- **`/charts` loads everything at once.** `findMany` with no `take`/`skip`, and the page eagerly
  loads all five tab datasets every render (≈33 queries at today's volume; junction rows ≈30×
  chart count). The product is specified for 500+ charts, so page-by-page loading is designed into
  this screen rather than retrofitted — Beth's ruling at the 2026-10-24 `/cleanup` (ledger row
  2026-08-16, pagination). P9b's `/sessions` pattern is the one to reuse. _(from the ledger)_

- Shopping-for bar pills should be squared-off chips with borders in a contained card-like bar,
  matching the mockup, instead of full-round pills. _(999.12, POLISH-02)_
- Series name on gallery and project cards. _(999.88, SERIES-02; built, PR #340)_

**Dashboard + stats** — redesign #3, DS-4 → D-4:

- The stats thread list's no-colour square follows the no-colour look Beth picks at DS-5 (entry
  under Supplies + shopping below).
- What's Next cards should use gallery-card presentation matching the Browse tab. _(999.8,
  POLISH-02)_
- The "Kitting" label is misleading at 0% progress when no supplies are tracked — needs a
  different label or none. **Half domain question**: what Beth calls that state is hers to say.
  _(999.9, POLISH-02)_
- `BucketProject` cards use `object-cover` but never apply focal-point styling, so the focal
  point Beth set is ignored on the dashboard. Needs `focalPointX/Y` threaded through the type,
  the query and `bucket-project-row.tsx`. _(999.18, POLISH-03)_
- Centralize the 7-status colour palette as CSS custom properties — raw Tailwind scales are
  scattered across `gallery-card`, `bucket-project-row`, `whats-next-tab`, `status-badge` and
  `fabric-requirements-tab` (the last named by F-5's layer-1 review, 2026-08-18: the tab is
  emerald/amber/stone throughout, and F-5's new qualifier card matched its neighbours rather than
  standing alone in semantic tokens).
  **This is D-1's territory, not a separate job**: the token swap is where it gets fixed, and the
  no-hardcoded-colour grep joining the gate is what stops it growing back. _(999.66)_

**Supplies + shopping** — redesign #4, DS-5 → D-5:

- **The discontinued mark (C-1m and C-1n, D-51) was never designed.** It is an outline badge reading
  "Discontinued" beside the colour's name and a muted note under it
  (`supplies/discontinued-mark.tsx`, built 2026-12-12), chosen by Beth from a text mock; the
  Supplies grid card has room for the word alone. On the thread form, and the bead form since C-2c
  (D-111), it is a tick box with a note box that opens while ticked. It sits beside C-1's empty swatch and the thread's line in the label.
  DS-5 should settle how the three read together on a row. **Beth wants better options explored**
  _(C-1n preview, 2026-12-12)_: approving C-1n, she asked for a note _"that I'd like to explore
  better options for this because it's awkward how it is now."_ Since C-1n, every surface puts the
  word and the note on a line of their own under the name (`DiscontinuedLine`): the project's
  Supplies tab, both pickers, and the shopping list's three views. So DS-5 shows her a few
  alternatives for the mark as well as the no-colour look, and the fidelity fix applies her choice
  everywhere it shows. **The grid's cards should all be one size** _(Beth, C-1h preview,
  2026-12-13)_: on Supplies, a card with the badge is taller than its unmarked neighbours in the
  same row (her screenshot: DMC 127, marked, beside two Kreinik 127s). Whatever mark DS-5 lands
  on, the cards in a row keep one height.
- **The Supplies grid's boxes and swatches do not fit each other** _(Beth's list, 2026-12-27, her item 24)_:
  _"supplies tab - boxes either need to be smaller to match the colour swatches OR colour swatches need to get
  more rectangular to take more space."_ The swatch is a fixed 48 px square in a card several times as wide
  (`color-swatch.tsx`, `supply-grid-view.tsx`). Read as the Supplies page's grid; it goes with "The grid's cards
  should all be one size" above.
- **The shopping list wastes space** _(Beth's list, 2026-12-27, the spacing half of her item 23)_: _"there needs
  to be less padding between the items/more space efficient."_ The rest of that item is queued (tweak list, 7).

- **"No colour" should look like grey with lines through it** _(Beth, `/tweak`, 2026-12-12 —
  logged for the design track on her choice)_. At C-1m's preview she asked for _"No colour" drawn
  as grey with lines through it_; asked which lines, she said _"Since we're adding it to the
  design track, I'd like to explore a few different options for it when looking at design."_ So
  DS-5 shows her a few no-colour looks to pick from, weighed against D-42 ③ (no stand-in swatch: a
  grey fill must not read as a real colour). Today it is an empty outline circle
  (`supplies/color-swatch.tsx`, C-1), used across Supplies, the project tab, the pickers and the
  shopping list; the stats page's thread list draws its own plain grey square
  (`stats/thread-insight-list.tsx`), which should follow the same choice. **The fidelity fix:**
  whichever look she picks, D-5 (or a small fix straight after DS-5) applies it to both, so the
  app actually changes.

- **The shopping list reads every junction row.** `getShoppingCartData` loads every
  thread/bead/specialty row of every unfinished project with its supply and brand joined — the
  only unbounded read whose rows are the point. Designed into the D-5 shopping screen, not
  retrofitted — Beth's ruling at the 2026-10-24 `/cleanup` (ledger row 2026-08-20). _(from the
  ledger)_

- Supplies page flashes a wrong view on first load — likely SSR cookie or middleware. _(999.5,
  POLISH-05)_

**Reference data (fabric, designers, series, storage)** — redesign #5, DS-6 → D-6:

- Series detail page `/series/[id]` should use card-style rows rather than the current list.
  _(999.86, SERIES-02)_
- **Built 2026-12-28, PR #346 · A series' designer can only ever be set while adding a chart.** The "Add Series" button on
  the Series page creates the series with no designer and offers no way to pick one, and editing
  a series afterwards keeps whatever designer it already had. The only path that sets one is the
  inline "Add New Series" box inside the chart form, which copies the chart's designer. So a
  series card reads "by <designer>" only if it happened to be born that way. _(Noticed during
  F-1, 2026-08-18 — F-1's scope was the wrong name, not the missing form field.)_
- Pattern Dive Series tab should show chart cover-image previews per series, grid or carousel.
  _(999.89, SERIES-03; built, PR #341)_
- **"Series - improve series page"** _(Beth's list, 2026-12-27, her item 7)_: her words in full; what else
  she has in mind was not asked. The three inputs above are DS-6's to show her. The series name on a chart's
  page and on cards, and the Series tab's covers, are built (tweak list, 6), as are 10 and 11 there; 14 is queued sooner.

## From `/stage-review S`, 2026-12-30 — ideas, none applied

What nine readers of the whole stage would make better. Each is smaller than a fault: the faults became S-15
to S-21 and ledger rows. For `/cleanup`, or `/tweak` if Beth wants one.

- **Parts tab and Sessions tab:** neither "N selected" bar stays in view on a long list; the give bar answers
  by toast and the finish bar in place; "Add parts" greys its button without a word when the count is blank;
  the "Name them" buttons have no group name; a dead strip round a row's file button swallows the tap.
- **Parts card:** a square names its part on hover only, which a touch screen never shows; its percentages
  are 10px; one shared square for it and the part row.
- **Logging and sessions:** typing 230 beside March on an old "no part" session leaves 230 in "Not for a
  part" too, so the total doubles unless that row is cleared (drawn so, canon 4B); the past-its-size question
  says "takes" when the part was past it already; giving sessions to a part can raise the project's progress
  and warns only of the part's size.
- **The notices:** after "Use 12,400" the kept sum stays behind, so a count typed later against that same sum
  raises no notice (the letter of D-142 ②).
- **Elsewhere:** "Delete Project" names supplies and not parts or their pictures; the chart form's "Supply
  total" hint adds in sums that are only "so far", unmarked; "STITCHES IN COLLECTION" may wrap at five
  cards across near 1280px, and a part row's line may be cut at 390px with five-digit counts (both need
  seeing); `animate-pulse` in `part-row.tsx` is outside the reduced-motion rule.
- **At the stage's seal:** `docs/design/screens/parts.md` still carries a dozen "its own calls, for her to
  see on its preview" paragraphs as if pending. Each PR's preview is where she saw them; `/walkthrough S`
  is the moment to mark them seen.

## From `/stage-review G`, 2027-01-02 — ideas, none applied

What ten readers of the whole stage would make better. Each is smaller than a fault: the faults became G-17
to G-24 and ledger rows. For `/cleanup`, or `/tweak` if Beth wants one.

- **A piece with projects from two lots of shared projects.** A project that leaves keeps its piece (G-R6); if
  it then shares with other projects, they can join that piece too, so one piece holds projects of both. The
  "Change" box then says some "don't share supplies now", which is not quite it. Run at the review. Hers to
  rule if it ever looks wrong.
- **The take-out and stop boxes say nothing of stitches typed for a colour the project was unticked for.**
  The line goes with the project's place (D-183 ③), and the stitches and part ticks on it go too; canon §4
  keeps them only while it shares.
- **The Share supplies and Add project boxes** read every project and sign a cover address for each, every
  time they open.
- **A screen reader is not told** when the shared list's totals change after a save, when a stopping box's
  description arrives late, or when the picker's size sentence appears.
- **`stitchedSize` has no guard for a piece count of 0** (it would print "Infinity"). The fabric form
  refuses a count below 1; the database has no check.
- **`refreshSupplies` names three pages** and not the project's own, the dashboard or the fabric pages.
  Nothing is stale today, because Next 16 refreshes every page on any revalidate (its own "TODO: only
  revalidate if the path matches"); read it again at the next Next.js upgrade.
- **`lib` reads from `components`** in two new places (`queries/shared-figures.ts`, `utils/shared-fabric.ts`);
  the pattern is older.

## Deferred hardening

Not wishes, not warts — hardening Beth has explicitly deferred, recorded so it is findable.

- **A safety net for deleted charts' files** _(deferred at W-7, 2026-12-04, D-60)_: deleting a
  chart removes its covers, files and session photos from R2 on purpose (P8), and no Neon restore
  brings an object back, so a chart restored from a snapshot comes back with its rows but without
  its pictures and PDFs. Beth keeps her own copies of the chart PDFs "mostly elsewhere", so it
  waits. The options when it is wanted: a "recently deleted" period before objects are removed, or
  a regular copy of the bucket. R2 shows no versioning, and a bucket lock would make the app's own
  deletes fail (`ObjectLockedByBucketPolicy`), so neither is a setting alone.
- **Nonce-based CSP `script-src`** _(deferred at the 2026-08-17 `/cleanup`)_: the real fix for
  `'unsafe-inline'` needs per-request CSP in middleware **and** forces dynamic rendering
  app-wide (A-1 report §4). The cheap wins (dropping `'unsafe-eval'` in production,
  `frame-ancestors`/`base-uri`/`form-action`/`object-src`) land via build item P11; this
  remainder waits until the trade is worth it.
- **Refusing an edit to a migration that has already run** _(found 2026-11-02, R-3's layer-1 review;
  not yet put to Beth)_: `check:migrations` replays from empty, so a column added to an existing
  migration file passes it, and production never reruns that file. The fresh `/review` that any
  change to `prisma/migrations/` needs is the only thing that catches this today. A check comparing
  `migration.sql` files with `main` would catch it mechanically, but it is a new gate step, so it
  needs her ruling, and it must allow a comment edit (`/review R-2` made one, harmlessly).
- **Proving `check:migrations` can still fail** _(found 2026-11-02, R-3's layer-1 review)_: the
  failure path was demonstrated once, on PRs #158 and #159. Its tests stub Prisma, so if an upgrade
  changed what `migrate diff --exit-code` returns, the check could pass everything with every test
  green. An upgrade session can re-run the demonstration by hand; a control inside the runner
  (`--from-empty --to-schema … --exit-code` must exit 2) would make it permanent for about a second
  per gate.

## Process wishes

Improvements to how sessions run — nothing contradicts, it could just be better.

- **The logs' own copies of rules homed elsewhere** _(noticed 2026-12-04, W-4b)_: `work-log.md`
  restates protocol §4 (where things go, archive by date, the status lifecycle), §6 (the drift
  rule), the domain-facts rule and, twice, the session-end rule, both homed in CLAUDE.md; `drift.md`'s header restates
  §6 again; the maintenance ledger's header restates §9's ledger rules. W-4b left them: they are
  outside the protocol, every session reads the front door whole, and the fence treats these
  files as notes (D-61), so the protocol stays the home. Whether the logs keep full copies or one-line pointers is a
  question for a `/cleanup` look-back; it would save about 2 KB of the 20.
- **Writing a migration without OrbStack** _(noticed 2026-11-02, R-3)_: `prisma migrate dev
--create-only` needs a throwaway Postgres, and every migration session starts OrbStack, runs a
  container and stops it again (`docs/INTEGRATIONS.md`, Writing a migration). R-3's
  `check:migrations` showed `@prisma/dev`'s embedded Postgres replays all of this project's
  migrations in about two seconds with no Docker. A small helper on the same footing could replace
  the routine case. Rehearsing against a copy of real data would still want a real Postgres.

- **A lockfile for the CI workflow's Actions** _(noticed 2026-12-05, W-5b)_: GitHub's "Secure use
  reference" now ranks "lock your workflow dependencies with a lockfile" above SHA pinning, saying
  it "supersedes SHA pinning for repositories that adopt it". W-5b pinned to commit SHAs, as its
  brief asked, because the lockfile is new and its behaviour with Dependabot was not checked. Worth
  a look at the next maintenance run once it has settled: what it locks that a SHA pin does not
  (an action's own dependencies), and whether Dependabot keeps it current.

- **The test-removal check counts more of what it reads** _(noticed 2026-12-05, `/review W-5c`)_: it
  cannot count a row taken from a tagged-template table (``it.each`…` ``), from a `describe.each`
  table or from a `.for` table, and a test moved into a group that is already skipped passes,
  because the skip is counted against the group. The repo has none of these today (no such
  table, no skip anywhere), so nothing can slip yet; `gate-test-removals.md` lists them under "What it
  cannot see". Each is a few lines in `src/lib/utils/test-removals.ts`, which is review-gated, so
  it is a small item with its own `/review`, worth doing the first time one of those forms appears.
- **The workflows read Node's version from `.nvmrc`** _(noticed 2026-12-06, layer 1 on M-5b's PR
  #197)_: `ci.yml` and `click-through.yml` each say `node-version: 26`, so the major is written
  three times by hand (`.nvmrc` and the two workflows), plus `engines`; the 22-against-26 gap M-5b
  closed began that way. `actions/setup-node` takes `node-version-file: .nvmrc`, which would leave
  `.nvmrc` and `engines` as the only two. Not done at M-5b because its brief names `node-version` in
  both workflows. Both files are review-gated, so a small item with its own `/review`; the natural
  moment is the next Node move.
- **A "verify" recipe a build session runs itself** _(noticed 2026-12-27, D-144)_: Boris Cherny's thread of
  2026-12-23, tip 4, says a way for Claude to test its work end to end "might be the one tip that is still as relevant
  today as it was a year ago", and recommends a skill named `verify` in `.claude/skills/`. Here the running app is checked only
  at merge time, by the click-through test (W-6b, W-17). A recipe for starting the app and looking at the screen just
  built would let a build session catch what Beth now catches on the preview. It needs a decision on the sign-in and
  the data it would use.
- **A visual explainer at `/walkthrough`** _(noticed 2026-12-27, D-144; the same thread, tip 11)_: he asks for
  interactive pages that explain what was built. A page showing what a stage changed, in pictures, could open Beth's
  walkthrough. The artifacts connector stays on for this project (D-143).
- **The dated recurrences on a schedule** _(noticed 2026-12-27, D-144; the same thread, tip 5)_: M-6 and M-D1 are
  date-driven rows, and a date-driven row sinks (`notes.md`, "Stage M"). A scheduled run could open the monthly
  dependency check as a PR for a session to review. W-22 answered it: the same limits apply, and whether a scheduled
  run loads the repo's hooks is not documented (`notes.md`, "W-22"), so it waits with the next wish.
- **Cloud sessions and Projects, looked at again monthly** _(2026-12-27, W-22, D-146)_: a Project's threads skip
  this repo's hooks and permission rules, so they run without the guard and the review fence, and Beth ruled to wait.
  M-6's brief carries the monthly reread; what a trial would need is in `notes.md`, "W-22".
