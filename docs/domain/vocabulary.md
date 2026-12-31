# Vocabulary — the words themselves

The cross-stitch terms this app's data model, UI and conversation use. Getting one of these
wrong shows up everywhere at once, which is why they are facts rather than style.

Seeded 2026-08-16 (overhaul step 5) from `CROSS_STITCH_TRACKER_PLAN.md` §3, the glossary Beth
wrote her requirements into. Nothing here has been said back to her since; `/stitch-fact` is how
each one upgrades to her word.

---

### VOC-001 — Chart vs. project

A **chart** (or **pattern**) is the _design_ — the instructions. A **project** is the _instance
of working on it_. A chart can be digital (PDF), paper, or part of a kit. The two words are used
somewhat interchangeably in the early stages of acquiring something, but the distinction is real
and the data model keeps it.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-002 — WIP

**W**ork **I**n **P**rogress — a project currently being stitched.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-003 — FFO

**F**ully **F**inished **O**bject — a project that has been stitched **and** finished: framed,
made into a pillow, or otherwise turned into the final thing. **Distinct from "finished
stitching"** — a piece can be off the frame and not yet an FFO, and the app tracks the two
states separately.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-004 — SAL

**S**titch-**A**long — a single design released in parts over time, typically monthly. One
project, multiple chart parts arriving progressively. The plan's wording: stitch count and supply
needs **may** evolve as new parts are released — so a SAL's totals are not necessarily fixed at
the point of kitting. Whether they always move, and what that should mean for a SAL already
kitted, is Beth's to say and is not recorded here. Her own SALs: **VOC-011**.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-005 — Series

A collection of **independent but related** patterns — "Mini Bottles", "Celtic Santas". Each
chart is its own project; they belong to a named group. The plan likens it to a book-series
tracker.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-006 — BAP

**B**ig **A**ss **P**roject — the community's term for a very large design. The plan's figure is
**50,000+ stitches**.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-007 — Stash

The stitcher's collection of supplies — thread, fabric, beads, charts. "Checking stash" before
buying is a step in kitting (see `kitting-and-storage.md`).

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-008 — Onion skinning

Re-charting a paper chart, or a PDF that lacks the needed detail, in charting software so it can
be loaded properly into an iPad stitching app. Needed particularly where a design has heavy
backstitch. It is a real unit of work that happens _before_ a chart is stitchable, which is why
it is one of the nine kitting conditions (KIT-001).

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-009 — Digital working copy

A personal-use digital copy of a chart (PDF or image), stored in the app for reference.
**Permitted as long as it is never shared.**

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-010 — The tools in Beth's workflow

- **Markup R-XP** and **Saga** — iPad apps for viewing charts and tracking stitch progress while
  stitching.
- **MacStitch** — Mac software used for charting and for onion skinning (VOC-008).

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### VOC-011 — Part

One of the several designs or sections a single project is made of: a month of a SAL, a window of a
12-month set, one design of a trio stitched on one piece of fabric. Not only a SAL's. Her word for it
on screen: _"parts, so it doesn't get muddled with fabric"_, chosen over "pieces", which is what the
app calls fabric.

**Beth's own SALs** are of two kinds (2026-12-26): a formal one is mostly a single larger picture that
comes in pieces, like Stitchrovia's Quotes to Live By, and she also has "lots of 12 months of windows
or other smaller things" whose pieces she tracks one by one.

[stated by Beth 2026-12-26]

### VOC-012 — What patterns with parts say about stitch counts

It varies, three ways: _"Some will share no stitch count on the chart, some will show stitches per part,
and others will show total stitches for all the parts, but not the breakdown per section/part."_ So no
count can be required, for a part or for the whole.

[stated by Beth 2026-12-26]

### VOC-013 — A SAL's first part can be its frame, the size of the whole design

One of Beth's SALs begins with its frame: _"the first part had the full size of the design because it was
the SAL frame. So adding it plus the 8 other parts would be very much the wrong number?"_ What the app
does about it is her ruling D-163: _"only real stitch counts add up"_.

[stated by Beth 2026-12-28]

### VOC-014 — Every chart has a width × height

_"Any SAL will have a w x h because people need to know what size fabric to buy."_ Then of every chart:
_"every chart will have a width x height because that's the only way of knowing what size fabric to put it
on"_. Where the designs of a set are each stitched on their own fabric, like 12 windows changed monthly,
each one's own size matters the same way. She enters such a set as a series (VOC-005), a chart each (D-164).

[stated by Beth 2026-12-28]

### VOC-015 — Shared projects

Beth's word for separate projects that share one lot of supplies, typed by her over "Set", "Shared set" and
"Group" (D-148 ⑧). Each stays its own project with its own chart, status and sessions: of a set on one piece
of fabric she said _"I need both"_ (D-136 ③), parts of one project (VOC-011) or projects that share. She
picks which projects share (_"Any projects I pick"_, D-148 ①), they always share their floss, and for fabric
it can be one piece for all or a piece each (_"Yes, allow both"_, D-148 ⑤). A series (VOC-005) is not shared
projects: _"'Freebies' is one of my series and they have different designers and different colours, etc. It
would be silly to assume they all share colours."_ (D-181 ③).

[stated by Beth 2026-12-31]

### VOC-016 — How a pattern for shared projects gives its colours

Asked whether a pattern whose designs are stitched as separate projects gives one list of colours for all
the designs or a list for each design: _"It varies"_ (D-179 ②). Some give one list for all, some a list for
each. So the app can assume neither.

[stated by Beth 2026-12-31]
