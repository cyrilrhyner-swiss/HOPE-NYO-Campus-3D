"""Register eight selected, unaltered October video stills in the V32 viewer.

Pure API: updated_html, report = apply(input_html). No HTML, image, Site, Drive,
calibration or other source file is written. The owner assembles the result.
Camera seeds use registered R13/V33 plan X,Y -> HTML world X,Z directly. They
are editable estimates, not surveyed/calibrated cameras. Do not translate A
seeds a second time: each evidence.pose.geometryFrame is explicitly 'V33'.
"""
from __future__ import annotations

import base64
import hashlib
import io
import json
import math
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / 'html_work/october_video_frames.json'
SELECTION = [
    (0, 'oct26_video_a_baby', 'blockA', 'Baby Class · round tables and teacher area'),
    (2, 'oct26_video_a_middle', 'blockA', 'Middle Class · round tables along the board'),
    (4, 'oct26_video_a_top_door', 'blockA', 'Top Class · Classroom 3 doorway and mats'),
    (5, 'oct26_video_a_top_room', 'blockA', 'Top Class · desks, mats and cupboard'),
    (6, 'oct26_video_b_p1', 'blockB', 'Primary 1 · board, cabinet and teacher corner'),
    (8, 'oct26_video_b_p2', 'blockB', 'Primary 2 · long board and window'),
    (10, 'oct26_video_b_p3', 'blockB', 'Primary 3 · pupil desks and round table'),
    (13, 'oct26_video_rt02_trees', 'rt02', 'RT02 · staggered courtyard trees'),
]
META_BEGIN = '// BEGIN V33 VIDEO FRAME IDENTITY BEFORE CALIBRATION STORE'
META_END = '// END V33 VIDEO FRAME IDENTITY BEFORE CALIBRATION STORE'
BEGIN = '// BEGIN V33 EIGHT REAL OCTOBER VIDEO FRAME PHOTOS'
END = '// END V33 EIGHT REAL OCTOBER VIDEO FRAME PHOTOS'
STORE_ANCHOR = 'const v15Store=createV15CalibrationStore({photoMeta:v15PhotoMeta,embedded:v15Embedded,storage:v15Storage});'
CLOSING = '\n})();</script>'
# Concrete geometry correction after browser QA: the video audit's initial
# Top-door seed lay outside A and faced the neighbouring solid blue window.
# Use the actual V33 courtyard doorway centre, from Z25.60077..26.62680,
# and stand just inside its front finish (clear interior starts X52.713709).
# This remains a useful estimated interior angle, not a claimed photo fit.
CAMERA_GEOMETRY_OVERRIDES = {
    'oct26_video_a_top_door': {
        'eye': [53.20, 1.60, (25.60077 + 26.62680) / 2],
        'target': [57.80, 1.80, 28.10],
        'reason': 'Browser QA: move from outside the wall to the clear inside edge of the actual Top Class courtyard doorway.',
        'clearInteriorBoundsXZ': [52.713709, 58.753709, 25.455, 33.675],
        'doorApertureZ': [25.60077, 26.62680],
    }
}


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def extract_assignment(html, name):
    match = re.search(r'\bconst\s+' + re.escape(name) + r'\s*=\s*', html)
    if not match:
        raise ValueError('Missing V32 assignment: ' + name)
    return json.JSONDecoder().raw_decode(html[match.end():])[0]


def calibration_text(html):
    m = re.search(r'<script\b[^>]*\bid=["\']hopePhotoCalibrationData["\'][^>]*>(.*?)</script>', html, re.S)
    if not m:
        raise ValueError('Saved photograph calibration block missing')
    return m.group(1)


def _timestamp(seconds):
    return f'{int(seconds // 60):02}:{seconds % 60:05.2f}'


def prepare_records(manifest_path=MANIFEST):
    frames = json.loads(Path(manifest_path).read_text())['frames']
    metadata, records, catalog, evidence, thumbnails, poses = {}, [], [], {}, {}, {}
    selected = []
    for index, key, entity, title in SELECTION:
        f = frames[index]
        path = ROOT / f['relative_path']
        raw = path.read_bytes()
        sha = hashlib.sha256(raw).hexdigest()
        if sha != f['sha256']:
            raise ValueError('Frame changed since visual audit: ' + str(path))
        with Image.open(io.BytesIO(raw)) as image:
            width, height = image.size
            thumb = image.convert('RGB')
            thumb.thumbnail((192, 192))
            buf = io.BytesIO()
            thumb.save(buf, 'JPEG', quality=73, optimize=True)
        if f.get('construction_state') != 'finished existing campus':
            raise ValueError('Selection is not an audited finished-campus frame')
        stamp = _timestamp(f['timestamp_s'])
        label = 'October 2026 · real video frame · ' + stamp
        description = f['canonical_location'] + ' · ' + f['title']
        caption = (label + ' · ' + description + '. Source: ' + f['source_video']
                   + '. Camera estimated; adjust and Save view to confirm.')
        standard = index != 13
        seed = f['camera_seed_R13_plan']
        eye = [seed['camera_plan_XY'][0], seed['assumed_eye_height_m'], seed['camera_plan_XY'][1]]
        # A little above eye height matches the visible roof/upper-wall content.
        target = [seed['target_plan_XY'][0], 2.2 if standard else 2.5, seed['target_plan_XY'][1]]
        camera_override = CAMERA_GEOMETRY_OVERRIDES.get(key)
        if camera_override:
            eye = list(camera_override['eye'])
            target = list(camera_override['target'])
        dx, dy, dz = (eye[n] - target[n] for n in range(3))
        pose = dict(eye=eye, yaw=math.atan2(dx, dz), el=math.atan2(dy, math.hypot(dx, dz)),
                    dist=math.sqrt(dx*dx+dy*dy+dz*dz), fovDeg=60 if standard else 65,
                    rollDeg=0, geometryFrame='V33', cameraStatus='estimated; user review required')
        view = 'v33_' + key
        room = f['canonical_location_id'] if standard else None
        metadata[key] = dict(sha256=sha, title=title, width=width, height=height,
                             aspect=width/height, sourceKind='video-frame',
                             sourceVideo=f['source_video'], timestamp=stamp,
                             timestampSeconds=f['timestamp_s'], geometryFrame='V33')
        records.append(dict(key=key, title=title, caption=caption,
                            data=base64.b64encode(raw).decode('ascii'),
                            sourceKind='video-frame', sourceVideo=f['source_video'],
                            timestamp=stamp, timestampSeconds=f['timestamp_s'], sha256=sha))
        catalog.append(dict(key=key, title=title, description=description+' · '+' · '.join(f['visually_confirmed_details']),
                            filename=f['source_video']+' @ '+stamp, date='October 2026',
                            sourceKind='video-frame', originalReviewed=True, sha256=sha,
                            width=width, height=height, aspect=width/height, view=view, entity=entity,
                            categories=['october2026', 'video-frame', entity, 'interior' if standard else 'trees'],
                            timestamp=stamp, timestampSeconds=f['timestamp_s'],
                            sourceVideo=f['source_video'], canonicalRoomId=room,
                            locationStatus='Room / subject visually reviewed; camera position estimated.',
                            geometryFrame='V33', cameraStatus='estimated; user review required'))
        evidence[key] = dict(filename=f['source_video']+' @ '+stamp, location=f['canonical_location'],
                             confidence='Room / subject verified from named video and visible details. Camera is an editable estimate; review required.',
                             observations=f['visually_confirmed_details'], pose=pose, standard=standard,
                             canonicalRoomId=room, canonicalSubjectId=entity,
                             sourceKind='video-frame', sourceVideo=f['source_video'], timestamp=stamp,
                             timestampSeconds=f['timestamp_s'], sha256=sha, geometryFrame='V33',
                             cameraStatus='estimated; user review required')
        if camera_override:
            evidence[key]['cameraSeedCorrection'] = camera_override
        poses[view] = dict(yaw=pose['yaw'], el=pose['el'], dist=pose['dist'], t=target,
                           v21StandardPhotoProjection=standard, geometryFrame='V33')
        thumbnails[key] = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')
        selected.append(dict(index=index, key=key, id=f['id'], room=room, sha256=sha,
                             framePath=f['relative_path'], video=f['source_video'], timestamp=stamp,
                             standardProjection=standard, pose=pose,
                             cameraSeedCorrection=camera_override))
    if len({item['sha256'] for item in selected}) != 8:
        raise ValueError('Duplicate frame hashes in selection')
    return dict(metadata=metadata, records=records, catalog=catalog, evidence=evidence,
                thumbnails=thumbnails, views=poses, selected=selected)


def metadata_patch(data):
    return '\n'+META_BEGIN+'\nObject.assign(v15PhotoMeta,'+dump(data['metadata'])+');\n'+META_END+'\n'


def runtime_patch(data):
    # The block shares the existing app IIFE scope, so its additions use the
    # exact same Save view store, folder lists, camera routes and gallery.
    return f'''\n{BEGIN}
{{
 const additions={dump(data['catalog'])};
 const frameEvidence={dump(data['evidence'])};
 const frameKeys=additions.map(item=>item.key);
 REFERENCE_PHOTOS.push(...{dump(data['records'])});
 v17PhotoCatalog.push(...additions);
 Object.assign(v32PhotoEvidence,frameEvidence);
 Object.assign(v28PhotoThumbnails,{dump(data['thumbnails'])});
 Object.assign(views,{dump(data['views'])});
 for(const item of additions){{
  const key=item.key;
  v17PhotoDefaults[key]={{view:item.view,entity:item.entity}};
  v21ActivePhotoKeys.add(key);v27PhotoKeySet.add(key);
  if(!v27PhotoKeys.includes(key))v27PhotoKeys.push(key);
  if(!v32OctoberKeys.includes(key))v32OctoberKeys.push(key);
  if(!v32AllReviewKeys.includes(key))v32AllReviewKeys.push(key);
  v29PhotoOrder.set(key,v27PhotoKeys.indexOf(key)+1);
  if(frameEvidence[key].standard){{
   if(!v21PhotoProjectionEvidence.normalPhotoKeys.includes(key))v21PhotoProjectionEvidence.normalPhotoKeys.push(key);
   if(!v21PhotoProjectionEvidence.normalPresetKeys.includes(item.view))v21PhotoProjectionEvidence.normalPresetKeys.push(item.view);
  }}
 }}
 // Keep the original, simple folders. No frame is put in Earlier or Archive.
 for(const option of v32FolderSelect.options){{
  if(option.value==='october')option.textContent='October 2026 · '+v32OctoberKeys.length+' photos and real video frames';
  if(option.value==='all')option.textContent='All review photos · '+v32AllReviewKeys.length;
 }}
 v28GalleryBuilt=false;v29GalleryBuiltMode='';
 const syncBeforeFrames=v27SyncPhotoFlow;
 v27SyncPhotoFlow=function(){{
  const result=syncBeforeFrames();const item=frameEvidence[currentPhoto];
  if(item){{
   const source='October 2026 · real video frame · '+item.timestamp+' · '+item.sourceVideo;
   v32EvidenceNote.textContent=source+' · '+item.location+'. Camera estimated; adjust and Save view to confirm.';
   const disclaimer=comparePanel.querySelector('.compare-disclaimer');
   if(disclaimer)disclaimer.textContent=source+'. Camera starts from an estimated position; adjust and save it.';
   const detail=document.getElementById('v17PhotoSource');if(detail)detail.textContent=source+'. '+(v15Store.getSaved(currentPhoto)?'Saved camera view.':'Estimated camera; adjust and Save view.');
  }}
  return result;
 }};
 const galleryBeforeFrames=v28GalleryBuild;
 v28GalleryBuild=function(){{
  const result=galleryBeforeFrames();
  for(const tile of v28Grid.querySelectorAll('[data-photo-key]')){{
   const key=tile.dataset.photoKey,item=frameEvidence[key];if(!item)continue;
   const status=tile.querySelector('small');
   if(status)status.textContent='Real video frame · '+item.timestamp+' · '+(v15Drafts.has(key)?'Draft':v15Store.getSaved(key)?'Saved view':'Estimated angle');
  }}
  return result;
 }};
 Object.assign(v8Info.october2026,{{photos:v32OctoberKeys.length,originalStills:17,realVideoFrames:8,photoEvidence:v32PhotoEvidence}});
 Object.assign(window.v17PhotoArchiveInfo,{{totalReferences:REFERENCE_PHOTOS.length,activeReferences:v32AllReviewKeys.length,october2026References:v32OctoberKeys.length,october2026VideoFrameCount:8}});
 if(v8Info.photoArchive)Object.assign(v8Info.photoArchive,{{totalReferences:REFERENCE_PHOTOS.length,activeReferences:v32AllReviewKeys.length,october2026References:v32OctoberKeys.length,october2026VideoFrameCount:8}});
 window.hopeOctoberVideoFrameReview={{
  getKeys:()=>[...frameKeys],getEvidence:()=>JSON.parse(JSON.stringify(frameEvidence)),
  getState:()=>({{count:frameKeys.length,octoberCount:v32OctoberKeys.length,totalReferences:REFERENCE_PHOTOS.length,allReviewCount:v32AllReviewKeys.length,earlierCount:v32EarlierKeys.length,standardInteriorCount:frameKeys.filter(key=>frameEvidence[key].standard).length,geometryFrame:'V33'}})
 }};
 Object.assign(window.hopePhotoReview,{{getState:v27PhotoFlowState}});
 v32RebuildPhotoOptions();v27SyncPhotoFlow();
}}
{END}\n'''


def apply(html, manifest_path=MANIFEST):
    if BEGIN in html or META_BEGIN in html:
        if BEGIN not in html or META_BEGIN not in html:
            raise ValueError('Partial video-frame patch found; refusing duplicate or incomplete registration')
        return html, dict(applied=False, reason='Eight October video frames already registered', newPhotoCount=0)
    if html.count(STORE_ANCHOR) != 1:
        raise ValueError('Expected exactly one calibration-store constructor anchor')
    end = html.rfind(CLOSING)
    if end < 0:
        raise ValueError('Final application IIFE closing marker not found')
    originals = extract_assignment(html, 'v32OctoberKeys')
    if len(originals) != 17:
        raise ValueError('Expected 17 original October stills; re-audit changed source')
    saved = calibration_text(html)
    data = prepare_records(manifest_path)
    existing_meta = extract_assignment(html, 'v15PhotoMeta')
    if set(data['metadata']) & (set(existing_meta) | set(originals)):
        raise ValueError('New frame keys collide with existing photograph identity')
    # No original byte, base64 payload, calibration record or pose is edited.
    late = runtime_patch(data)
    early = metadata_patch(data)
    updated = html[:end] + late + html[end:]
    at = updated.index(STORE_ANCHOR)
    updated = updated[:at] + early + updated[at:]
    assert updated.replace(early, '', 1).replace(late, '', 1) == html
    assert calibration_text(updated) == saved
    report = dict(applied=True, newPhotoCount=8, existingOctoberOriginalStills=17,
                  resultingOctoberCount=25, expectedRuntimeReferenceCount=109,
                  expectedRuntimeReviewCount=69, expectedEarlierCount=44,
                  newStandardInteriorCount=7, newInheritedMirroredExteriorCount=1,
                  metadataRegisteredBeforeStore=True, geometryFrame='V33',
                  ARegistrationMustSkipNewSeeds=True, savedCalibrationJSONUnchanged=True,
                  savedCalibrationCount=len(json.loads(saved)['views']),
                  savedCalibrationSHA256=hashlib.sha256(saved.encode()).hexdigest(),
                  allOriginalHTMLBytesPreserved=True, frameImageBytesUnaltered=True,
                  newKeys=list(data['metadata']), selected=data['selected'],
                  earlyPatchBytes=len(early.encode()), latePatchBytes=len(late.encode()))
    return updated, report


add_video_photos_v33 = apply


if __name__ == '__main__':
    import argparse
    import subprocess
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('html', type=Path)
    ap.add_argument('--report', type=Path)
    args = ap.parse_args()
    source = args.html.read_text()
    source_sha = hashlib.sha256(args.html.read_bytes()).hexdigest()
    updated, report = apply(source)
    data = prepare_records()
    assert apply(updated)[0] == updated
    assert updated.index(META_END) < updated.index(STORE_ANCHOR)
    for js in [metadata_patch(data), runtime_patch(data)]:
        checked = subprocess.run(['node', '--check'], input=js, text=True, capture_output=True)
        assert checked.returncode == 0, checked.stderr
    # Exercise the actual existing store implementation with the new immutable
    # identity metadata, and the 45 original embedded records, in memory.
    start = source.index('function createV15CalibrationStore(')
    finish = source.index('\n// V15 per-photo camera alignment.', start)
    store_code = source[start:finish]
    meta = extract_assignment(source, 'v15PhotoMeta')
    # V32 adds its October identities before constructing the store.
    old_oct_meta_start = source.index('Object.assign(v15PhotoMeta,', source.index('// V32 October source identity:'))
    old_oct_meta = json.JSONDecoder().raw_decode(source[old_oct_meta_start + len('Object.assign(v15PhotoMeta,'):])[0]
    meta.update(old_oct_meta);meta.update(data['metadata'])
    embedded = json.loads(calibration_text(source))
    sample_state = embedded['views'][0]['viewState']
    test_js = store_code + '\n' + f'''
const meta={dump(meta)},embedded={dump(embedded)},evidence={dump(data['evidence'])};
const storage={{getItem:()=>null,setItem:()=>{{}}}};
const store=createV15CalibrationStore({{photoMeta:meta,embedded,storage}});
if(Object.keys(store.getAll()).length!==45)throw Error('Lost original saved views');
for(const [key,item]of Object.entries(evidence)){{
 const input={{...item.pose,photoKey:key,photoSha256:item.sha256,photoAspect:meta[key].aspect,notes:'',viewport:{{width:768,height:1365}},viewState:{dump(sample_state)}}};
 const saved=store.save(input);if(saved.photoSha256!==item.sha256)throw Error('Bad source hash');
}}
const bundle=store.exportObject();
if(bundle.views.length!==53)throw Error('Missing saved frame views');
const reloaded=createV15CalibrationStore({{photoMeta:meta,embedded:bundle,storage}});
if(Object.keys(reloaded.getAll()).length!==53)throw Error('Frame calibration export cannot reload');
if(reloaded.getWarnings().length)throw Error(reloaded.getWarnings().join('; '));
process.stdout.write(JSON.stringify({{savedBefore:45,savedAfter:bundle.views.length,newSHAValidated:8,roundTrip:true}}));
'''
    checked = subprocess.run(['node'], input=test_js, text=True, capture_output=True)
    assert checked.returncode == 0, checked.stderr
    store_test = json.loads(checked.stdout)
    # Execute the registration block with small UI stubs. Its actual routing
    # mutations must produce 109 total / 69 review / 25 October references.
    base_keys = [item['key'] for item in extract_assignment(source, 'REFERENCE_PHOTOS')]
    oct_keys = extract_assignment(source, 'v32OctoberKeys')
    harness = f'''
const REFERENCE_PHOTOS={dump([{'key': key} for key in base_keys+oct_keys])};
const v17PhotoCatalog=[],v32PhotoEvidence={{}},v28PhotoThumbnails={{}},views={{}},v17PhotoDefaults={{}};
const v32OctoberKeys={dump(oct_keys)},v32EarlierKeys={dump(base_keys[:44])};
const v32AllReviewKeys=[...v32OctoberKeys,...v32EarlierKeys],v27PhotoKeys=[...v32EarlierKeys,...v32OctoberKeys];
const v21ActivePhotoKeys=new Set(v27PhotoKeys),v27PhotoKeySet=new Set(v27PhotoKeys),v29PhotoOrder=new Map();
const v21PhotoProjectionEvidence={{normalPhotoKeys:[],normalPresetKeys:[]}};
const v32FolderSelect={{options:[{{value:'october'}},{{value:'earlier'}},{{value:'all'}},{{value:'measurements'}}]}};
let v28GalleryBuilt=true,v29GalleryBuiltMode='october',v27SyncPhotoFlow=()=>{{}},v28GalleryBuild=()=>{{}};
const v8Info={{october2026:{{}},photoArchive:{{}}}},window={{v17PhotoArchiveInfo:{{}},hopePhotoReview:{{}}}};
const currentPhoto={dump(oct_keys[0])},v15Drafts=new Map(),v15Store={{getSaved:()=>null}};
const v27PhotoFlowState=()=>({{}}),v32RebuildPhotoOptions=()=>{{}};
''' + runtime_patch(data) + '''
const info=window.hopeOctoberVideoFrameReview.getState();
if(info.totalReferences!==109||info.octoberCount!==25||info.allReviewCount!==69||info.earlierCount!==44||info.standardInteriorCount!==7)throw Error('Wrong review totals: '+JSON.stringify(info));
if(new Set(REFERENCE_PHOTOS.map(item=>item.key)).size!==109)throw Error('Duplicate reference key');
for(const key of window.hopeOctoberVideoFrameReview.getKeys())if(!v27PhotoKeySet.has(key)||!v21ActivePhotoKeys.has(key)||!v29PhotoOrder.has(key)||!v17PhotoDefaults[key])throw Error('Missing route: '+key);
if(v21PhotoProjectionEvidence.normalPhotoKeys.length!==7)throw Error('Wrong interior projection registrations');
if(v21PhotoProjectionEvidence.normalPhotoKeys.includes('oct26_video_rt02_trees'))throw Error('Exterior projection changed');
process.stdout.write(JSON.stringify(info));
'''
    routed = subprocess.run(['node'], input=harness, text=True, capture_output=True)
    assert routed.returncode == 0, routed.stderr
    assert hashlib.sha256(args.html.read_bytes()).hexdigest() == source_sha
    report['selfTest'] = dict(idempotent=True, originalByteRegionsPreserved=True,
                              calibration45Preserved=True, metadataBeforeStore=True,
                              javascriptSyntax=True, sourceFileUnchanged=True,
                              saveViewSourceSHAAndExportRoundTrip=store_test,
                              runtimeRoutingAndProjection=json.loads(routed.stdout))
    if args.report:
        args.report.write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n')
    print(json.dumps({key: report[key] for key in ['applied','newPhotoCount','resultingOctoberCount','newStandardInteriorCount','savedCalibrationCount','selfTest']}, indent=2))
