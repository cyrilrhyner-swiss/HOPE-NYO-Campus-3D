#!/usr/bin/env python3
"""Generate display copies without modifying any source image or HTML.

Run from the repository root. The patch helper installs the generated mapping
and asset inventory after the parent has finished other inline source edits.
"""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib, json, re

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
html = (DIST / 'index.html').read_text()
photos = json.loads(re.search(r'const REFERENCE_PHOTOS=(\[.*?\]);', html)[1])
# The October catalog supplies the bird mural on the Baby Class facade.
mural_photo = re.search(r'\{"key":"oct26_storage_wide",[^\n}]+\}', html)
photos.append(json.loads(mural_photo[0]))
entries = {}
assets = {}
source_bytes = display_bytes = 0
previous = json.loads((ROOT / 'tools' / 'display-photo-manifest.json').read_text()) if (ROOT / 'tools' / 'display-photo-manifest.json').exists() else {'assets': []}
used = set()
for photo in photos:
    source = DIST / photo['src']
    raw = source.read_bytes()
    source_hash = hashlib.sha256(raw).hexdigest()
    source_bytes += len(raw)
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert('RGB')
        original_size = list(image.size)
        variants = {}
        encoded_sizes = {}
        for bound in (1024, 2048):
            name = 'display-' + source_hash + '-' + str(bound) + '.webp'
            path = DIST / 'assets' / 'media' / name
            copy = image.copy()
            copy.thumbnail((bound, bound), Image.Resampling.LANCZOS)
            if copy.size in encoded_sizes:
                variants[str(bound)] = dict(encoded_sizes[copy.size])
                continue
            copy.save(path, format='WEBP', quality=75, method=5, exact=True)
            data = path.read_bytes()
            if len(data) >= len(raw) * .9:
                path.unlink()
                continue
            variants[str(bound)] = {'src': 'assets/media/' + name, 'width': copy.width, 'height': copy.height, 'bytes': len(data)}
            encoded_sizes[copy.size] = variants[str(bound)]
            used.add(variants[str(bound)]['src'])
            assets[name] = {'url': variants[str(bound)]['src'], 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data), 'mime': 'image/webp', 'displayOnly': True}
            display_bytes += len(data)
    entries[photo['key']] = {'originalSrc': photo['src'], 'originalSha256': source_hash, 'originalBytes': len(raw), 'originalSize': original_size, 'variants': variants}
manifest = {'format': 'hope-display-photos', 'schemaVersion': 1, 'maximums': [1024, 2048], 'photos': entries, 'assets': list(assets.values())}
out = ROOT / 'tools' / 'display-photo-manifest.json'
out.write_text(json.dumps(manifest, separators=(',', ':')) + '\n')
for old in previous['assets']:
    if old['url'] not in used and re.fullmatch(r'assets/media/display-[a-f0-9]{64}-(1024|2048)\.webp',old['url']):
        (DIST / old['url']).unlink(missing_ok=True)
print(json.dumps({'photos': len(entries), 'displayFiles': len(assets), 'originalBytes': source_bytes, 'bothDisplayVariantsBytes': display_bytes, 'mapping': str(out.relative_to(ROOT)), 'lowSelectedBytes': sum(x['variants'].get('1024', {'bytes':x['originalBytes']})['bytes'] for x in entries.values()), 'balancedSelectedBytes': sum(x['variants'].get('2048', {'bytes':x['originalBytes']})['bytes'] for x in entries.values()), 'originalsChanged': False}))
