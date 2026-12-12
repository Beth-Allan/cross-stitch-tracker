#!/usr/bin/env python3
"""
Builds prisma/fixtures/kreinik-threads.json from Kreinik's official colour chart.

Run it from a Python with pdfplumber installed, giving the three copies of the chart:

    python3 -I scripts/build-kreinik-fixture.py TODAY.pdf ARCHIVE_2022.pdf ARCHIVE_2021.pdf

Where each copy comes from, and the rules it applies, are in prisma/fixtures/README.md. The script
reads text and word positions only, never pixels: no colour is read off a swatch. It
stops, naming the cause, on anything it cannot account for, rather than writing a fixture it is
unsure of.
"""

import hashlib
import json
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path

import pdfplumber

OUT = Path(__file__).resolve().parent.parent / "prisma" / "fixtures" / "kreinik-threads.json"

# The bytes this fixture was built from. A changed file is a new chart and needs a new reading.
SHA256 = {
    "today": "d3be321a88a2b83d53c22181be0a0cf532ea1cc74dcde340ecaead61a44cd413",
    "2022": "b94f28f866bc3f8fe1c824731529fb7b302553093f05818ee413b0a6a645ee53",
    "2021": "49c5da03f142abca2d56c2dcb5591f1860ffcd67c396cb649f815c4ee419391a",
}

# The chart's size columns that are lines in the app, named exactly as Beth named them.
LINE_FOR_SIZE = {"BF": "Blending Filament", "#4": "Very Fine #4 Braid", "#8": "Fine #8 Braid"}
SIZE_NOT_LISTED = "Size not listed"

# Page 1's one grey colour outside the cords; the substitutions table does not list it.
GREY_NOT_TABLED = "9132"

# Colours that left the matrix with no table entry, and the C-1b session's note for them.
GONE_SINCE_2022 = {"033L", "042L"}
GONE_NOTE = "No longer on Kreinik's chart (gone since 2022); Kreinik names no substitute"

# Kreinik's 2026-05-29 notice on its colour-card page; the matrix prints them as normal.
TEMPORARY = ["051F", "052F", "053F", "054F", "055F"]
TEMPORARY_NOTE = "Temporarily discontinued (Kreinik, May 2026). Kreinik hopes to bring it back."

# A code printed with two names on page 1. 033L is both a Holographic colour ("Royal Blast") and
# a Facets yarn ("Royal"); the braids and filament are the Holographic thread.
NAME_CHOICE = {"033L": "Royal Blast"}

# Names page 1 prints run together, checked against the rendered page.
NAME_FIX = {"BlueHydrangea": "Blue Hydrangea"}

# A name is set centred under its number; a word further off belongs to a neighbouring caption.
NAME_COLUMN = 15

CODE = re.compile(r"^\d{3,4}[A-Z]{0,3}$")
COLUMN_TOLERANCE = 5.0
ROW_TOLERANCE = 3.5


def fail(message):
    sys.exit(f"build-kreinik-fixture: {message}")


def check_bytes(path, key):
    digest = hashlib.sha256(Path(path).read_bytes()).hexdigest()
    if digest != SHA256[key]:
        fail(f"{path} is not the {key} copy this fixture was read from (sha256 {digest})")


def words_of(page, flow=False):
    """Page 1 is read in the order its text was written: sorted by position, its italic names
    break into single letters."""
    return page.extract_words(x_tolerance=1, y_tolerance=1, use_text_flow=flow, extra_attrs=["fontname"])


def centre(word):
    return (word["x0"] + word["x1"]) / 2


# ── Page 2: the size matrices ──


def header_blocks(words):
    """Each run of size headings on one line is a matrix; its kind is told by its first heading."""
    headings = {"BF", "#1", "#4", "#5", "#7", "#8", "#12", "#16", "#24", "#32", "1/8", "1/16"}
    by_line = defaultdict(list)
    for w in words:
        if w["text"] in headings:
            by_line[round(w["top"])].append(w)
    blocks = []
    for top, ws in sorted(by_line.items()):
        ws.sort(key=lambda w: w["x0"])
        run = [ws[0]]
        for w in ws[1:]:
            if centre(w) - centre(run[-1]) > 30:
                blocks.append(run)
                run = [w]
            else:
                run.append(w)
        blocks.append(run)
    matrices = []
    for run in blocks:
        names = [w["text"] for w in run]
        if names[0] == "BF" and len(run) == 9:
            kind = "main"
        elif names[0] == "#1" and len(run) >= 10:
            kind = "japan"
        else:
            continue
        columns = [(w["text"], centre(w)) for w in run]
        matrices.append({"kind": kind, "top": run[0]["top"], "columns": columns})
    return matrices


def trim_column(words, matrix):
    """The Japan matrix's last heading, Trim, is drawn in a script face; find it beside 1/16."""
    last_name, last_x = matrix["columns"][-1]
    step = matrix["columns"][-1][1] - matrix["columns"][-2][1]
    for w in words:
        if abs(w["top"] - matrix["top"]) < 3 and "rim" in w["text"].lower():
            if abs(centre(w) - (last_x + step)) < COLUMN_TOLERANCE + 3:
                return ("Trim", centre(w))
    return ("Trim", last_x + step)


def read_matrix(words, matrix, label):
    columns = matrix["columns"]
    first_x, last_x = columns[0][1], columns[-1][1]
    codes = sorted(
        (
            w
            for w in words
            if CODE.match(w["text"])
            and 15 < first_x - centre(w) < 50
            and w["top"] > matrix["top"]
        ),
        key=lambda w: w["top"],
    )
    if not codes or codes[0]["top"] - matrix["top"] > 30:
        fail(f"{label}: no rows under the {matrix['kind']} matrix at y={matrix['top']:.0f}")
    run = [codes[0]]
    for w in codes[1:]:
        if w["top"] - run[-1]["top"] > 16:
            break
        run.append(w)

    stars = [w for w in words if w["text"] == "*" and first_x - 10 < centre(w) < last_x + 10]
    bottom = run[-1]["top"] + 8
    in_block = [s for s in stars if matrix["top"] < s["top"] < bottom]
    claimed = set()
    rows = []
    for code_word in run:
        row_stars = [s for s in in_block if abs(s["top"] - code_word["top"]) <= ROW_TOLERANCE]
        sizes = []
        for s in row_stars:
            name, x = min(columns, key=lambda c: abs(c[1] - centre(s)))
            if abs(x - centre(s)) > COLUMN_TOLERANCE:
                fail(f"{label}: a star in row {code_word['text']} sits under no column")
            if id(s) in claimed:
                fail(f"{label}: a star near row {code_word['text']} also sits beside the row above")
            sizes.append(name)
            claimed.add(id(s))
        if len(set(sizes)) != len(row_stars):
            fail(f"{label}: row {code_word['text']} has {len(row_stars)} stars in {len(set(sizes))} columns")
        text = [
            w["text"]
            for w in words
            if w["text"] != "*"
            and abs(w["top"] - code_word["top"]) <= ROW_TOLERANCE
            and first_x - 10 < centre(w) < last_x + 10
        ]
        rows.append({"code": code_word["text"], "sizes": sizes, "text": " ".join(text)})
    orphans = [s for s in in_block if id(s) not in claimed]
    if orphans:
        fail(f"{label}: {len(orphans)} stars in the {matrix['kind']} matrix belong to no row")
    return rows


def read_sizes(pdf, label):
    """Every colour in the main and Japan matrices, with the sizes its row stars."""
    page = pdf.pages[1]
    words = words_of(page)
    matrices = header_blocks(words)
    kinds = [m["kind"] for m in matrices]
    if kinds.count("main") != 3 or kinds.count("japan") != 1:
        fail(f"{label}: expected three main matrices and one Japan matrix, found {kinds}")
    rows = []
    for m in sorted(matrices, key=lambda m: (m["kind"] != "main", m["columns"][0][1])):
        if m["kind"] == "japan":
            m["columns"].append(trim_column(words, m))
        rows.extend(read_matrix(words, m, label))
    seen = set()
    for r in rows:
        if r["code"] in seen:
            fail(f"{label}: {r['code']} has two matrix rows")
        seen.add(r["code"])
    return rows


# ── Page 1: the names ──


def join_lines(lines):
    """Rejoin a name the chart wraps: 'Mid-' + 'night' is one word, 'Pale' + 'Blue' two, and
    'Lemon-' + 'Lime' keeps its hyphen, since a capital after it starts a word of its own."""
    name = ""
    for line in lines:
        if name.endswith("-") and line[:1].isupper():
            name += line
        elif name.endswith("-"):
            name = name[:-1].rstrip() + line
        elif line.startswith("-"):
            name += line[1:].lstrip()
        elif name:
            name += " " + line
        else:
            name = line
    return re.sub(r"\s+", " ", name).strip()


def read_names(pdf, label):
    # Section headings ("VINTAGE COLORS") are set in Rockford and the outlet notice in bold; no
    # colour's number or name is.
    words = [
        w
        for w in words_of(pdf.pages[0], flow=True)
        if "Rockford" not in w["fontname"] and "Bold" not in w["fontname"]
    ]
    codes = [w for w in words if CODE.match(w["text"])]
    names = defaultdict(set)
    for c in codes:
        below = [w for w in codes if w is not c and abs(centre(w) - centre(c)) < 28 and w["top"] > c["top"]]
        stop = min((w["top"] for w in below), default=c["top"] + 60)
        stop = min(stop, c["top"] + 50)
        parts = [
            w
            for w in words
            if w is not c
            and not CODE.match(w["text"])
            and c["top"] + 2 < w["top"] < stop - 1
            and abs(centre(w) - centre(c)) < NAME_COLUMN
        ]
        by_line = defaultdict(list)
        for w in parts:
            by_line[round(w["top"])].append(w)
        lines = []
        last_top = c["top"]
        for top in sorted(by_line):
            if top - last_top > 14:
                break
            lines.append(" ".join(w["text"] for w in sorted(by_line[top], key=lambda w: w["x0"])))
            last_top = top
        name = join_lines(lines)
        name = NAME_FIX.get(name, name)
        if name:
            names[c["text"]].add(name)
    return names


def name_of(code, names_today, names_2022, fallback=None):
    """Page 1's name, from today's copy or else the 2022 one; the fallback when neither prints it."""
    for names in (names_today, names_2022):
        found = names.get(code)
        if not found:
            continue
        if len(found) == 1:
            return next(iter(found))
        if code in NAME_CHOICE and NAME_CHOICE[code] in found:
            return NAME_CHOICE[code]
        fail(f"page 1 gives {code} more than one name: {sorted(found)}")
    if fallback:
        return fallback
    fail(f"page 1 names no colour {code}")


# ── Page 2: the substitutions table ──


def read_column(words, x_from, x_to, top_from):
    ws = [w for w in words if x_from <= w["x0"] < x_to and w["top"] > top_from]
    by_line = defaultdict(list)
    for w in ws:
        by_line[round(w["top"])].append(w)
    tops = sorted(by_line)
    lines = [(t, " ".join(w["text"] for w in sorted(by_line[t], key=lambda w: w["x0"]))) for t in tops]
    start = next((i for i, (_, text) in enumerate(lines) if text.startswith("•")), None)
    if start is None:
        fail(f"no bullet in the substitutions table's column at x={x_from:.0f}")
    lines = lines[start:]
    spacing = statistics.median(b[0] - a[0] for a, b in zip(lines, lines[1:]))
    kept = [lines[0]]
    for line in lines[1:]:
        if line[0] - kept[-1][0] > spacing * 1.25:
            break
        kept.append(line)
    entries = []
    for _, text in kept:
        if text.startswith("•"):
            entries.append([text.lstrip("•").strip()])
        else:
            entries[-1].append(text)
    return [join_lines(e) for e in entries]


def note_for(substitute):
    if substitute == "NM":
        return "Kreinik: no close match"
    if substitute.startswith("NM ("):
        return "Kreinik: no close match " + substitute[3:]
    return "Kreinik suggests " + substitute


def read_substitutions(pdf):
    words = words_of(pdf.pages[1])
    # "NM means no close match", the legend line under the table's heading, starts the left column.
    heading = next(
        (w for w in words if w["text"] == "NM" and 880 < w["x0"] < 1000 and w["top"] < 100), None
    )
    if heading is None:
        fail("could not find the substitutions table's legend, \"NM means no close match\"")
    left_x = heading["x0"]
    right = [w for w in words if w["text"] == "•" and w["x0"] > left_x + 100 and w["top"] < 400]
    right_x = min(w["x0"] for w in right)
    entries = read_column(words, left_x - 2, right_x - 2, heading["top"] + 2)
    entries += read_column(words, right_x - 2, 1224, heading["top"] - 40)
    if len(entries) != 52:
        fail(f"the substitutions table reads as {len(entries)} entries, not 52: {entries}")
    kept = {}
    for entry in entries:
        match = re.match(r"^(\d{3,4}[A-Z]{0,3}) (.+?) = (.+)$", entry)
        if not match:
            continue
        code, name, substitute = match.groups()
        if code.endswith("C") or "Micro Ice Chenille" in name:
            continue
        kept[code] = {"name": name, "note": note_for(substitute)}
    if len(kept) != 35:
        fail(f"the substitutions table keeps {len(kept)} colours, not 35: {sorted(kept)}")
    return kept


# ── The fixture ──


def sized(rows):
    """{code: [sizes that are lines]} for the rows that star any of them."""
    return {
        r["code"]: [s for s in LINE_FOR_SIZE if s in r["sizes"]]
        for r in rows
        if any(s in r["sizes"] for s in LINE_FOR_SIZE)
    }


# A fixture code is a number with at most a two-letter finish (HL, J, L, F, V); page 1 also prints
# wired codes such as 021HLW, which no line here holds.
FIXTURE_CODE = re.compile(r"^\d{3,4}[A-Z]{0,2}$")


def thread(code, name, note=None, discontinued=False):
    if not FIXTURE_CODE.match(code):
        fail(f"{code} is not a colour number this fixture expects")
    row = {"colorCode": code, "colorName": name, "hexColor": None, "colorFamily": None}
    if discontinued:
        row["discontinued"] = True
    if note:
        row["substituteNote"] = note
    return row


def main(today_path, path_2022, path_2021):
    check_bytes(today_path, "today")
    check_bytes(path_2022, "2022")
    check_bytes(path_2021, "2021")
    today, archive_2022, archive_2021 = (pdfplumber.open(p) for p in (today_path, path_2022, path_2021))

    rows_today = read_sizes(today, "today")
    rows_2022 = read_sizes(archive_2022, "2022")
    rows_2021 = read_sizes(archive_2021, "2021")
    names_today = read_names(today, "today")
    names_2022 = read_names(archive_2022, "2022")
    table = read_substitutions(today)

    sized_today = sized(rows_today)
    # The tabled colours are mostly off page 1, so the table's own name is the fallback.
    discontinued = {
        code: {**entry, "name": name_of(code, names_today, names_2022, fallback=entry["name"])}
        for code, entry in table.items()
    }
    discontinued[GREY_NOT_TABLED] = {"name": name_of(GREY_NOT_TABLED, names_today, names_2022), "note": None}
    if len(discontinued) != 36:
        fail(f"expected 36 discontinued colours, found {len(discontinued)}")
    for code in discontinued:
        if code in sized_today:
            fail(f"{code} is in the substitutions table and also starred on today's chart")

    gone = sorted(set(sized(rows_2022)) - set(sized_today) - set(discontinued))
    print(f"On the 2022 copy, sized BF/#4/#8, and neither starred nor tabled today: {gone}")
    if set(gone) != GONE_SINCE_2022:
        fail(f"expected exactly {sorted(GONE_SINCE_2022)} to have left the chart untabled")
    for code in sorted(GONE_SINCE_2022):
        discontinued[code] = {"name": name_of(code, names_today, names_2022), "note": GONE_NOTE}

    lines = {line: [] for line in [*LINE_FOR_SIZE.values(), SIZE_NOT_LISTED]}
    temporary = set(TEMPORARY)
    for r in rows_today:
        code = r["code"]
        if code not in sized_today:
            continue
        name = name_of(code, names_today, names_2022)
        note = TEMPORARY_NOTE if code in temporary else None
        for size in sized_today[code]:
            lines[LINE_FOR_SIZE[size]].append(thread(code, name, note, discontinued=code in temporary))
    missing = temporary - set(sized_today)
    if missing:
        fail(f"temporarily discontinued colours not starred today: {sorted(missing)}")

    archived = [("2022", sized(rows_2022)), ("2021", sized(rows_2021))]
    for code, entry in discontinued.items():
        source = next(((label, s[code]) for label, s in archived if code in s), None)
        if source:
            print(f"{code} {entry['name']}: {', '.join(source[1])} (the {source[0]} copy)")
            for size in source[1]:
                lines[LINE_FOR_SIZE[size]].append(thread(code, entry["name"], entry["note"], True))
        elif code in GONE_SINCE_2022:
            fail(f"{code} has no stars on either archived copy")
        else:
            lines[SIZE_NOT_LISTED].append(thread(code, entry["name"], entry["note"], True))

    for r in rows_2022 + rows_2021:
        if r["text"]:
            print(f"archived row {r['code']} prints: {r['text']!r}")

    unsized = len(lines[SIZE_NOT_LISTED])
    if unsized != 32:
        fail(f"{unsized} colours fall under {SIZE_NOT_LISTED}, not 32")

    fixture = {
        "brand": "Kreinik",
        "supplyType": "THREAD",
        "lines": [{"line": line, "threads": threads} for line, threads in lines.items()],
    }
    OUT.write_text(json.dumps(fixture, indent=2, ensure_ascii=False) + "\n")
    for line, threads in lines.items():
        print(f"{line}: {len(threads)}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        fail("usage: build-kreinik-fixture.py TODAY.pdf ARCHIVE_2022.pdf ARCHIVE_2021.pdf")
    main(*sys.argv[1:])
