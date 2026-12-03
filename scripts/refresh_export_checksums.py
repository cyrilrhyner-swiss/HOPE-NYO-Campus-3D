#!/usr/bin/env python3
"""Refresh the file list of site/PRIVACY_EXPORT.json after reviewed changes.

Usage: python scripts/refresh_export_checksums.py [--note "text"]

Re-computes size and SHA-256 for every file under site/ (except PRIVACY_EXPORT.json
itself), adds new files and drops deleted ones. Nothing else in the report is
changed: source version, omitted-photo counts and the CAD geometry checksum stay as
they were exported. With --note, one line is appended to the "review" list so the
report says that it was refreshed after the export.

It does not scan for private content. Run scripts/audit_export.py site as well.
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "site" / "PRIVACY_EXPORT.json"


def main() -> int:
    note = None
    if "--note" in sys.argv:
        i = sys.argv.index("--note")
        note = sys.argv[i + 1] if i + 1 < len(sys.argv) else None
    report = json.loads(REPORT.read_text(encoding="utf-8"))
    old = {f["path"]: f for f in report["files"]}
    files = []
    for path in sorted((ROOT / "site").rglob("*")):
        if not path.is_file() or path == REPORT:
            continue
        rel = str(path.relative_to(ROOT))
        data = path.read_bytes()
        files.append({"path": rel, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
    new = {f["path"]: f for f in files}
    changed = sorted(p for p in new if p in old and new[p]["sha256"] != old[p]["sha256"])
    added = sorted(p for p in new if p not in old)
    removed = sorted(p for p in old if p not in new)
    report["files"] = files
    if note and note not in report["review"]:
        report["review"].append(note)
    REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(files)} files listed: {len(changed)} changed, {len(added)} added, {len(removed)} removed")
    for label, items in (("changed", changed), ("added", added), ("removed", removed)):
        for item in items:
            print(f"  {label}: {item}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
