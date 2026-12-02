"""Build the cacheable web edition from the original self-contained school viewer."""
import argparse
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile

SOURCE = Path(__file__).resolve().parent


def save(path, data):
    if path.is_file() and path.read_bytes() == data:
        return
    tmp = tempfile.NamedTemporaryFile(dir=path.parent, delete=False)
    try:
        with tmp:
            tmp.write(data)
        os.chmod(tmp.name, 0o644)
        os.replace(tmp.name, path)
    finally:
        Path(tmp.name).unlink(missing_ok=True)


def asset(directory, stem, suffix, data):
    digest = hashlib.sha256(data).hexdigest()[:16]
    name = f"{stem}-{digest}.{suffix}"
    save(directory / name, data)
    return name


def extract_model(script, constant, model, directory):
    pattern = re.compile(rb"const " + constant.encode() + rb"""=(['"])([A-Za-z0-9+/=]+)\1;""")
    matches = list(pattern.finditer(script))
    if len(matches) != 1:
        raise ValueError(f"Expected one embedded {constant} in the offline viewer")
    match = matches[0]
    packed = base64.b64decode(match[2], validate=True)
    # mtime=0 and a fixed OS byte keep equal payloads stable across builds.
    gz = bytearray(gzip.compress(packed, compresslevel=9, mtime=0))
    gz[9] = 255
    files = {}
    for encoding, payload in (("gzip", gz), ("raw", packed)):
        encoded = base64.b64encode(payload)
        data = b'window.hopeModelPayload("' + model.encode() + b'","' + encoded + b'");\n'
        label = model if encoding == "gzip" else model + "-legacy"
        files[encoding] = asset(directory, label, "js", data)
    files["bytes"] = len(packed)
    binding = b"window.hopeWebModels.school" if model == "school" else b"null"
    new_script = script[:match.start(2)-1] + binding + script[match.end(2)+1:]
    return new_script, files


def build(output, entry):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]*\.html', entry):
        raise ValueError("Use a plain .html filename for --entry")
    output = output.resolve()
    if output == SOURCE:
        raise ValueError("Choose a separate output directory to retain the offline source")
    assets = output / "hope-logo"
    assets.mkdir(parents=True, exist_ok=True)
    source = (SOURCE / "index.html").read_bytes()
    begin, marker, script = source.partition(b"<script>")
    code, end, tail = script.partition(b"</script>")
    if not marker or not end or b"<script" in tail.lower():
        raise ValueError("Expected a single classic script in the offline viewer")

    code, school = extract_model(code, "MODEL_BLOCK", "school", assets)
    code, campus = extract_model(code, "campusMeshBlock", "campus", assets)
    studio = asset(assets, "studio", "js", code)
    config = {"school": school, "campus": campus, "studio": studio}
    loader = (SOURCE / "web-loader.js").read_text(encoding="utf-8")
    if loader.count("__HOPE_ASSETS__") != 1:
        raise ValueError("Missing asset manifest token in web-loader.js")
    loader = loader.replace("__HOPE_ASSETS__", json.dumps(config, separators=(",", ":")))
    boot = asset(assets, "loader", "js", loader.encode())
    preload = f'<link rel="preload" as="script" href="{studio}">'
    viewer = begin.replace(b"</head>", preload.encode() + b"</head>")
    viewer += f'<script src="{boot}"></script>'.encode() + tail

    entry_page = (SOURCE / "web-entry.html").read_text(encoding="utf-8")
    names = {"__HOPE_VIEWER_URL__": "viewer.html"}
    for token, src in (("__HOPE_COVER_URL__", "cover.webp"), ("__HOPE_LOOP_URL__", "cover-loop.mp4")):
        path = SOURCE / src
        names[token] = asset(assets, path.stem, path.suffix[1:], path.read_bytes())
    for token, name in names.items():
        if token not in entry_page:
            raise ValueError(f"Missing {token} in web-entry.html")
        entry_page = entry_page.replace(token, "hope-logo/" + name)
    # Write public entry points after all their referenced immutable assets exist.
    save(assets / "viewer.html", viewer)
    save(output / "embed.js", (SOURCE / "embed.js").read_bytes())
    save(output / entry, entry_page.encode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--entry", default="index.html")
    args = parser.parse_args()
    build(args.output, args.entry)
