"""Register the photographed side of RT02's cast base, keeping the unseen arc neutral."""
from base64 import b64encode
from io import BytesIO
from pathlib import Path
import json
import re

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "dist" / "assets"
# Traces mark the exposed vertical face only. Coordinates refer to the originals
# displayed at 800 x 600. The outlet points toward 96 degrees in the model.
# View bearings approximate the position of that outlet within each silhouette.
VIEWS = [
    ("54469f2a0845fdac8d42f2abe1933353b6066750ae4acf7ef6ff2612eed758e5", 133, 4.2,
     [(461,395,417), (470,400,431), (480,405,439), (493,409,445),
      (512,413,448), (532,416,455), (551,420,458), (576,421,463),
      (601,420,465), (621,419,466), (639,415,463), (653,410,460), (660,404,453)]),
    ("13cdd4ce486790e658bc45a05c950b7e52c5a97d2dee5f44ed569df3bac8bbf7", 161, 4.0,
     [(490,409,432), (500,414,440), (513,418,446), (527,421,452),
      (542,424,457), (558,426,461), (578,427,464), (600,427,465),
      (620,426,465), (637,425,463), (650,421,458), (657,417,450)]),
]
W, H = 512, 64
azimuth = ((np.arange(W) + .5) / W - .5) * 2 * np.pi
height = (np.arange(H)[:, None] + .5) / H

def sample_view(entry):
    sha, bearing, distance, trace = entry
    im = np.asarray(Image.open(ASSETS / "media" / (sha + ".jpg")).convert("RGB"))
    sx, top, bottom = np.array(trace).T
    angle = azimuth - np.radians(bearing)
    lateral = np.sin(angle) * np.sqrt(distance**2-1) / (distance-np.cos(angle))
    u = (sx[-1]+sx[0]) / 2 + lateral * (sx[-1]-sx[0]) / 2
    # Ignore the tap, lip and surrounding court by insetting the traced boundaries.
    y0 = np.interp(u, sx, top) + 1.2
    y1 = np.interp(u, sx, bottom) - 1.3
    v = y0 + height * (y1-y0)
    x = np.clip(np.rint(2*u).astype(int), 0, im.shape[1]-1)
    y = np.clip(np.rint(2*v).astype(int), 0, im.shape[0]-1)
    pixels = im[y, x]
    if sha == VIEWS[0][0]:
        # The pale outlet passes over the upper-left edge of the concrete.
        spout = (u >= 479) & (u <= 505) & (np.abs(v - (414 - .80*(u-483))) < 2.7)
        pixels = np.where(spout[:,:,None], im[y, x+14], pixels)
    incidence = (distance*np.cos(angle)-1)/(distance-np.cos(angle))
    weight = np.clip((incidence-.16)/.62, 0, 1)**2
    return pixels, weight, im

close, close_weight, original = sample_view(VIEWS[0])
wide, wide_weight, _ = sample_view(VIEWS[1])
# The two views overlap. Keep the finer near-view grain at the outlet, and
# progressively favour the wider view as it faces the olive patch more directly.
total = close_weight + wide_weight
weight = np.clip(total, 0, 1)[None,:,None]
visible = (close * close_weight[None,:,None] + wide * wide_weight[None,:,None]) / np.maximum(total[None,:,None], .001)
# The unphotographed side uses neutral concrete sampled below the outlet. Mirror
# its fine grain at the joins without inventing a second weathered patch there.
def neutral_grain(offset, period):
    fold = np.abs((np.arange(W)+offset) % period - period/2) / (period/2)
    x = np.rint(2*(506+fold*28)).astype(int)
    y = np.rint(2*(421+height*21)).astype(int)
    return original[y, x]

mix = .45 + .32*np.sin(5*azimuth)[None,:,None]
neutral = (1-mix)*neutral_grain(11,128) + mix*neutral_grain(37,64)
surface = np.clip((visible*weight + neutral*(1-weight))*1.17+9,0,255).astype(np.uint8)

encoded = BytesIO()
Image.fromarray(surface).save(encoded,format="JPEG",quality=86,subsampling=0)
jpeg = encoded.getvalue()
material = ASSETS / "hope-photo-measured-materials.js"
text = material.read_text()
data = [W, H, b64encode(jpeg).decode("ascii")]
text, n = re.subn(r'"storeBase":\[\d+,\d+,"[^"]+"\]', '"storeBase":'+json.dumps(data,separators=(',',':')), text)
assert n == 1
material.write_text(text)

# The flat renderer uses eight colour batches over the very same angular map.
# Rows are ordered from the exposed rim down to the foot of the original mesh.
samples = []
for row in range(5):
    for sector in range(48):
        u = ((sector+.5)/48+.5) % 1
        xs = (int(u*W)+np.arange(-4,5)) % W
        # Retained side starts below the cap and ends just underneath grade.
        ys = np.clip(int(H*(.11+.86*(row+.5)/5))+np.arange(-4,5), 0, H-1)
        samples.append(surface[np.ix_(ys,xs)].mean(axis=(0,1)))
values = np.array(samples)
# Choose centres in luminance/chroma space so olive and warm brown don't merge.
def features(colors):
    r,g,b = colors.T
    return np.array([.28*r+.57*g+.15*b, 1.8*(g-r),g-b]).T
f = features(values)
centres = [values[np.argmin(f[:,0])]]
for _ in range(7):
    distance = ((f[:,None,:]-features(np.array(centres))[None,:,:])**2).sum(axis=2)
    centres.append(values[distance.min(axis=1).argmax()])
for _ in range(15):
    labels = ((f[:,None,:]-features(np.array(centres))[None,:,:])**2).sum(axis=2).argmin(axis=1)
    centres = [values[labels==i].mean(axis=0) for i in range(8)]
colors = ['#'+''.join('%02x'%c for c in np.rint(rgb).astype(int)) for rgb in centres]
rows = [''.join(map(str,row)) for row in labels.reshape(5,48)]
plinths = ASSETS / 'hope-photo-tank-plinths.js'
text=plinths.read_text()
text,n = re.subn(r" const tones=\[[^;]+;\n const sample=\[[^;]+;",
                 ' const tones='+json.dumps(colors,separators=(',',':'))+';\n const sample='+json.dumps(rows,separators=(',',':'))+';',text)
assert n==1
plinths.write_text(text)
