import json, pathlib, cv2, numpy as np
from PIL import Image, ImageOps
root=pathlib.Path(__file__).resolve().parents[1]
import re
manifest=json.loads((root/'tools/compare-display-manifest.json').read_text())['photos']
text=(root/'dist/index.html').read_text(); decoder=json.JSONDecoder(); records=[]
for m in re.finditer(r'REFERENCE_PHOTOS(?:\s*=\s*|\.push\(\.\.\.)(\[)', text): records.extend(decoder.raw_decode(text[m.start(1):])[0])
photos={o['key']:{'originalSrc':o['src']} for o in records if o.get('src')}

targets=['p_0515_0025','p_0515_0029','p_0515_0046','p_0515_0047','p_0515_0075','p_0515_0049']
cv2.setNumThreads(1); sift=cv2.SIFT_create(nfeatures=2500,contrastThreshold=.025,edgeThreshold=12)
def feature(key):
 path=root/'dist'/photos[key]['originalSrc']
 im=ImageOps.exif_transpose(Image.open(path)).convert('RGB'); im.thumbnail((1280,1280))
 gray=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY)
 kp, desc=sift.detectAndCompute(gray,None)
 return kp, desc,im.size
features={k:feature(k) for k in targets}
results=[]
for k in photos:
 if k in targets or k in manifest: continue
 try:
  kb,db,sb=feature(k)
  if db is None or len(db)<2: continue
  matcher=cv2.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=60));matcher.add([db]);matcher.train()
  for t in targets:
   ka,da,sa=features[t]
   pairs=matcher.knnMatch(da,k=2)
   good=[m for pair in pairs if len(pair)==2 for m,n in [pair] if m.distance<.68*n.distance]
   if len(good)<8: continue
   pa=np.float32([ka[m.queryIdx].pt for m in good]);pb=np.float32([kb[m.trainIdx].pt for m in good]); H,inl=cv2.findHomography(pa,pb,cv2.RANSAC,3.0)
   if inl is None: continue
   idx=np.flatnonzero(inl.ravel()); unique=[]
   for i in idx:
    if not any(np.linalg.norm(pa[i]-pa[j])<2 and np.linalg.norm(pb[i]-pb[j])<2 for j in unique):unique.append(i)
   if len(unique)>=7:
    results.append({'target':t,'other':k,'matches':len(good),'inliers':len(idx),'unique':len(unique),'target_bounds':[np.min(pa[unique],axis=0).tolist(),np.max(pa[unique],axis=0).tolist()],'other_bounds':[np.min(pb[unique],axis=0).tolist(),np.max(pb[unique],axis=0).tolist()],'target_size':sa,'other_size':sb,'target_points':pa[unique].tolist(),'other_points':pb[unique].tolist()})
 except Exception as e: print('ERR',k,str(e),flush=True)
 if len(results):
  pass
results.sort(key=lambda r:r['unique'],reverse=True)
out=root/'tools/pass14_woodland_extra_matches.json';pathlib.Path(out).write_text(json.dumps(results,indent=2))
print(json.dumps([{k:x[k] for k in ('target','other','matches','inliers','unique','target_bounds','other_bounds')} for x in results],indent=2))
