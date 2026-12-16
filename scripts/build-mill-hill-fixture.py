#!/usr/bin/env python3
"""
Builds prisma/fixtures/mill-hill-beads.json from Wichelt's Mill Hill "Glass Bead Inventory".

Run it from a Python with pdfplumber installed, giving the two copies of the sheet:

    python3 -I scripts/build-mill-hill-fixture.py SHEET_2026.pdf SHEET_2010.pdf

Where each copy comes from, and the rules it applies, are in prisma/fixtures/README.md. The script
reads text and word positions only, never pixels. It stops, naming the cause, on anything it
cannot account for, rather than writing a fixture it is unsure of.
"""

import hashlib
import json
import re
import sys
from pathlib import Path

import pdfplumber

OUT = Path(__file__).resolve().parent.parent / "prisma" / "fixtures" / "mill-hill-beads.json"

# The bytes this fixture was built from. A changed file is a new sheet and needs a new reading.
SHA256 = {
    "2026": "3d57e7fe3239444412e857fb7f48029c0e057d2532ed716dc0ccd2d590f6fddd",
    "2010": "f3c106d89e15d588c458993121d55f985b11837872604a9514fa3a998160ab6e",
}

# Each heading as the sheet prints it, and the line it is in the app: BEAD-001's twelve and
# BEAD-003's thirteenth, in the order the fixture lists them.
LINE_FOR_HEADING = {
    "GLASS SEED BEADS": "Glass Seed",
    "ANTIQUE SEED BEADS": "Antique Seed",
    "CRAYON SEED BEADS": "Crayon Seed",
    "FROSTED SEED BEADS": "Frosted Seed",
    "PETITE SEED BEADS": "Petite Seed",
    "SIZE 3º PEBBLE BEADS": "Pebble",
    "SIZE 6º BEADS": "Size 6",
    "SIZE 8º BEADS": "Size 8",
    "SMALL BUGLE BEADS": "Small Bugle",
    "MEDIUM BUGLE BEADS": "Medium Bugle",
    "LARGE BUGLE BEADS": "Large Bugle",
    "MAGNIFICA BEADS": "Magnifica",
    "GLOW IN THE DARK BEADS": "Glow in the Dark",
}
LINE_ORDER = list(LINE_FOR_HEADING.values())

# The number ranges the sheet gives each line (the build plan's sources table), checked against
# the heading each bead was read under, so a misread column cannot file a bead in the wrong line.
# The first match wins: crayon and glow numbers sit inside the glass seed range.
RANGES = [
    (r"020(5[89]|6\d)", "Crayon Seed"),
    (r"027\d\d", "Glow in the Dark"),
    (r"0[02]\d{3}", "Glass Seed"),
    (r"03\d{3}", "Antique Seed"),
    (r"6\d{4}", "Frosted Seed"),
    (r"4[025]\d{3}", "Petite Seed"),
    (r"05\d{3}", "Pebble"),
    (r"16\d{3}", "Size 6"),
    (r"18\d{3}", "Size 8"),
    (r"7\d{4}", "Small Bugle"),
    (r"8\d{4}", "Medium Bugle"),
    (r"9\d{4}", "Large Bugle"),
    (r"10\d{3}", "Magnifica"),
]

# A code with its pack mark: » and ≈ (the 425- or 450-bead pack), + (250), × (also in an economy
# pack). The name's marks are • (bleach), * (friction) and ~ (sun), all care marks.
CODE = re.compile(r"^(\d{5})[»≈+×]*$")
NAME_MARKS = re.compile(r"\s*[•*~]+$")
NAME = re.compile(r"^[A-Za-z][A-Za-z .'-]*$")

# A name's first word sits a column gap after its code; a word further from the last one than this
# belongs to the sheet's legend, printed beside the last column.
FIRST_WORD_GAP = 40
NEXT_WORD_GAP = 12
PACK_LABELS = {"2g", "7g"}


def fail(message):
    sys.exit(f"build-mill-hill-fixture: {message}")


def check_bytes(path, key):
    digest = hashlib.sha256(Path(path).read_bytes()).hexdigest()
    if digest != SHA256[key]:
        fail(f"{path} is not the {key} sheet this fixture was read from (sha256 {digest})")


def same_row(a, b):
    return abs(a["top"] - b["top"]) < 2


def heading_ending_at(word, words):
    """The capitalised words set just left of a heading's closing BEADS, joined as printed."""
    run, edge = [word], word["x0"]
    for left in sorted((w for w in words if same_row(w, word) and w["x1"] <= word["x0"] + 1), key=lambda w: -w["x0"]):
        if edge - left["x1"] >= 15 or not re.fullmatch(r"[A-Z0-9º]+", left["text"]):
            break
        run.insert(0, left)
        edge = left["x0"]
    return run


def read_sheet(path):
    """Every bead on the sheet, in reading order: column by column, top to bottom, page by page.
    A bead is in the line of the last heading read before it."""
    items = []
    with pdfplumber.open(path) as pdf:
        for page_number, page in enumerate(pdf.pages, 1):
            words = page.extract_words(x_tolerance=1.5, y_tolerance=2)
            codes = [w for w in words if CODE.match(w["text"])]
            columns = []
            for x in sorted({round(w["x0"] / 10) * 10 for w in codes}):
                if not columns or x - columns[-1] > 40:
                    columns.append(x)
            if len(columns) != 4:
                fail(f"page {page_number} of {path} has {len(columns)} code columns, not 4")

            def column_of(x):
                column = max((i for i, start in enumerate(columns) if start <= x + 25), default=None)
                if column is None:
                    fail(f"a word at x={x:.0f} on page {page_number} of {path} sits left of every code column")
                return column

            for word in words:
                if word["text"] == "BEADS":
                    run = heading_ending_at(word, words)
                    heading = " ".join(w["text"] for w in run)
                    if heading not in LINE_FOR_HEADING:
                        fail(f"a heading the fixture has no line for: {heading!r} (a stop-and-ask, BEAD-001)")
                    items.append((page_number, column_of(run[0]["x0"]), word["top"], "heading", heading))
            for code_word in codes:
                column = column_of(code_word["x0"])
                name, edge = [], code_word["x1"]
                for word in sorted((w for w in words if same_row(w, code_word) and w["x0"] > code_word["x0"]), key=lambda w: w["x0"]):
                    if CODE.match(word["text"]):
                        break
                    if word["x0"] - edge > (NEXT_WORD_GAP if name else FIRST_WORD_GAP):
                        # The sheet's legend is set beside the last two columns of its last page,
                        # and "2g" and "7g" label Magnifica's pack columns; a far word anywhere else
                        # in the bead's own column means the name would be cut short.
                        beside_legend = page_number == len(pdf.pages) and column >= 2
                        if column_of(word["x0"]) == column and not beside_legend and word["text"] not in PACK_LABELS:
                            fail(f"{code_word['text']}'s name stops before {word['text']!r} on page {page_number} of {path}")
                        break
                    name.append(word["text"])
                    edge = word["x1"]
                code = CODE.match(code_word["text"]).group(1)
                items.append((page_number, column, code_word["top"], "bead", (code, " ".join(name))))

    beads, line = [], None
    for _, _, _, kind, value in sorted(items, key=lambda item: item[:3]):
        if kind == "heading":
            line = LINE_FOR_HEADING[value]
            continue
        code, printed = value
        name = NAME_MARKS.sub("", printed).strip()
        if line is None:
            fail(f"{code} comes before any heading in {path}")
        expected = next((l for pattern, l in RANGES if re.fullmatch(pattern, code)), None)
        if expected != line:
            fail(f"{code} {name} is read under {line} but its number belongs to {expected} ({path})")
        beads.append({"productCode": code, "colorName": name, "line": line})

    codes = [b["productCode"] for b in beads]
    repeated = sorted({c for c in codes if codes.count(c) > 1})
    if repeated:
        fail(f"codes printed twice in {path}: {repeated}")
    return beads


def main():
    if len(sys.argv) != 3:
        fail("usage: build-mill-hill-fixture.py SHEET_2026.pdf SHEET_2010.pdf")
    sheet_2026, sheet_2010 = sys.argv[1:]
    check_bytes(sheet_2026, "2026")
    check_bytes(sheet_2010, "2010")

    current = read_sheet(sheet_2026)
    older = read_sheet(sheet_2010)
    on_2026 = {b["productCode"] for b in current}
    by_code_2026 = {b["productCode"]: b for b in current}
    for bead in older:
        twin = by_code_2026.get(bead["productCode"])
        if twin and twin["line"] != bead["line"]:
            fail(f"{bead['productCode']} is {bead['line']} in 2010 but {twin['line']} in 2026")
    dropped = [b for b in older if b["productCode"] not in on_2026]

    # Only the names written are checked: the 2010 sheet sets its legend so close to 10048 that the
    # legend reads as part of its name, and 10048 takes the 2026 sheet's name.
    for bead in current + dropped:
        if not NAME.match(bead["colorName"]):
            fail(f"{bead['productCode']}'s name {bead['colorName']!r} is not a plain name once its marks are dropped")

    beads = sorted(current + dropped, key=lambda b: (LINE_ORDER.index(b["line"]), b["productCode"]))
    gone = {b["productCode"] for b in dropped}
    fixture = {
        "brand": "Mill Hill",
        "supplyType": "BEAD",
        "beads": [
            {
                "productCode": b["productCode"],
                "colorName": b["colorName"],
                "hexColor": None,
                "colorFamily": None,
                "line": b["line"],
                # Off the 2026 sheet, so probably no longer made; Mill Hill names no substitute.
                **({"discontinued": True} if b["productCode"] in gone else {}),
            }
            for b in beads
        ],
    }
    OUT.write_text(json.dumps(fixture, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(current)} beads on the 2026 sheet, {len(dropped)} more on the 2010 sheet only: {len(beads)} written")
    for b in dropped:
        print(f"  2010 only: {b['productCode']} {b['colorName']} ({b['line']})")


if __name__ == "__main__":
    main()
