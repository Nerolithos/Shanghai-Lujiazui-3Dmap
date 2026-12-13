"""Summarize the Shanghai airport METAR columns documented in docs/weather-reference.md."""
import csv
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path

# Rain or drizzle, including showers, thunderstorm rain and freezing variants.
WET = re.compile(r"(?:^|\s)[+-]?(?:VC)?(?:(?:SH|TS|FZ)?(?:DZ|RA)|(?:SH|TS|FZ)?(?:RA|DZ)(?:SN|PL|GR|GS))")
COVER = {"FEW", "SCT", "BKN", "OVC"}
CEILING = {"BKN", "OVC"}


def read_observations(path):
    with open(path, encoding="utf-8", newline="") as stream:
        reports = list(csv.DictReader(line for line in stream if not line.startswith("#")))
    rows = {(row["station"], row["valid"]): row for row in reports}
    return reports, rows


def summarize(path):
    reports, rows = read_observations(path)
    groups = defaultdict(list)
    for row in rows.values():
        layers = []
        for index in range(1, 5):
            cover = row[f"skyc{index}"]
            try:
                feet = float(row[f"skyl{index}"])
            except ValueError:
                continue
            if cover in COVER and 0 < feet < 60000:
                layers.append((feet * 0.3048, cover))
        if not layers:
            continue
        groups["lowest measured layer"].append(min(height for height, _ in layers))
        low = [height for height, cover in layers if cover != "FEW" and height < 2500]
        ceiling = [height for height, cover in layers if cover in CEILING]
        wet = WET.search(row["wxcodes"])
        if low and not wet:
            groups["dry SCT/BKN/OVC low cloud"].append(min(low))
        if ceiling and wet:
            groups["rain/drizzle ceiling"].append(min(ceiling))
    print(f"{Path(path).stem}: {len(rows):,} unique / {len(reports):,} archived reports")
    for name, values in groups.items():
        print(f"  {name}: n={len(values):,}, mean={statistics.mean(values):.0f} m, "
              f"median={statistics.median(values):.0f} m")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python3 scripts/cloud-base.py ZSPD.csv ZSSS.csv")
    for filename in sys.argv[1:]:
        summarize(filename)
