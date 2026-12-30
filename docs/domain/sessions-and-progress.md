# Stitching sessions and progress

How Beth's stitching time is counted: which date a session belongs to, where a week starts, and
what a project's progress is measured against. The stats themselves are the app's; this file holds
the rules they rest on. The words (WIP, BAP) are in `vocabulary.md`.

Opened 2026-10-25 from Beth's answers to three questions the 2026-10-24 `/cleanup` routed to
`/stitch-fact` (maintenance-ledger rows of 2026-08-17 and 2026-08-19).
SES-004–SES-006 are her answers of 2026-12-10, to the questions the 2026-12-06 `/cleanup` routed here
(D-83) and the two F-17's brief asked beside them.
SES-007–SES-010 are her answers of 2026-12-23 at item F-17b, to the edges those left (Q-010, D-116).
SES-011 and SES-012 are her answers of 2026-12-26, planning parts (VOC-011, D-139).
SES-013 is her answer of 2026-12-30, to what the review of those parts found (D-173).

---

### SES-001 — A stitching week starts on Monday

Monday to Sunday. Every "this week" figure and every weekly display uses the same week. Chosen over
Sunday to Saturday.

Today the stats page's "this week" counts from Sunday while the calendar and the day-of-week chart
are Monday-first, so on a Sunday they disagree. (The question put to her said "the dashboard"; the
figure is on the stats page. Her answer does not depend on where it is shown.) Fixed by item F-17.

[stated by Beth 2026-10-25]

### SES-002 — A session belongs to the date where Beth is when she stitches

When she travels, a session counts under the local date where she stitched it, not under the app's
home calendar (Edmonton). Chosen over "always Edmonton's date", on the reasoning that a session
belongs to the day she actually stitched it.

Today the logging box offers her device's date, but the server refuses anything later than
Edmonton's today, so somewhere ahead of Edmonton it can refuse a date the box itself offered.
Fixed by item F-17.

[stated by Beth 2026-10-25]

### SES-003 — With no stitch count entered, a chart's total is width × height

When a chart has its width and height but no stitch count, **width × height is its total
stitches** wherever progress is measured. She chose it knowing it counts every square in the
design's rectangle, unstitched ones included, so for a design with open fabric the total is too
big and the percentage reads low. A low percentage was preferred to a flat 0%, and to showing no
percentage until a count is entered. A project with parts can take their sum first: D-139 ⑨.

Today the gallery card, the project hero and the catalogue rows already use it, while the
dashboards, the session picker and the completion estimates use the raw count and read 0%. Fixed by
item F-17.

[stated by Beth 2026-10-25]

### SES-004 — A daily average counts every calendar day, today included

A daily stitch average divides the stitches by **every calendar day in the stretch, today
counted** — days she did not stitch included. For a project the stretch runs from its first session
to today, so the average says how much the project really moves per day, and a finish date built on
it reflects how often she picks it up. The question named both the finish date and the pace
figures, so the stats page's averages count days the same way. Chosen over stitches per day
actually stitched, and over calendar days not counting today. Where a **finished** project's
stretch ends is **SES-007**, and which stitches count is **SES-008**.

The question put to her: 100 stitches on Monday, Wednesday and today, Friday, 300 in all. Her
answer: _"Per calendar day: 60"_ — 300 ÷ the 5 days Monday to Friday. The days are counted on
SES-002's dates.

Until item F-17b three places disagreed (D-83): the finish-date estimate divided by the days since the
first session, not counting today (75 in her example), the project dashboard by the days actually
stitched (100), and the stats page's pace by calendar days, today included (her answer). F-17b put
the one definition in one function, `dailyAverage`.

[stated by Beth 2026-12-10]

### SES-005 — This month against last month compares the same days

The month-on-month comparison sets this month so far against **the same days of last month**: on
10 December, 1–10 December against 1–10 November. So the figure means "am I ahead of where I was
at this point last month?", and it is fair from the first day of the month. Her answer: _"Same days
(Recommended)"_, chosen over comparing daily averages, and over the whole of last month.

Until item F-17b the stats page compared this month so far with all of last month, so it read behind
early in every month (D-89). When last month is shorter: **SES-009**.

[stated by Beth 2026-12-10]

### SES-006 — With nothing last month, there is no percentage

When last month had no stitching, the comparison shows **no percentage**: this month's total
stands alone, since there is nothing to compare against. Her answer: _"No percentage
(Recommended)"_, chosen over a word such as "New", and over the "+100%" the stats page showed until
item F-17b (D-89). The stitch-rate arrow beside it follows the same rule: **SES-010**.

[stated by Beth 2026-12-10]

### SES-007 — A finished project's daily average ends at its finish date

SES-004's stretch runs from the first session to the **finish date**, so the average is settled once
the project is done. With no finish date recorded, or a session logged after it, the stretch ends at
the last session's day instead. Her answer: _"Its finish date (Recommended)"_, chosen over running on
to today, which would lower the average every day after the finish.

[stated by Beth 2026-12-23]

### SES-008 — A project's daily average counts logged sessions only

Stitches already done when a project was added to the app (its starting count) are left out of its
daily average, finished or in progress, because nothing says which days they took. The example put to
her: 9,000 already done, then 1,000 logged over 10 days, is 100 a day, not 1,000. Her answer: _"Logged
sessions only (Recommended)"_.

[stated by Beth 2026-12-23]

### SES-009 — Past the end of a shorter last month, the comparison takes all of it

When this month has run past last month's last day, SES-005's comparison sets this month so far
against **the whole of last month**: on 29, 30 and 31 March, against all of a 28-day February. Her
answer: _"All of last month (Recommended)"_, chosen over stopping both at the 28th, which would leave
out what she stitched on the last days of March.

[stated by Beth 2026-12-23]

### SES-010 — With no earlier stitch rate, there is no arrow

The stitch-rate card's arrow compares the last 30 days with the 30 before. With nothing to compare
against in those earlier 30 days, it shows **no arrow** and the rate stands alone, as SES-006 has it
for the month. Her answer: _"No arrow (Recommended)"_.

[stated by Beth 2026-12-23]

### SES-011 — A finished part counts in full

When a part (VOC-011) is marked finished, all of its stitches count towards the project's progress, even
if the sessions logged to it add up to less. The example put to her: a part of 1,000 with 850 logged, then
finished, reads 100%. Her answer: _"Yes, finished means finished."_, chosen over counting only what was
logged.

The difference **counts in her lifetime stitches**: _"the top-ups would need to be included in the lifetime
stitches, since I stitched them, just forgot to log a session?"_ It stays out of daily averages, because
nothing says which day it was stitched, the reasoning of SES-008. A part with no stitch count of its own is
SES-013's.

[stated by Beth 2026-12-26]

### SES-012 — A part's size is its count, or its width × height

A part is sized as a chart is (SES-003): its stitch count, or width × height when that is all the pattern
gives, and the count wins when both are there. The count can be added or corrected at any time: _"there
needs to be an option to add a more precise count when/if I have one (even if that's when I'm done)"_.

[stated by Beth 2026-12-26]

### SES-013 — A finished part with only a width × height counts what was logged to it

Marked finished, it still reads 100% and shows as finished, but it adds nothing to the project beyond the
stitches logged to it, until it is given a real stitch count. Then SES-011 applies as usual. A SAL's frame can
be the size of the whole design (VOC-013), so its width × height says nothing of how many stitches it took. The
cost put to her: a small part sized by width × height alone counts a little low until its count is typed. Her
answer: _"Top up nothing (Recommended)"_, chosen over leaving it as it was, or topping up but never past the
project's total (D-173).

[stated by Beth 2026-12-30]
