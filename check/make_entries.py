#!/usr/bin/env python3
"""Build check/entries.json from a list of phone numbers (one per line, any format).

Usage:  python3 make_entries.py numbers.txt > entries.json
        (or pipe the numbers in on stdin)

Only SHA-256 hashes (salt + normalized number) are written. Numbers that are not
valid Egyptian mobile numbers are listed on stderr and skipped.
Normalization must match check/index.html: 010..., +2010..., 002010..., 2010...
and 10xxxxxxxx all become 01xxxxxxxxx.
"""
import sys, json, hashlib, re

SALT = "anuplay-giveaway-v1:"

def normalize(raw):
    s = raw.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789"))
    d = re.sub(r"\D", "", s)
    if d.startswith("00"):
        d = d[2:]
    if d.startswith("20") and len(d) == 12:
        d = "0" + d[2:]
    elif len(d) == 10 and d[0] == "1":
        d = "0" + d
    return d if re.fullmatch(r"01[0125]\d{8}", d) else None

def main():
    src = open(sys.argv[1], encoding="utf-8") if len(sys.argv) > 1 else sys.stdin
    hashes, bad = set(), []
    for line in src:
        if not line.strip():
            continue
        n = normalize(line)
        if n is None:
            bad.append(line.strip())
        else:
            hashes.add(hashlib.sha256((SALT + n).encode()).hexdigest())
    for b in bad:
        print("skipped (not a valid Egyptian mobile number):", b, file=sys.stderr)
    print(json.dumps({"salt": SALT, "count": len(hashes), "hashes": sorted(hashes)}, indent=1))
    print(f"{len(hashes)} numbers, {len(bad)} skipped", file=sys.stderr)

main()
