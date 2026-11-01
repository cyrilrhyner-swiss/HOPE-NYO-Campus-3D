from pathlib import Path
import re, json, hashlib, subprocess
from correct_october_photos_v33 import apply as correct_photos, calibration_text
from add_video_photos_v33 import apply as add_frames
from transform_geometry_v33 import transform_geometry_v33

ROOT=Path(__file__).resolve().parent
WORK=ROOT.parent
SOURCE=WORK/'html_sources/Help Organization Pro Education/HOPE_NYO_3D_V32_October_2026.html'
OUT=WORK/'output/html_v33'

def replace_once(s,old,new):
    assert s.count(old)==1,(old,s.count(old))
    return s.replace(old,new,1)

def append_runtime(s,path):
    marker='\n})();</script>'
    at=s.rfind(marker)
    assert at>=0
    return s[:at]+'\n'+path.read_text()+'\n'+s[at:]

def main():
    original=SOURCE.read_text()
    s=replace_once(original,'return{photoKey:o.photoKey,photoSha256:m.sha256',"return{geometryFrame:o.geometryFrame==='V33'?'V33':'R10',photoKey:o.photoKey,photoSha256:m.sha256")
    s=replace_once(s,'return {photoKey:key,photoSha256:meta.sha256',"return {geometryFrame:'V33',photoKey:key,photoSha256:meta.sha256")
    s=replace_once(s,"modelVersion:'V32',units:'metres'","modelVersion:'V33',units:'metres'")
    for a,b in [('HOPE_NYO_3D_V32_Calibrated.html','HOPE_NYO_3D_V33_Calibrated.html'),('HOPE_NYO_V32_Model_Information.json','HOPE_NYO_V33_Model_Information.json')]:
        s=s.replace(a,b)
    s=re.sub(r'(<title>).*?(</title>)',r'\1HOPE / NYO · Campus 3D V33 · October 2026\2',s,count=1)
    s=s.replace('V32 · OCTOBER 2026','V33 · OCTOBER 2026').replace('HOPE / NYO · SCHOOL 3D V32','HOPE / NYO · SCHOOL 3D V33')
    s,photo_report=correct_photos(s)
    s,frame_report=add_frames(s)
    s,geometry_report=transform_geometry_v33(s)
    s=append_runtime(s,ROOT/'proposal_variants_v33.js')
    s=append_runtime(s,ROOT/'root_controls_v33.js')
    assert calibration_text(original)==calibration_text(s)
    # The inherited source arrays stay byte-identical; live registration happens once after construction.
    def array_raw(text,name):
        at=re.search(r'\bconst\s+'+name+r'\s*=\s*',text).end()
        _,end=json.JSONDecoder().raw_decode(text[at:])
        return text[at:at+end]
    for name in ['MODEL_MESHES','MODEL_LINES']:
        assert array_raw(original,name)==array_raw(s,name),name
    OUT.mkdir(parents=True,exist_ok=True)
    path=OUT/'HOPE_NYO_3D_V33_October_2026.html'
    path.write_text(s)
    scripts=re.findall(r'<script\b([^>]*)>(.*?)</script>',s,re.S)
    checked=0
    for attributes,code in scripts:
        if re.search(r'type=[\"\']application/json',attributes):continue
        if not code.strip():continue
        result=subprocess.run(['node','--check'],input=code,text=True,capture_output=True)
        assert result.returncode==0,result.stderr
        checked+=1
    report={'version':'V33','sourceSHA256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'outputSHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'outputBytes':path.stat().st_size,'originalCalibrationUnchanged':True,'savedOriginalViews':len(json.loads(calibration_text(s))['views']),'sourceGeometryArraysUnchanged':True,'scriptsChecked':checked,'photos':photo_report,'frames':frame_report,'geometry':geometry_report}
    (OUT/'build_report.json').write_text(json.dumps(report,indent=2))
    print(json.dumps({k:v for k,v in report.items() if k not in ['photos','frames','geometry']},indent=2))

if __name__=='__main__':main()
