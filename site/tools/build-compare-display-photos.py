#!/usr/bin/env python3
"""Generate hosted comparison photos from the preserved originals.

Photo source URLs, calibration records, thumbnails, and original bytes are
never edited. Run from any directory; the manifest is consumed by the hosted
comparison UI. Registered high-resolution comparisons retain their calibrated frame.
"""
from io import BytesIO
from pathlib import Path
import argparse
import hashlib
import json
import math
import re

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
manifest_path = ROOT / "tools" / "compare-display-manifest.json"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--registered-only", action="store_true", help="Rebuild just the two registered Block A comparisons")
args = parser.parse_args()
text = (DIST / "index.html").read_text(encoding="utf-8")
decoder = json.JSONDecoder()
records = []
for match in re.finditer(r"REFERENCE_PHOTOS(?:\s*=\s*|\.push\(\.\.\.)(\[)", text):
    value, _ = decoder.raw_decode(text[match.start(1):])
    records.extend(value)
if len(records) < 100 or len({item["key"] for item in records}) != len(records):
    raise RuntimeError("Unexpected reference photo inventory")

mapping = {}
reused = {}
stats = {"considered": 0, "optimized": 0, "unchanged_smaller_source": 0,
         "retired_blank": 0, "special_reference": 0, "source_bytes": 0,
         "display_bytes": 0}
for photo in ([] if args.registered_only else records):
    key = photo["key"]
    source_url = photo.get("src", "")
    if not source_url:
        stats["retired_blank"] += 1
        continue
    # This photo has a separately registered SVG review source; selecting an
    # ordinary raster source would undo its precisely aligned reference.
    if key == "b":
        stats["special_reference"] += 1
        continue
    if not re.fullmatch(r"assets/media/[a-zA-Z0-9_.-]+", source_url):
        raise ValueError(f"Unexpected source path for {key}")
    path = DIST / source_url
    raw = path.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    stats["considered"] += 1
    stats["source_bytes"] += len(raw)
    if digest not in reused:
        with Image.open(BytesIO(raw)) as loaded:
            image = ImageOps.exif_transpose(loaded)
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA" if "transparency" in image.info else "RGB")
            image.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
            out = BytesIO()
            image.save(out, "WEBP", quality=82, method=5, exact=True)
            encoded = out.getvalue()
            reused[digest] = (image.size, encoded)
    (width, height), encoded = reused[digest]
    if len(encoded) >= len(raw):
        stats["unchanged_smaller_source"] += 1
        stats["display_bytes"] += len(raw)
        continue
    name = f"compare-{digest}-2048-q82.webp"
    output = DIST / "assets" / "media" / name
    output.write_bytes(encoded)
    mapping[key] = {"originalSrc": source_url, "src": "assets/media/" + name,
                    "width": width, "height": height, "bytes": len(encoded),
                    "sha256": hashlib.sha256(encoded).hexdigest()}
    stats["optimized"] += 1
    stats["display_bytes"] += len(encoded)

result = {"format": "hope-compare-display-photos", "schemaVersion": 1,
          "maxDimension": 2048, "webpQuality": 82, "photos": mapping,
          "statistics": stats}
if args.registered_only:
    result = json.loads(manifest_path.read_text(encoding="utf-8"))

# Pixel-edge crop rectangles obtained by registering the original screenshots
# to the corresponding May 20 source photos. A's legacy frame stretches the
# horizontal axis. Keep all four edges, including the office screenshot border.
registrations = {
    "a": ("p_0520_0055", (127.95, 865.78, 2450.39, 1476.23), 2),
    "office": ("p_0520_0086", (5.42, 11.03, 2565.50, 1925.55), 4),
}
photos_by_key = {photo["key"]: photo for photo in records}
registered = {}
for key, (full_key, box, scale) in registrations.items():
    original_url = photos_by_key[key]["src"]
    full_url = photos_by_key[full_key]["src"]
    with Image.open(DIST / original_url) as legacy, Image.open(DIST / full_url) as full:
        width, height = legacy.width * scale, legacy.height * scale
        image = legacy.convert("RGB").resize((width, height), Image.Resampling.LANCZOS)
        x0, y0, x1, y1 = box
        dx, dy = (x1 - x0) / width, (y1 - y0) / height
        # Replace complete pixels from the high-res photograph. At right and
        # bottom keep the original screenshot where the source frame ran out.
        x_end = min(width, math.floor((full.width - x0) / dx))
        y_end = min(height, math.floor((full.height - y0) / dy))
        crop = (x0, y0, x0 + x_end * dx, y0 + y_end * dy)
        detail = full.convert("RGB").resize((x_end, y_end), Image.Resampling.LANCZOS, box=crop)
        image.paste(detail, (0, 0))
    out = BytesIO()
    image.save(out, "WEBP", quality=82, method=5, exact=True)
    encoded = out.getvalue()
    digest = hashlib.sha256(encoded).hexdigest()
    url = "assets/media/compare-registered-" + digest + ".webp"
    (DIST / url).write_bytes(encoded)
    registered[key] = {"originalSrc": original_url, "detailSrc": full_url, "src": url,
                       "width": width, "height": height, "bytes": len(encoded), "sha256": digest}
result["registeredPhotos"] = registered
manifest_path.write_text(
    json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
payload = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
text = re.sub(r'(<script id="hopeCompareDisplayPhotos" type="application/json">).*?(</script>)',
              lambda m: m[1] + payload + m[2], text, count=1, flags=re.S)
(DIST / "index.html").write_text(text, encoding="utf-8")
print(json.dumps(result["statistics"]))
