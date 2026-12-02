// V33 integration: explicit geometry frames preserve saved cameras across the working A registration.
function v33WorldCamera(record,key){
 if(!record)return record;
 const copy=JSON.parse(JSON.stringify(record));
 if(copy.geometryFrame!=='V33'&&copy.v33CoordinateFrame!=='M5-A-registered'){
  const moved=window.hopeGeometryV33.shiftAViewPose(key||copy.photoKey||currentPhoto,copy);
  moved.geometryFrame='V33';return moved;
 }
 copy.geometryFrame='V33';return copy;
}
const v33SavedBefore=v15Store.getSaved.bind(v15Store),v33AllBefore=v15Store.getAll.bind(v15Store);
v15Store.getSaved=key=>v33WorldCamera(v33SavedBefore(key),key);
v15Store.getAll=()=>Object.fromEntries(Object.entries(v33AllBefore()).map(([key,value])=>[key,v33WorldCamera(value,key)]));
const v33SetPoseBefore=v15SetPose;
v15SetPose=function(record){return v33SetPoseBefore(v33WorldCamera(record,record?.photoKey||currentPhoto));};
const v33PoseEqualBefore=v15PoseEqual;
v15PoseEqual=(a,b)=>v33PoseEqualBefore(v33WorldCamera(a,a?.photoKey||currentPhoto),v33WorldCamera(b,b?.photoKey||currentPhoto));
// October defaults have an explicit source frame; new video poses are already in the registered frame.
for(const [key,item]of Object.entries(v32PhotoEvidence))if(item.pose)item.pose=v33WorldCamera(item.pose,key);

const v33Style=document.createElement('style');
v33Style.textContent='.v33-review-note{border:1px solid #b7c8b5;border-radius:12px;padding:12px;margin:12px 0;font-size:12px;line-height:1.45;color:#38594b;background:#f5f8f1}.v33-review-note[data-concept="true"]{border-color:#c59c54;background:#fff7e9;color:#775315}#v33MeasureDialog{position:fixed;inset:0;z-index:1000;background:#10241fc4;display:grid;place-items:center;padding:16px}#v33MeasureDialog[hidden]{display:none}#v33MeasureDialog>section{width:min(800px,96vw);max-height:88vh;overflow:auto;background:#fffdf7;color:#173b32;border-radius:20px;padding:22px;box-shadow:0 24px 90px #001c1b66}#v33MeasureDialog h2{font-size:22px;margin:0 0 12px}#v33MeasureDialog p{font-size:13px;line-height:1.5}#v33MeasureDialog table{width:100%;border-collapse:collapse;font-size:12px}#v33MeasureDialog th,#v33MeasureDialog td{padding:8px;text-align:left;border-bottom:1px solid #dbe4d8}#v33MeasureDialog button{padding:10px 15px;border-radius:10px;border:1px solid #285d4b;background:#eaf3e8;color:#173b32;font-weight:700}.v33-inline-actions{display:flex;gap:8px;flex-wrap:wrap}.v33-measure-link{font:inherit;border:0;background:transparent;color:#1c6b53;text-decoration:underline;padding:0;cursor:pointer}';
document.head.append(v33Style);
const v33ReviewNote=document.createElement('div');v33ReviewNote.className='v33-review-note';v33ReviewNote.id='v33ReviewNote';
const v33QuickSummary=document.querySelector('.quick-summary');if(v33QuickSummary)v33QuickSummary.after(v33ReviewNote);
const v33StageButtons=[...document.querySelectorAll('[data-stage]')];
for(const button of v33StageButtons){const plan=button.dataset.stage==='today'?'existing':button.dataset.stage==='with'?'A':'B';button.dataset.v33Plan=plan;button.textContent=plan==='existing'?'Existing campus':plan==='A'?'Option A · shorter':'Option B · standard';button.title=plan==='existing'?'Existing school with October 2026 evidence':plan==='A'?'Unapproved R15 option: 22.80 × 8.05 m':'Unapproved R15 option: 24.80 × 7.40 m';}
const v33Options=()=>window.hopePlanningOptions.getOptions();
function v33SyncPlanning(){
 const selected=window.hopePlanningOptions.getState().selected;
 for(const button of v33StageButtons){const active=button.dataset.v33Plan===selected;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 const concept=selected!=='existing'&&state.proposed,item=v33Options().find(p=>p.option===selected);
 v33ReviewNote.dataset.concept=String(concept);
 v33ReviewNote.replaceChildren();
 const heading=document.createElement('strong');heading.textContent=concept?'Option '+selected+' · planning study':'October 2026 · working campus geometry';v33ReviewNote.append(heading);
 const description=document.createElement('p');description.style.margin='7px 0';
 description.textContent=concept?'No tank or tree relocation is approved. The current photo-refined tree positions overlap this proposed layout. Check the field positions and redesign these conflicts before set-out.':'30.70 m block spacing and the 0.67 / 2.46 m walkways are working fits. The diagonal front fence uses your approximate offsets. Tank footprints and the remaining measurement endpoints still need checking.';
 v33ReviewNote.append(description);
 const button=document.createElement('button');button.type='button';button.className='v33-measure-link';button.textContent='View measurements and assumptions';button.addEventListener('click',()=>v33ShowMeasurements());v33ReviewNote.append(button);
 const badge=document.getElementById('stageBadge');if(badge)badge.textContent=concept?'OPTION '+selected+' · UNAPPROVED STUDY · TREE CONFLICTS':'EXISTING CAMPUS · OCTOBER 2026 WORKING FIT';
 if(v33QuickSummary)v33QuickSummary.innerHTML=concept?'<b>Option '+selected+' · three classrooms</b><p>'+(selected==='A'?'22.80 × 8.05 m · 2.00 m courtyard veranda':'24.80 × 7.40 m · 2.70 m courtyard veranda')+'<br>Doors on both sides · furniture illustrative<br>Tanks retained · tree intersections unresolved</p>':'<b>Existing school · latest evidence</b><p>25 photos and real video stills · October 2026<br>44 earlier review photos · 40 archived originals<br>Original saved views retained</p>';
 const pin=document.querySelector('.pin[data-key="rt02"] span:last-child');if(pin)pin.textContent='RT-02';
 if(entities.proposal){entities.proposal.name=concept?'Option '+selected+' · three-classroom study':'Proposed classroom options';entities.proposal.desc='R15 concept layouts with two-sided doors. Existing tank positions are retained; current photo-refined tree positions conflict with both layouts. Room dimensions and roof details are planning assumptions, not construction approval.';entities.proposal.meta='R15 comparison · October 2026';}
 if(!concept){state.proposed=false;document.getElementById('lProposed').checked=false;}
}
const v33SyncBefore=syncCompare;syncCompare=function(){v33SyncBefore();v33SyncPlanning();};
const v33StageBefore=v8Stage;
v8Stage=function(mode){const plan=mode==='today'||mode==='existing'?'existing':mode==='only'||mode==='B'?'B':'A';window.hopePlanningOptions.setOption(plan);v33StageBefore(plan==='existing'?'today':'with');v33SyncPlanning();};
const v33GoViewBefore=goView;
goView=function(key){if(key==='extension'&&window.hopePlanningOptions.getState().selected==='existing')window.hopePlanningOptions.setOption('A');return v33GoViewBefore(key);};
window.addEventListener('hope-planning-optionchange',v33SyncPlanning);

const v33Measurements=v32Measurements.map(row=>({...row,status:['M2','M5','M6'].includes(row.id)?'Working fit · endpoints assumed':'Reported · endpoint pending'}));
for(const row of v32Measurements)row.status=v33Measurements.find(r=>r.id===row.id).status;
const v33Dialog=document.createElement('div');v33Dialog.id='v33MeasureDialog';v33Dialog.hidden=true;v33Dialog.setAttribute('role','dialog');v33Dialog.setAttribute('aria-modal','true');v33Dialog.setAttribute('aria-labelledby','v33MeasureTitle');
const v33Card=document.createElement('section'),v33Title=document.createElement('h2');v33Title.id='v33MeasureTitle';v33Title.textContent='October 2026 · measurements';v33Card.append(v33Title);
const v33Intro=document.createElement('p');v33Intro.textContent='Reported by the project team. Three dimensions are fitted to the inherited model with stated endpoint assumptions. No tank relocation is proposed.';v33Card.append(v33Intro);
const v33Table=document.createElement('table');v33Table.innerHTML='<thead><tr><th>ID</th><th>Feature</th><th>Metres</th><th>Status</th></tr></thead>';const v33Body=document.createElement('tbody');
for(const row of v33Measurements){const tr=document.createElement('tr');for(const value of [row.id,row.description,row.value.toFixed(2),row.status]){const td=document.createElement('td');td.textContent=value;tr.append(td);}v33Body.append(tr);}v33Table.append(v33Body);v33Card.append(v33Table);
const v33FenceNote=document.createElement('p');v33FenceNote.textContent='Front fence: estimated diagonal, approximately 1–2 m near RT01 and 4 m from the former kitchen street-facing wall. Tank bases and exact boundary endpoints are unmeasured. The reported M8 = 5 m uses an unconfirmed endpoint and stays recorded separately.';v33Card.append(v33FenceNote);
const v33CameraNote=document.createElement('p');v33CameraNote.textContent='Your original 45 embedded camera records are retained. Views anchored to Block A follow the working registration. New October angles are estimates: adjust the 3D view and use Save & Next. Additional views saved only in another browser can be brought in with Download angles / Import corrections.';v33Card.append(v33CameraNote);
const v33Close=document.createElement('button');v33Close.type='button';v33Close.textContent='Close';v33Close.addEventListener('click',()=>{v33Dialog.hidden=true;v33ReturnFocus?.focus?.();});v33Card.append(v33Close);v33Dialog.append(v33Card);document.body.append(v33Dialog);let v33ReturnFocus=null;
function v33ShowMeasurements(){v33ReturnFocus=document.activeElement;v33Dialog.hidden=false;v33Close.focus();}
v33Dialog.addEventListener('click',event=>{if(event.target===v33Dialog)v33Close.click();});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!v33Dialog.hidden)v33Close.click();});
if(typeof v32MeasurementsMore!=='undefined')v32MeasurementsMore.textContent='Open measurement source arrows';
const v33LegacyProposalLabel=document.getElementById('lProposed')?.closest('label');if(v33LegacyProposalLabel)v33LegacyProposalLabel.hidden=true;
const v33CadLabel=document.getElementById('lCad')?.closest('label')?.querySelector('span');if(v33CadLabel)v33CadLabel.textContent='Legacy CAD outlines · R10 reference';
const v33CompareNote=document.querySelector('.compare-disclaimer');if(v33CompareNote)v33CompareNote.textContent='Real school photographs and video stills, October 2026 and earlier. Proposed layouts are hidden while comparing. New angles and unmeasured site details remain estimates.';
document.title='HOPE / NYO · Campus 3D V33 · October 2026';
const v33Head=document.querySelector('.project-head .line2');if(v33Head)v33Head.textContent='Ngarama, Rwanda · October 2026 photos and working measurements';
for(const node of document.querySelectorAll('.v8-version,.version-tag,.v8-version-tag'))if(node.textContent.includes('V32'))node.textContent='V33 · OCTOBER 2026';
Object.assign(v8Info,{version:'V33',date:'2026-10-27',modeledSeats:null,geometry:'Working M2/M5/M6 registration and estimated diagonal front fence; existing tree inventory retained',unresolved:['Tank/base dimensions and remaining measurement endpoints need field confirmation','Estimated front fence needs survey endpoints','R15 proposal options intersect the current photo-refined tree inventory; no tree relocation approved','Furniture counts and exact placement remain illustrative'],photoArchive:{...v8Info.photoArchive,totalReferences:REFERENCE_PHOTOS.length,activeReview:69,archived:40,october2026:25,realVideoStillsAdded:8},cameraFrames:{source:'45 original raw embedded records retained',workingFrame:'V33',AAnchorsFollowRegistration:true},october2026:{...v8Info.october2026,photos:25,originalStills:17,realVideoStills:8,geometryPolicy:'Three reported dimensions are working fits; diagonal front fence estimated; no tank or tree relocation proposed',measurements:v33Measurements}});
window.hopeCampusV33={getSummary:()=>({version:'V33',photos:REFERENCE_PHOTOS.length,october:v32OctoberKeys.length,active:v32AllReviewKeys.length,archive:v29ArchivedPhotoKeys.size??v29ArchivedPhotoKeys.length,saved:Object.keys(v15Store.getAll()).length,measurementCount:v33Measurements.length,selectedPlan:window.hopePlanningOptions.getState().selected}),getMeasurements:()=>JSON.parse(JSON.stringify(v33Measurements)),getOriginalSavedViews:()=>JSON.parse(JSON.stringify(v15Embedded)),getCameraView:key=>v15Store.getSaved(key),showMeasurements:v33ShowMeasurements};
window.hopePlanningOptions.setOption('existing');v33SyncPlanning();state.cad=false;
v15Status('V33 · October 2026 images and working measurements ready.');v27SyncPhotoFlow();walkBarrierCache=null;redrawNow();v8Wake();
