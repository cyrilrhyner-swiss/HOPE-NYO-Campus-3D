"""Append the V33 physical-scene registration after all original V32 rebuilds.

The original MODEL_* arrays and saved photo JSON are retained byte-for-byte.
Only live mesh buffers and runtime collision/picking metadata are registered.
"""
from pathlib import Path
import argparse, hashlib, json, re
ROOT=Path(__file__).resolve().parent
MARKER='// V33 geometry registration. Source MODEL arrays and raw user photo saves remain archival.'
DX=2.6837090326446678

def transform_geometry_v33(html: str):
    if MARKER in html:
        raise ValueError('V33 geometry registration is already present')
    script_end=html.rfind('</script>')
    if script_end<0: raise ValueError('No closing script found')
    end=re.search(r'\}\)\(\);\s*$',html[:script_end])
    if not end: raise ValueError('Expected V32 final IIFE closure')
    patch=(ROOT/'geometry_v33_runtime.js').read_text()
    output=html[:end.start()]+patch+'\n'+html[end.start():]
    report={
        'version':'V33','deltaX':DX,'implementation':'Late live-buffer transformation; original MODEL_MESHES, MODEL_LINES and raw calibration JSON retained',
        'runtimeAPI':'window.hopeGeometryV33.getReport()/getBounds(id)/getTreeInventory()/shiftAViewPose(key, pose)',
        'A_registration':{'wallX':[49.85+DX,56.25+DX],'tankRT02':[47.1+DX,1.7],'tankRT03':[53.05+DX,40.5]},
        'walkwayA':2.46,'walkwayB':.67,'forestSideBVerandaRetained':True,
        'reportedMeasurements':[
            {'id':'M1','value':1.73,'status':'recorded; tank edge and wall endpoints pending'},
            {'id':'M2','value':.67,'status':'working courtyard-side width; facade-long extent/level estimated'},
            {'id':'M3','value':5.6,'status':'recorded; fence point pending'},
            {'id':'M4','value':30.8,'status':'recorded; building endpoints pending; working R13 corner distance about30.7488'},
            {'id':'M5','value':30.7,'status':'working fit using nearest source A/B corners; A registration +2.683709 X'},
            {'id':'M6','value':2.46,'status':'working courtyard veranda width; original 3.10m scene width reconciled'},
            {'id':'M7','value':12,'status':'recorded; exact A corner/fence point pending'},
            {'id':'M8','value':5,'status':'recorded; storage/fence endpoints pending'},
            {'id':'M9','value':2.8,'status':'recorded; near/far edge pending; inherited tank/store separation retained'}
        ],
        'safeChanges':['A assembly, interiors, office, former store and associated RT02/03 translated together in X','Mixed tank/slab batches transformed by triangle rather than whole batch','A paving edge and canopy support posts follow new width; photo-refined canopy extent preserved','Estimated entrance fence and road/campus wedge adjusted; garden fence retained','Furniture collision/picking metadata and named A views follow registration'],
        'photoPolicy':{'raw45Records':'preserved unchanged','helper':'window.v33ShiftAViewPose(key, pose) clones old-frame A-subject views and adds v33CoordinateFrame marker','parentTask':'Apply helper only to legacy derived display poses; new-frame saves must not be re-shifted'},
        'frontFence':{'slope':-.067886367294,'intercept':1.474352519323,'status':'estimated; field endpoints await confirmation'},
        'noTankRelocationProposal':True,'all70TreeRecordsRetained':True,'unapprovedProposalsUnchanged':True,'legacyCADOverlayUnchanged':True,
        'sourceSHA256':hashlib.sha256(html.encode()).hexdigest(),'outputSHA256':hashlib.sha256(output.encode()).hexdigest(),
        'validation':'Runtime fixture and browser checks are separate; inspect hopeGeometryV33.getReport() in assembled application',
        'limitations':['M1/M3/M4/M7/M8/M9 endpoints unresolved; recorded values do not force geometry','B .67m strip extent/height inherited/estimated','A photo-refined canopy retained, so HTML clearances differ from R15 CAD canopy clearances','Current HTML tree inventory must be used for proposal conflict review'],
    }
    return output, report

transform=transform_geometry_v33

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--output',required=True);p.add_argument('--report',default=str(ROOT/'geometry_integration_review.json'));a=p.parse_args()
    html=Path(a.input).read_text();out,report=transform_geometry_v33(html);Path(a.output).write_text(out);Path(a.report).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'output':a.output,'bytes':len(out.encode()),'report':a.report}))
