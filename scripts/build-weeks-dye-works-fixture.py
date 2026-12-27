#!/usr/bin/env python3
"""
Builds prisma/fixtures/weeks-dye-works-threads.json from the maker's own shop list of six-strand floss.

Run it with any Python 3, giving the saved pages of the list in order:

    python3 -I scripts/build-weeks-dye-works-fixture.py PAGE_1.html ... PAGE_7.html

Where the pages come from, and the rules it applies, are in prisma/fixtures/README.md. It reads
product titles only: no colour is read off a photo. It stops, naming the cause, on anything it
cannot account for, rather than writing a fixture it is unsure of.
"""

import html
import json
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "prisma" / "fixtures" / "weeks-dye-works-threads.json"

# The shop's pages differ on every load, so no file hash can be pinned. The count stands in for
# one: a different total is a changed list and needs a new reading.
EXPECTED = 364

SHOWING = re.compile(r"Showing (\d+)&ndash;(\d+) of (\d+) results")
TITLE = re.compile(r'<h2 class="woocommerce-loop-product__title">(.*?)</h2>', re.S)
FILTER_NUMBER = re.compile(r'name="product-item-number"\s+value="([^"]*)"')
PRODUCT = re.compile(r"(?:NEW! )?6-Strand Floss – (\d{4}a?) (\S.*)")


def fail(message):
    sys.exit(f"build-weeks-dye-works-fixture: {message}")


def read_page(path, first):
    """One page's titles and its filter's numbers, once its own "Showing" line is satisfied."""
    source = Path(path).read_text(encoding="utf-8")
    showing = SHOWING.search(source)
    if not showing:
        fail(f'{path} has no "Showing … results" line')
    start, end, total = map(int, showing.groups())
    if start != first:
        fail(f"{path} starts at result {start}, not {first}: a page is missing or out of order")
    if total != EXPECTED:
        fail(f"{path} says {total} results, not {EXPECTED}: the maker's list has changed")
    titles = [html.unescape(t).strip() for t in TITLE.findall(source)]
    if len(titles) != end - start + 1:
        fail(f"{path} holds {len(titles)} titles, but says it shows {start} to {end}")
    return titles, set(FILTER_NUMBER.findall(source)), end


def main(paths):
    colours = {}
    filter_numbers = set()
    shown = 0
    for path in paths:
        titles, numbers, shown = read_page(path, shown + 1)
        filter_numbers |= numbers
        for title in titles:
            product = PRODUCT.fullmatch(title)
            if not product:
                fail(f"cannot read a number and a name in {title!r}")
            code, name = product.groups()
            if code in colours:
                fail(f"{code} is listed twice: {colours[code]!r} and {name!r}")
            colours[code] = name
    if shown != EXPECTED:
        fail(f"the pages stop at result {shown} of {EXPECTED}")
    if set(colours) != filter_numbers:
        fail(
            "the titles and the shop's number filter disagree: "
            f"only in titles {sorted(set(colours) - filter_numbers)}, "
            f"only in the filter {sorted(filter_numbers - set(colours))}"
        )

    threads = [
        {"colorCode": code, "colorName": name, "hexColor": None, "colorFamily": None}
        for code, name in sorted(colours.items())
    ]
    fixture = {
        "brand": "Weeks Dye Works",
        "supplyType": "THREAD",
        "lines": [{"line": "", "threads": threads}],
    }
    OUT.write_text(json.dumps(fixture, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(threads)} colours, the same numbers as the shop's filter")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        fail("usage: build-weeks-dye-works-fixture.py PAGE_1.html ... PAGE_7.html")
    main(sys.argv[1:])
