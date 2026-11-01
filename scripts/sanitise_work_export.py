#!/usr/bin/env python3
"""Export HOPE V83 text source without photographs or production bindings.

Usage: python3 sanitise_work_export.py SOURCE_GIT_DIRECTORY OUTPUT_DIRECTORY
The output directory must be empty. This never changes the source checkout.
"""
from __future__ import annotations

import base64
import hashlib
import json
import re
import subprocess
import sys
import tarfile
from pathlib import Path

SOURCE_COMMIT = "56b3fc5627582f82bf0ac3d6555c1e8660d5d6df"
PLACEHOLDER = "assets/media/privacy-photo-omitted.svg"
SVG = b'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e8efea"/><rect x="120" y="120" width="960" height="560" rx="24" fill="none" stroke="#78958a" stroke-width="3"/><text x="600" y="365" text-anchor="middle" font-family="sans-serif" font-size="44" fill="#244c40">Photo omitted</text><text x="600" y="435" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#466b5e">Privacy-safe HOPE V83 source export</text><text x="600" y="485" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#466b5e">Original photographs are not included</text></svg>'''
RASTER = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff", ".bmp", ".ico"}
ALLOWED = {".html", ".js", ".cjs", ".css", ".json", ".md", ".py"}
DRIVE = re.compile(r"https?://(?:drive|docs)\.google\.com/[^\s<>\"'\\]+")
IMAGE_PAYLOAD = re.compile(r"data\s*:\s*image/[a-z0-9.+-]+(?:;[^,\s\"']*)?,[A-Za-z0-9+/=]{16,}", re.I)
SECRET = re.compile(r"(?:gh[pousr]_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)")
IMAGE_MAGIC = (b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"GIF87a", b"GIF89a", b"RIFF", b"BM")


def array_hash(html: str, name: str) -> str:
    marker = "const " + name + "="
    value, _ = json.JSONDecoder().raw_decode(html.split(marker, 1)[1])
    return hashlib.sha256(json.dumps(value, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()


def main() -> None:
    source, output = map(lambda p: Path(p).resolve(), sys.argv[1:])
    if output.exists() and any(output.iterdir()):
        raise SystemExit("Output must be empty; preserve existing exports.")
    output.mkdir(parents=True, exist_ok=True)
    process = subprocess.Popen(["git", "-C", str(source), "archive", SOURCE_COMMIT], stdout=subprocess.PIPE)
    originals: dict[str, bytes] = {}
    omitted: list[dict] = []
    with tarfile.open(fileobj=process.stdout, mode="r|") as archive:
        for member in archive:
            if not member.isfile():
                if not member.isdir():
                    raise ValueError("Non-file archive entry rejected")
                continue
            path = Path(member.name)
            if path.is_absolute() or ".." in path.parts:
                raise ValueError("Unsafe archive path")
            if path.suffix.lower() in RASTER:
                omitted.append({"source_path": member.name, "bytes": member.size})
                continue
            if member.name == ".openai/hosting.json":
                continue
            if path.suffix not in ALLOWED:
                raise ValueError("Unreviewed source type: " + member.name)
            originals[member.name] = archive.extractfile(member).read()
    if process.wait() != 0:
        raise SystemExit("Source archive failed")

    original_html = originals["dist/index.html"].decode()
    media = [item["source_path"].removeprefix("dist/") for item in omitted]
    asset = {"url": PLACEHOLDER, "sha256": hashlib.sha256(SVG).hexdigest(), "bytes": len(SVG), "mime": "image/svg+xml"}
    changed: list[str] = []
    drive_count = 0
    for name, raw in originals.items():
        text = raw.decode("utf-8")
        for reference in media:
            text = text.replace(reference, PLACEHOLDER)
        text, n = DRIVE.subn("#private-source-omitted", text)
        drive_count += n
        if name == "dist/assets/manifest.json":
            text = json.dumps({"format": "hope-nyo-hosted-assets", "version": 1, "sourceVersion": 83, "privacySafe": True, "assets": [asset]}, indent=2) + "\n"
        elif name == "dist/assets/externalization-summary.json":
            text = json.dumps({"sourceVersion": 83, "privacySafe": True, "photographicAssetsIncluded": 0, "placeholderAssets": 1, "originalExternalizationReportOmitted": True}, indent=2) + "\n"
        elif name == "dist/index.html":
            text = re.sub(r'(<script\b[^>]*id="hopeHostedAssets"[^>]*>)[\s\S]*?(</script>)', lambda m: m[1] + json.dumps({"format": "hope-nyo-hosted-assets", "assets": [asset]}, separators=(",", ":")) + m[2], text, count=1)
            notice = '<div id="privacyExportNotice" role="note" style="position:fixed;bottom:6px;left:6px;z-index:200;background:#eef5ef;color:#244c40;border:1px solid #7f9e8b;border-radius:6px;padding:5px 8px;font:11px sans-serif;pointer-events:none">V83 source export: original photos omitted for privacy</div>'
            text = text.replace("</body>", notice + "\n</body>", 1)
        elif name == "README.md":
            text = "# Privacy-safe V83 source snapshot\n\nAll original raster images and direct Google Drive links were omitted. Photo views use a labelled vector placeholder. Geometry and simulation source derive from the exact V83 commit. Historical notes below describe the original photo-enabled source and are not claims that those images are included.\n\n" + text
        if text.encode() != raw:
            changed.append(name)
        destination = output / "site" / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(text, encoding="utf-8")
    placeholder_file = output / "site/dist" / PLACEHOLDER
    placeholder_file.parent.mkdir(parents=True, exist_ok=True)
    placeholder_file.write_bytes(SVG)

    clean_html = (output / "site/dist/index.html").read_text()
    geometry = {}
    for name in ["MODEL_MESHES", "MODEL_LINES"]:
        before, after = array_hash(original_html, name), array_hash(clean_html, name)
        assert before == after, "Geometry changed during sanitisation"
        geometry[name] = before
    findings: list[str] = []
    base64_count = 0
    for path in (output / "site").rglob("*"):
        if not path.is_file():
            continue
        text = path.read_text()
        assert not path.is_symlink()
        if path.suffix.lower() in RASTER or IMAGE_PAYLOAD.search(text) or SECRET.search(text):
            findings.append(str(path.relative_to(output)))
        if DRIVE.search(text):
            findings.append("Private original link: " + str(path.relative_to(output)))
        for match in re.finditer(r"(?<=[\"'])[A-Za-z0-9+/]{256,}={0,2}(?=[\"'])", text):
            value = match.group()
            if len(value) % 4:
                continue
            decoded = base64.b64decode(value, validate=True)
            base64_count += 1
            if decoded.startswith(IMAGE_MAGIC):
                findings.append("Encoded image magic: " + str(path.relative_to(output)))
    assert not findings, findings
    report = {
        "format": "hope-nyo-privacy-export", "source_version": 83,
        "source_commit": SOURCE_COMMIT,
        "source_repository": "ChatGPT Sites project appgprj_6ae031064a0c8191b170ef79fd438b08",
        "export_date": "2026-11-01", "original_image_files_omitted": len(omitted),
        "original_image_bytes_omitted": sum(item["bytes"] for item in omitted),
        "direct_google_drive_links_removed": drive_count,
        "raster_images_in_export": 0, "embedded_image_payloads_in_export": 0,
        "long_base64_literals_checked_for_image_signatures": base64_count,
        "geometry_sha256_unchanged": geometry, "modified_source_files": changed,
        "production_hosting_binding_omitted": True, "git_history_included": False,
        "placeholder": asset,
        "limitations": ["Original photographs and reference drawings are omitted; photo alignment cannot be visually verified against originals.", "V83 is a historical baseline; live V86 fixes are not represented.", "Project georeference and documented architectural estimates are retained.", "No live deployment or automatic synchronisation is configured by this import."],
        "files": [{"path": str(p.relative_to(output)), "bytes": p.stat().st_size, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted((output / "site").rglob("*")) if p.is_file()],
    }
    (output / "site/PRIVACY_EXPORT.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"files": len(report["files"]) + 1, "images_omitted": len(omitted), "image_bytes_omitted": report["original_image_bytes_omitted"], "private_links_removed": drive_count, "geometry_unchanged": True, "long_base64_checked": base64_count}))


if __name__ == "__main__":
    main()
