"""Bounded read-only duplicate check of kitchen-source49 versus52.
A single previously fitted strict source-feature homography is used. Original bytes
and gallery/ledger/application state are never edited.
"""
import pathlib,json,hashlib,cv2,numpy as np
root=pathlib.Path(__file__).resolve().parents[1]
r=json.load(open(root/'tools/pass12_woodland_continuity.json'));matrix=np.array(r['homography49to52'])
images={}
for key in ['p_0515_0049','p_0515_0052']:
 sha=r['sourceSha256'][key];p=root/'dist/assets/media'/f'{sha}.jpg';assert hashlib.sha256(p.read_bytes()).hexdigest()==sha;images[key]=cv2.imread(str(p))
a,b=images['p_0515_0049'],images['p_0515_0052'];h,w=b.shape[:2]
warp=cv2.warpPerspective(a,matrix,(w,h),flags=cv2.INTER_LINEAR)
valid=cv2.warpPerspective(np.ones(a.shape[:2],np.uint8),matrix,(w,h),flags=cv2.INTER_NEAREST)
valid=cv2.erode(valid,np.ones((9,9),np.uint8))>0
valid[:5]=False;valid[-5:]=False;valid[:,:5]=False;valid[:,-5:]=False
xx=np.indices(valid.shape)[1]
regions={'all_overlap':valid,'visible52_post_strip':valid&(xx>690)&(xx<800),'matched_plant_region':valid&(xx>820)&(xx<1600)}
ga=cv2.cvtColor(warp,cv2.COLOR_BGR2GRAY).astype(float);gb=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(float)
metrics={}
for name,mask in regions.items():
 aa,bb=warp[mask].astype(float),b[mask].astype(float);ag,bg=ga[mask],gb[mask]
 metrics[name]={'overlapPixels':int(mask.sum()),'grayCorrelation':float(np.corrcoef(ag,bg)[0,1]),'rgbRmse255':float(np.sqrt(np.mean((aa-bb)**2))),'rgbMae255':float(np.mean(abs(aa-bb)))}
# Manually read foreground support centre lines in the untouched full-resolution originals.
post49=np.array([[800,0],[773,1182]],np.float32);post52=np.array([[759,330],[734,1181]],np.float64)
projected=cv2.perspectiveTransform(post49.reshape(-1,1,2),matrix).reshape(-1,2);d=post52[1]-post52[0];n=np.array([-d[1],d[0]])/np.linalg.norm(d);dist=((projected-post52[0])@n)
report={'date':'2026-11-17','pass':12,'sources':{'49':r['sourceSha256']['p_0515_0049'],'52':r['sourceSha256']['p_0515_0052']},'method':'Single robust49→52 homography from58 strictSIFT ratio.65 matches,44 RANSAC4px inliers/41 unique locations. Bilinear warp;9px erosion excludes resampling border; compare all overlap and fixed narrow/post and broadplant regions. No image edits or new camera/image alignment are applied.','photometricAgreement':metrics,'foregroundParallax':{'post49CentrelineSourcePixels':post49.tolist(),'post52CentrelineSourcePixels':post52.tolist(),'post49CentrelineMappedInto52':projected.tolist(),'perpendicularMismatchPixels':abs(dist).tolist(),'interpretation':'The foreground support in49 does not follow the same image warp as matching banana/flower patches; it is displaced about100–120px relative to the foliage plane.'},'decision':'Distinct adjacent exposures/viewpoints, not an exact crop/zoom duplicate. Retain both gallery entries.','basis':['Same physical local planting scene is independently confirmed by strict source-feature matches.','Photometric agreement is low across the overlap, including the broad matched plant region.','Foreground support/wall occlusion has large parallax relative to the shared foliage; a crop/resize of one exposure cannot produce this relative displacement.','49 reveals a distant classroom fragment while52 has close brick/mint wall in the corresponding left region.'],'limits':['Foreground sourcecentreline readings are approximate manual pixel observations.','This is a targeted duplicate-cleanup check, not a complete photogrammetry reconstruction or calibrated exposure comparison.','Moving leaves, camera translation and exposure changes can all reduce pixel correlation; the geometric foreground parallax is the stronger reason to retain distinct views.'],'preservation':{'originalSourceHashesVerified':True,'originalImageBytesUnchanged':True,'appGalleryAndLedgerEdited':False}}
(root/'tools/pass12_woodland_duplicate_review.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'decision':report['decision'],'photometricAgreement':metrics,'foregroundMismatchPixels':abs(dist).tolist()},indent=2))
p=root/'tools/pass12_woodland_identity_review.json';identity=json.load(open(p));identity['duplicateCleanupReview']={'report':'tools/pass12_woodland_duplicate_review.json','decision':report['decision'],'appOrLedgerChanged':False};p.write_text(json.dumps(identity,indent=2)+'\n')
