# Kitting and storage

What it means for a project to be ready to stitch, and where the physical things live.

Seeded 2026-08-16 (overhaul step 5) from `CROSS_STITCH_TRACKER_PLAN.md` §3.

---

### KIT-001 — "Kitted" is a calculated state with nine conditions — _corrected, see KIT-006_

_Corrected by Beth 2026-10-25: "calculated, never stored" was never true of the app, and it is not
what she wants. Kitted is a status she sets, with the kitting percentage as a guide (**KIT-006**).
The nine conditions below are unchanged and still unconfirmed (Q-004)._

A project is **kitted** when **all** of the following are true:

1. it has a digital working copy (VOC-009);
2. it is in a project bag (KIT-002);
3. stash has been checked for supplies already owned (VOC-007);
4. all needed thread is acquired;
5. fabric is assigned **and in the bag**;
6. all beads, if the design needs them, are in the bag;
7. all specialty items, if the design needs them, are in the bag;
8. any onion skinning is complete (VOC-008);
9. the chart is loaded into a stitching app, or ready to load.

**It is calculated, never stored** — the app derives it from the underlying facts rather than
letting anyone tick a "kitted" box. That is also the repo's schema convention (calculated fields
at query time).

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### KIT-004 — Kitting % for a project with no supplies recorded is 0%

A project with **no supplies recorded against it** shows **0% kitted**, not 100%: "no kit list
recorded" means _not ready — kit list unknown_, never _nothing left to gather_. Related, ruled in
the same breath: having the right **fabric alone does not make a project kittable** — supplies
decide it (fabric is one of KIT-001's conditions, not a substitute for the list). Chosen over the
alternatives (100%, or a "no kit list" label instead of a percentage) at the 2026-08-17
`/cleanup`, resolving the drift row of the same date. **A formal kit is the exception, since
2026-12-25** (KIT-008): it reads 100% with nothing listed.

[stated by Beth 2026-08-17]

### KIT-005 — The kitting percentage counts each supply line once

Every **thread colour, bead, specialty item, and the fabric** is one item of equal weight, and a
part-bought line counts part. Chosen over counting quantities — each skein or pack as one and the
fabric as one — which is what the app did until F-18 (2026-12-23): a project needing 30 skeins weighs its fabric at
one thirty-first, the same as a single skein. (The reasoning offered with the recommendation is in
drift D-36, not here: it was the session's, not hers.)

KIT-004 still governs the empty case: no supplies recorded is 0%, and fabric alone never makes a
project kittable (a formal kit excepted, KIT-008).

[stated by Beth 2026-10-25]

### KIT-007 — A line whose need is unknown counts for nothing until the need is known

A supply line whose need the app cannot work out (THR-011) is still **one of the items** the kitting
percentage counts (KIT-005), and it adds **nothing** to what is in hand, even when some has been
bought. A project with its fabric, three threads fully bought and one unknown thread reads **80%**:
four of five. So a project cannot read 100% while one is there.

[stated by Beth 2026-12-23]

### KIT-009 — A colour whose need is only "so far" counts for nothing until the need is known

A thread whose skeins come from stitches typed part by part has a need that is only **so far** until
each part it is ticked on is counted and every part she expects is in. Until then it adds
**nothing** to the kitting percentage, as KIT-007 has it for an unknown need, and skeins already
bought for it do not show there yet. A formal kit's floss is in hand all the same (KIT-008). Chosen
over counting the skeins in hand (drift D-170).

[stated by Beth 2026-12-29]

### KIT-008 — A formal kit comes with its fabric and its floss

A chart marked **formal kit** always has its **fabric and its thread checked off**, even when no
fabric is linked and no thread is listed: "Kits are kitted up with fabric and floss already." Any
thread colours listed for it are never something to buy, bought or not, so they stay off the
shopping list; the known cost is that the list will not say when a kit colour has run out.

Its kitting percentage (KIT-005) counts the fabric and every listed thread as in hand, even one whose
need is unknown (KIT-007), and with **nothing listed it reads 100%**, the exception to KIT-004.
**Beads and specialty items** she lists for a kit still count as missing until they are bought.

[stated by Beth 2026-12-25]

### KIT-006 — "Kitted" is a status Beth sets; the kitting percentage is a guide

Moving a project to **Kitted** is her call, made by hand. The kitting percentage (KIT-005) informs it
and never sets it. Chosen over the app moving the status itself when every condition is met, and
over the app suggesting it for her to confirm. **Corrects KIT-001**, whose "calculated, never stored"
the app never followed: Kitted has always been one of the statuses picked from a list (drift D-35).

[stated by Beth 2026-10-25]

### KIT-002 — Project bag

A physical bag or pouch holding all the supplies for a single project.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]

### KIT-003 — Project bin

A physical storage container — an accordion folder — holding multiple project bags. The plan
records **~4–5 bins in a bookcase**, and describes a bin as essentially a location label rather
than a container with rules of its own.

[from the project plan 2026-08-16 — CROSS_STITCH_TRACKER_PLAN.md §3, not re-confirmed]
