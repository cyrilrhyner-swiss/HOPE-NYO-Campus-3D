#!/usr/bin/env python3
"""Conservative first-pass privacy gate for HOPE Site source exports.

Usage: python scripts/audit_export.py PATH_TO_SANITISED_EXPORT

This is NOT a substitute for manually checking photos, faces, embedded media,
permissions, contact details or personal information. It never edits files.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

IMAGE_SUFFIXES = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".heic",
    ".heif", ".avif", ".tif", ".tiff", ".ico",
}
REVIEW_SUFFIXES = {
    ".svg", ".pdf", ".glb", ".gltf", ".bin", ".mp4", ".mov",
    ".webm", ".zip", ".rar", ".7z", ".wasm",
}
SOURCE_SUFFIXES = {
    ".html", ".htm", ".js", ".jsx", ".ts", ".tsx", ".css",
    ".json", ".jsonl", ".md", ".txt", ".xml", ".vue", ".svelte",
}
PATTERNS = [
    (re.compile(rb"data\\s*:\\s*image/", re.I), "embedded data:image payload"),
    (re.compile(rb"image/(?:jpeg|png|webp|gif|svg\\+xml)", re.I), "embedded image reference/type"),
    (re.compile(rb"data\\s*:\\s*application/octet-stream\\s*;\\s*base64", re.I),
     "embedded binary data URI"),
]
CHUNK_SIZE = 1024 * 1024
OVERLAP = 256


def source_flags(path: Path) -> list[str]:
    """Scan in chunks so even an HTML file with embedded photos can be checked."""
    flags: set[str] = set()
    try:
        with path.open("rb") as f:
            tail = b""
            while (chunk := f.read(CHUNK_SIZE)):
                data = tail + chunk
                for pattern, label in PATTERNS:
                    if pattern.search(data):
                        flags.add(label)
                tail = data[-OVERLAP:]
    except OSError as exc:
        flags.add(f"could not read file: {type(exc).__name__}")
    return sorted(flags)


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python scripts/audit_export.py PATH_TO_SANITISED_EXPORT")
        return 2
    root = Path(sys.argv[1]).expanduser().resolve()
    if not root.is_dir():
        print("ERROR: source directory not found")
        return 2

    flagged: list[tuple[str, str]] = []
    files_checked = 0
    for path in sorted(root.rglob("*")):
        if not path.is_file() and not path.is_symlink():
            continue
        files_checked += 1
        name = str(path.relative_to(root))
        suffix = path.suffix.lower()
        if path.is_symlink():
            flagged.append((name, "symbolic link — inspect destination"))
        elif suffix in IMAGE_SUFFIXES:
            flagged.append((name, "raster image — exclude until separately approved"))
        elif suffix in REVIEW_SUFFIXES:
            flagged.append((name, "opaque/visual asset — manual content review required"))
        elif suffix in SOURCE_SUFFIXES:
            for reason in source_flags(path):
                flagged.append((name, reason))
        else:
            flagged.append((name, "unrecognised file type — manual review required"))

    print(f"Checked {files_checked} files.")
    if flagged:
        print(f"REVIEW REQUIRED: {len(flagged)} findings:")
        for name, reason in flagged:
            print(f" - {name}: {reason}")
        print("Nothing has been modified. Do not import until reviewed and cleared.")
        return 1

    print("No common embedded image indicators or image files detected.")
    print("Manual review is STILL REQUIRED; this is not a privacy certification.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
