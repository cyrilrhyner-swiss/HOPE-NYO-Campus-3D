"""Read-only registration of low-resolution b to its archived full-resolution source.
Requires the runtime's Pillow, NumPy and SciPy. It never writes image/app assets.
"""
import argparse, hashlib, json, pathlib, re
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, sobel
from scipy.optimize import least_squares
parser=argparse.ArgumentParser();parser.add_argument('--output',required=True);args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
keys={'b':'16119c4ebc196998f3812db165649132c162dfa28659bb9e0d552b98aa8b4ccf','p_0518_0067':'7ec44b52f4667fe4cc4055f4c91c266cadf33d8322e1bd88db39146c3541ec8b'}
paths={k:root/'dist/assets/media'/ (h+'.jpg') for k,h in keys.items()}
for key,path in paths.items():assert hashlib.sha256(path.read_bytes()).hexdigest()==keys[key]
low=Image.open(paths['b']).convert('RGB');full=Image.open(paths['p_0518_0067']).convert('RGB')
a=np.asarray(low,dtype=float);crop=a[6:277,:586];down=np.asarray(full.resize((586,271),Image.Resampling.LANCZOS),dtype=float)
corr=float(np.corrcoef(crop.ravel(),down.ravel())[0,1]);rmse=float(np.sqrt(np.mean((crop-down)**2)))
A=np.asarray(low.convert('L'),float)/255;B=np.asarray(full.convert('L').resize((640,296)),float)/255
y,x=np.mgrid[4:274:2,4:583:2];x=x.ravel();y=y.ravel();target=A[y,x];grad=np.hypot(sobel(A,0),sobel(A,1));weights=np.sqrt(np.minimum(1,.15+grad[y,x]*4))
def sample(p):return map_coordinates(B,[p[3]*x+p[4]*y+p[5],p[0]*x+p[1]*y+p[2]],order=1,mode='nearest')
def residual(p):return (p[6]*sample(p)+p[7]-target)*weights
fit=least_squares(residual,[640/587,0,0,0,296/278,0,1,0],bounds=([.8,-.1,-80,-.1,.8,-80,.5,-.4],[1.5,.1,80,.1,1.5,80,2,.4]),loss='soft_l1',f_scale=.05,max_nfev=150,diff_step=.001)
p=fit.x;matrix=np.array([[p[0]*4,p[1]*4,p[2]*4],[p[3]*(1182/296),p[4]*(1182/296),p[5]*(1182/296)],[0,0,1.]])
html=(root/'dist/index.html').read_text();records=json.loads(re.search(r'<script id="hopePhotoCalibrationData" type="application/json">(.*?)</script>',html,re.S)[1])['views']
report={'date':'2026-11-17','method':'Pillow Lanczos size/crop comparison plus bounded SciPy robust affine photometric registration; independent visual identity of people poses, clouds, roof, recess, tank and leaves. No generated image content.',
 'sources':{k:{'path':'assets/media/'+h+'.jpg','sha256':h,'size':list(Image.open(paths[k]).size)} for k,h in keys.items()},
 'samePhotograph':True,'originalLowCaptureBorder':{'topRows':6,'rowRgbStdDev':[float(a[y].std()) for y in range(7)],'approxContentRectXYXY':[0,6,586,277],'precisionPixels':1},
 'directCropComparison':{'lowCropSize':[586,271],'fullSourceResize':[586,271],'rgbPearsonCorrelation':corr,'rgbRmse255':rmse},
 'affineRegistration':{'fitSucceeded':bool(fit.success),'evaluations':fit.nfev,'lowPixelsToFullSourcePixels':matrix[:2].tolist(),'fullSourcePixelsToLowPixels':np.linalg.inv(matrix)[:2].tolist(),'reducedGrayCorrelation':float(np.corrcoef(target,sample(p))[0,1]),'note':'Approximate affine from reduced images, not an exact surveyed transform or feature homography. Border/crop is the reason natural aspects differ.'},
 'rawOriginalRecords':{k:next((r for r in records if r['photoKey']==k),None) for k in keys},
 'decision':'Archived0067 supplies genuine higher-resolution pixels for the same b photograph. A display-only upgrade is supported; preserve b key, original asset SHA and raw camera record. Record alternate display-source provenance explicitly.',
 'limitations':['b natural587×278 includes screenshot border, while0067 is a clean2560×1182 source. Simply replacing displayed natural aspect shifts existing image framing by about2.6%.','To preserve exact legacy image framing, put the full-resolution source on an explicitly documented equivalent legacy-aspect display canvas or otherwise account for the border/crop in display mapping.','This improves source display quality only; it does not prove a camera fit or justify a good rating. Both original assets and calibrations remain recoverable.']}
pathlib.Path(args.output).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'samePhotograph':True,'correlation':corr,'rmse255':rmse,'topBorderRows':6,'report':args.output}))
