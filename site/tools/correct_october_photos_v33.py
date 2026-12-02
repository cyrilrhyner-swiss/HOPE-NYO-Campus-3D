"""Append-only correction of V32 October photo semantics and one estimated camera.

Usage by the Site/model owner:
    updated_html, report = correct_october_photos_v33(html_text)

The runtime patch is inserted inside the existing final application IIFE.
It changes photo metadata/defaults, not image bytes, saved calibrations, model
geometry or the inherited exterior/interior projection convention. Apply this
module before the owner's A-assembly registration transform. Runtime A anchor
keys are exposed as window.hopeOctoberPhotoCorrectionReview.AAnchoredKeys.
"""
from __future__ import annotations
import hashlib,json,math,re
from pathlib import Path

A_ANCHORED_KEYS=[
 'oct26_a_overview','oct26_a_baby','oct26_a_middle','oct26_garden',
 'oct26_office_tank','oct26_a_corner','oct26_passage','oct26_storage_tank',
 'oct26_storage_wide','oct26_a_oblique',
]
ROOM_NAMES={'A1':'Baby Class','A2':'Middle Class','A3':'Top Class',
            'B1':'Primary 1','B2':'Primary 2','B3':'Primary 3'}
BEGIN='// BEGIN V33 OCTOBER PHOTO SEMANTIC CORRECTIONS'
END='// END V33 OCTOBER PHOTO SEMANTIC CORRECTIONS'

# These IDs are canonical R13 semantic references, not newly surveyed room pins.
CANONICAL={
 'oct26_a_overview':('blockA',None,'Block A courtyard facade overview; office/garden end at left, Baby/former-store construction end at right'),
 'oct26_a_baby':('blockA','A1','A1 Baby Class, nearest the construction / former-kitchen end; doorway view diagonally across the room'),
 'oct26_a_middle':('blockA','A2','A2 Middle Class, between Baby and Top; doorway view diagonally across the room'),
 'oct26_b_overview':('blockB',None,'Block B courtyard facade overview; RT01/Primary 1 at entrance end and current kitchen near Primary 3 end'),
 'oct26_b_p1':('blockB','B1','B1 Primary 1 at entrance/fence end; rear-side doorway towards courtyard-facing windows'),
 'oct26_b_p2':('blockB','B2','B2 Primary 2 in the middle; rear-side doorway towards courtyard-facing windows'),
 'oct26_b_p3':('blockB','B3','B3 Primary 3 nearest the current kitchen; rear-side doorway towards courtyard-facing windows'),
 'oct26_garden':('garden',None,'Beside A office / RT03, facing into garden towards T02; RT03 cropped at foreground-right and path at left'),
 'oct26_office_tank':('rt03',None,'A office garden end and RT03, opposite the proposed construction side'),
 'oct26_a_corner':('blockA','A1','A Baby Class construction-end courtyard corner, nearest former kitchen / storage-workshop'),
 'oct26_passage':('blockA','A1','Narrow passage between the A Baby Class construction end and the separate former-kitchen storage/workshop'),
 'oct26_storage_tank':('rt02',None,'Former kitchen / storage-workshop construction-end tank RT02'),
 'oct26_storage_wide':('rt02',None,'A Baby-side construction end, former kitchen / storage-workshop and RT02 wider context'),
 'oct26_b_tank':('rt01','B1','B Primary 1 entrance/road-end corner, RT01 and perimeter fence'),
 'oct26_kitchen':('current-kitchen',None,'Separate current school kitchen near Block B Primary 3 / woodland end'),
 'oct26_a_oblique':('blockA',None,'A overview from garden/office end of courtyard towards the Baby-side construction end'),
 'oct26_b_oblique':('blockB',None,'B overview taken in front of the toilet building, as explicitly described in the field account'),
}

def extract_json_assignment(html:str,name:str):
    marker='const '+name+'='
    p=html.find(marker)
    if p<0:raise ValueError(f'Missing required V32 assignment: {name}')
    return json.JSONDecoder().raw_decode(html[p+len(marker):])[0]

def calibration_text(html:str):
    m=re.search(r'(<script\b[^>]*\bid=["\']hopePhotoCalibrationData["\'][^>]*>)(.*?)(</script>)',html,re.S)
    if not m:raise ValueError('Embedded saved photo calibration block missing')
    return m.group(2)

def make_delta(evidence:dict):
    if set(evidence)!=set(CANONICAL):raise ValueError('V32 October keys differ from the audited 17; re-audit before patching')
    delta={}
    for key,(subject,room,location) in CANONICAL.items():
        row={'canonicalSubjectId':subject,'canonicalRoomId':room,'location':location,
             'confidence':'Subject / room from October captions and visible landmarks. Camera remains estimated; review required.',
             'cameraStatus':'estimated default; preserve user-saved correction when available',
             'dateLabel':'October 2026'}
        # Every other estimated camera remains byte-for-byte the V32 default.
        if key=='oct26_a_baby':
            pose=json.loads(json.dumps(evidence[key]['pose']))
            # V32 put Baby's eye .745m from A3's low-Z end (26.2 - 25.455).
            # Preserve that local view offset at the low-Z Baby room A1 (9.18).
            # Keep lens, yaw, tilt, distance, roll and X/Y; root later translates X.
            pose['eye'][2]=9.18+(26.2-25.455)
            row.update(poseOverride=pose,entityOverride='blockA',
                       titleOverride='Block A · Baby Class (construction end)',
                       oldDefaultRoom='A3',newDefaultRoom='A1',
                       cameraChangeReason='The field account places Baby nearest the former kitchen/construction end; V32 placed its default eye in garden-end A3.')
        if key=='oct26_a_corner':row['titleOverride']='Block A · Baby-side construction corner'
        if key=='oct26_passage':row['titleOverride']='Block A · Baby / storage passage'
        delta[key]=row
    return delta

def runtime_patch(delta:dict):
    data=json.dumps(delta,ensure_ascii=False,separators=(',',':'))
    anchors=json.dumps(A_ANCHORED_KEYS,separators=(',',':'))
    names=json.dumps(ROOM_NAMES,ensure_ascii=False,separators=(',',':'))
    return f'''\n{BEGIN}
{{
 const photoDelta={data};
 const correctedRoomNames={names};
 const AAnchoredKeys={anchors};
 for(const [key,change] of Object.entries(photoDelta)){{
  const evidence=v32PhotoEvidence[key];
  if(!evidence)continue;
  evidence.location=change.location;
  evidence.canonicalSubjectId=change.canonicalSubjectId;
  evidence.canonicalRoomId=change.canonicalRoomId;
  evidence.confidence=change.confidence;
  evidence.cameraStatus=change.cameraStatus;
  if(change.poseOverride)evidence.pose=JSON.parse(JSON.stringify(change.poseOverride));
  const title=change.titleOverride;
  const record=REFERENCE_PHOTOS.find(item=>item.key===key);
  if(record){{
   if(title)record.title=title;
   record.caption='October 2026 · Project team · '+change.location+'. Estimated camera; adjust and Save view to confirm.';
   record.canonicalSubjectId=change.canonicalSubjectId;
   record.canonicalRoomId=change.canonicalRoomId;
   if(change.entityOverride)record.entity=change.entityOverride;
  }}
  const catalog=v17PhotoCatalog.find(item=>item.key===key);
  if(catalog){{
   if(title)catalog.title=title;
   catalog.description=change.location+' · '+(evidence.observations||[]).join(' · ');
   catalog.canonicalSubjectId=change.canonicalSubjectId;
   catalog.canonicalRoomId=change.canonicalRoomId;
   catalog.cameraStatus=change.cameraStatus;
   if(change.entityOverride)catalog.entity=change.entityOverride;
   if(change.canonicalSubjectId==='blockA')catalog.categories=[...new Set([...(catalog.categories||[]),'blockA','october2026'])];
  }}
  if(v15PhotoMeta[key]){{
   if(title)v15PhotoMeta[key].title=title;
   v15PhotoMeta[key].canonicalSubjectId=change.canonicalSubjectId;
   v15PhotoMeta[key].canonicalRoomId=change.canonicalRoomId;
   v15PhotoMeta[key].cameraStatus=change.cameraStatus;
  }}
  if(change.entityOverride&&v17PhotoDefaults[key])v17PhotoDefaults[key].entity=change.entityOverride;
  if(change.poseOverride){{
   const pose=evidence.pose;
   const preset=catalog?.view||v17PhotoDefaults[key]?.view;
   if(preset)views[preset]={{yaw:pose.yaw,el:pose.el,dist:pose.dist,t:[pose.eye[0]-Math.sin(pose.yaw)*Math.cos(pose.el)*pose.dist,pose.eye[1]-Math.sin(pose.el)*pose.dist,pose.eye[2]-Math.cos(pose.yaw)*Math.cos(pose.el)*pose.dist]}};
   // Saved records and active drafts are authoritative and never modified here.
   if(!v15Store.getSaved(key)&&!v15Drafts.has(key)){{v15Baselines.delete(key);v21CameraDisplayBaselines.delete(key);}}
  }}
 }}
 Object.assign(v8Info,{{octoberRoomNames:correctedRoomNames,octoberPhotoCorrectionV33:{{
  source:'Field captions and visually reviewed October originals',
  canonicalRoomRule:'A1 Baby by construction/former kitchen, A2 Middle, A3 Top by office/garden; B1/2/3 primary in sequence',
  existingOctoberKeysPreserved:17,existingSavedCalibrationRecordsChanged:0,
  estimatedCameraKeysChanged:['oct26_a_baby'],allCameraPositionsStillRequireReview:true,
  projectionPolicy:'Keep inherited mirrored exterior projection and tagged standard interior projection; no global camera reflection change.'
 }}}});
 window.hopeOctoberPhotoCorrectionReview={{AAnchoredKeys:[...AAnchoredKeys],getDelta:()=>JSON.parse(JSON.stringify(photoDelta)),getRoomNames:()=>({{...correctedRoomNames}})}};
 for(const option of document.getElementById('v15PhotoSelect')?.options||[])if(photoDelta[option.value])option.textContent=v17PhotoLabel(option.value);
 if(typeof v27SyncPhotoFlow==='function')v27SyncPhotoFlow();
}}
{END}\n'''

def correct_october_photos_v33(html:str):
    if BEGIN in html:
        return html,{'applied':False,'reason':'V33 correction already present','AAnchoredKeys':A_ANCHORED_KEYS}
    evidence=extract_json_assignment(html,'v32PhotoEvidence');delta=make_delta(evidence)
    calibration=calibration_text(html)
    closing='\n})();</script>'
    p=html.rfind(closing)
    if p<0:raise ValueError('Final app IIFE marker not found; no mutation applied')
    patch=runtime_patch(delta);updated=html[:p]+patch+html[p:]
    assert updated[:p]==html[:p] and updated[p+len(patch):]==html[p:]
    assert calibration_text(updated)==calibration
    before_views=json.loads(calibration).get('views',[])
    report={'applied':True,'mode':'append-only runtime metadata/default correction inside app IIFE',
      'existingOctoberKeys':list(evidence),'existingOctoberCount':len(evidence),'newPhotoRecordsAppended':0,
      'originalByteRegionsPreserved':True,'savedCalibrationJSONUnchanged':True,'savedCalibrationCount':len(before_views),
      'savedCalibrationSHA256':hashlib.sha256(calibration.encode()).hexdigest(),
      'estimatedCameraKeysChanged':['oct26_a_baby'],'allOtherExistingEstimatedPosesUnchanged':True,
      'babyOldDefaultEye':evidence['oct26_a_baby']['pose']['eye'],'babyCorrectedDefaultEye':delta['oct26_a_baby']['poseOverride']['eye'],
      'coordinateFrame':'old unshifted V32/R10 frame; apply root A registration transform after this module',
      'AAnchoredKeys':A_ANCHORED_KEYS,'canonicalRoomNames':ROOM_NAMES,
      'projectionPolicy':'No global reflection change. Five existing new interior keys remain standard; exterior keys retain inherited mirrored projection.',
      'runtimePatchBytes':len(patch.encode()),'evidence':delta}
    return updated,report

# Stable alias for caller convenience.
apply=correct_october_photos_v33

if __name__=='__main__':
    import argparse,subprocess
    ap=argparse.ArgumentParser();ap.add_argument('html',type=Path);ap.add_argument('--report',type=Path);args=ap.parse_args()
    source=args.html.read_text();original_hash=hashlib.sha256(args.html.read_bytes()).hexdigest()
    corrected,report=apply(source)
    assert len(report['existingOctoberKeys'])==17 and report['newPhotoRecordsAppended']==0
    assert report['savedCalibrationCount']==45
    assert math.isclose(report['babyCorrectedDefaultEye'][2],9.925,abs_tol=1e-9)
    unchanged,again=apply(corrected);assert unchanged==corrected and not again['applied']
    js=runtime_patch(make_delta(extract_json_assignment(source,'v32PhotoEvidence')))
    check=subprocess.run(['node','--check'],input=js,text=True,capture_output=True)
    assert check.returncode==0,check.stderr
    assert hashlib.sha256(args.html.read_bytes()).hexdigest()==original_hash
    report['selfTest']={'appendOnly':True,'calibration45Preserved':True,'idempotent':True,'javascriptSyntax':True,'sourceFileUnchanged':True}
    if args.report:args.report.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:report[k] for k in ['applied','existingOctoberCount','newPhotoRecordsAppended','savedCalibrationCount','babyOldDefaultEye','babyCorrectedDefaultEye','selfTest']},indent=2))
