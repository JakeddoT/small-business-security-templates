"""Export the healthcare breach tracker's monthly counts to public/data.

  python scripts/tracker-csv.py C:/Projects/business/research/hhs-breach

Uses the same loader as the tracker page (build_report.py), so the CSV and the page always agree.
The newest month in the HHS list is still filling in, so it is left out, as on the page.
"""
import csv
import os
import sys
from collections import defaultdict

sys.path.insert(0, sys.argv[1])
import build_report as b  # noqa: E402

rows = b.load()
latest = max(r["date"] for r in rows)
totals = defaultdict(lambda: [0, 0])
for r in rows:
    t = totals[(r["date"].year, r["date"].month)]
    t[0] += 1
    t[1] += r["n"]
first = min(totals)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "data", "healthcare-breaches-monthly.csv")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["month", "breaches_reported", "people_affected"])
    y, m = first
    while (y, m) < (latest.year, latest.month):
        w.writerow([f"{y}-{m:02d}", *totals.get((y, m), (0, 0))])
        y, m = b.month_add(y, m, 1)
