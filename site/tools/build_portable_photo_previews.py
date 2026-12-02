"""Build the optional, on-demand photo pack used by compact HTML exports."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
import re
from pathlib import Path

from PIL import Image, ImageOps

dist = Path(__file__).resolve().parents[1] / "dist"
assets = json.loads((dist / "assets/manifest.json").read_text())["assets"]
output = dist / "assets/portable-photos"
output.mkdir(exist_ok=True)


# These five source photographs supply real pixels to the 3D renderer.
# Preserve their complete texture resolution in both editions.
source = (dist / "index.html").read_text()
references = json.loads(re.search(r"const REFERENCE_PHOTOS=(\[[^\n]+\]);", source)[1])
surface_keys = {"campus", "nursery76", "p_0520_0102", "p_0520_0118", "oct26_storage_wide"}
surface_urls = {r["src"] for r in references if r["key"] in surface_keys}
for record in re.finditer(r'\{"key":\s*"oct26_storage_wide",[^\n}]+', source):
    match = re.search(r'"src":\s*"([^"]+)"', record[0])
    if match:
        surface_urls.add(match[1])
assert len(surface_urls) == len(surface_keys)


def preview(asset):
    if asset["url"] in surface_urls or asset.get("displayOnly") or asset["mime"] not in ("image/jpeg", "image/png"):
        return None
    source = dist / asset["url"]
    # Keep small thumbnails and the two technical PNG drawings lossless.
    if asset["bytes"] < 20000 or (source.suffix == ".png" and asset["bytes"] < 1000000):
        return None
    with Image.open(source) as image:
        if max(image.size) <= 320:
            return None
        image = ImageOps.exif_transpose(image)
        image.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
        encoded = BytesIO()
        image.save(encoded, "WEBP", quality=65, method=4)
    data = encoded.getvalue()
    if len(data) > asset["bytes"] * 0.92:
        return None
    digest = sha256(data).hexdigest()
    path = output / (digest + ".webp")
    path.write_bytes(data)
    return asset["url"], {"url": path.relative_to(dist).as_posix(), "bytes": len(data),
                          "sha256": digest, "mime": "image/webp"}


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=4) as pool:
        previews = dict(item for item in pool.map(preview, assets) if item)
    (dist / "assets/hope-portable-photos.json").write_text(json.dumps(previews, separators=(",", ":")))
    kept = {v["url"] for v in previews.values()}
    for path in output.glob("*.webp"):
        if path.relative_to(dist).as_posix() not in kept:
            path.unlink()
    print(len(previews), "compact references,", sum(v["bytes"] for v in previews.values()), "bytes")
