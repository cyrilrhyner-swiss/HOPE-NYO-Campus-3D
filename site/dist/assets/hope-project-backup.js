/* Explicit local project records backup. No network requests or public-link data. */
(function(root){'use strict';
const FORMAT='hope-nyo-project-backup',PROJECT='hope-nyo-school',LIMIT=5*1024*1024,BAD=new Set(['__proto__','prototype','constructor']);
const clone=value=>JSON.parse(JSON.stringify(value));
function bytes(value){const s=typeof value==='string'?value:JSON.stringify(value);return typeof TextEncoder!=='undefined'?new TextEncoder().encode(s).length:s.length*2;}
function tree(value){const pending=[[value,0]];let count=0;while(pending.length){const [v,depth]=pending.pop();if(++count>50000||depth>24)throw Error('The backup has too many nested records.');if(v===null||typeof v==='boolean'||typeof v==='string')continue;if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Backup numbers must be finite.');continue;}if(typeof v!=='object'||(!Array.isArray(v)&&Object.prototype.toString.call(v)!=='[object Object]'))throw Error('Use a JSON project backup.');if(Array.isArray(v)&&v.length>50000)throw Error('The backup has too many records.');const fields=Object.keys(v);if(fields.length+count+pending.length>50000)throw Error('The backup has too many records.');for(const k of fields){if(BAD.has(k))throw Error('The backup contains an unsafe field.');pending.push([v[k],depth+1]);}}}
function createController({adapters=[],now=()=>new Date().toISOString()}={}){
 if(!adapters.length||adapters.some(a=>!a.key||!a.exportObject||!a.validateObject||!a.replaceObject))throw Error('The project record stores are not ready. Reload the Site and retry.');
 const keys=new Set(adapters.map(a=>a.key));if(keys.size!==adapters.length)throw Error('Duplicate backup section.');let recovery=null;
 function summarize(sections){return adapters.map(a=>({key:a.key,label:a.label,count:a.count? a.count(sections[a.key]):0}));}
 function warnings(){return adapters.filter(a=>{try{const s=a.status?.();return s&&(s.persistent===false||s.available===false||s.storageAvailable===false);}catch(e){return true;}}).map(a=>a.label+' is available for this session; device saving is unavailable.');}
 function validateObject(value){
  if(bytes(value)>LIMIT)throw Error('Choose a project backup smaller than 5 MB.');tree(value);
  if(!value||value.format!==FORMAT||value.version!==1||value.projectId!==PROJECT)throw Error('This is not a compatible HOPE / NYO project backup.');
  if(typeof value.createdAt!=='string'||!Number.isFinite(Date.parse(value.createdAt)))throw Error('The backup date is invalid.');
  if(!value.sections||Array.isArray(value.sections)||typeof value.sections!=='object')throw Error('The backup has no project record sections.');
  if(Object.keys(value).some(k=>!['format','version','projectId','createdAt','sections'].includes(k))||Object.keys(value.sections).some(k=>!keys.has(k)))throw Error('The backup contains unsupported sections.');
  const sections={};for(const a of adapters){if(!Object.hasOwn(value.sections,a.key))throw Error('The backup is missing '+a.label+'.');try{sections[a.key]=clone(a.validateObject(value.sections[a.key]));if(a.count&&a.count(sections[a.key])!==a.count(value.sections[a.key]))throw Error('Some records do not match this model.');}catch(e){throw Error(a.label+': '+e.message);}}
  return {format:FORMAT,version:1,projectId:PROJECT,createdAt:new Date(value.createdAt).toISOString(),sections};
 }
 function exportObject(){return validateObject({format:FORMAT,version:1,projectId:PROJECT,createdAt:now(),sections:Object.fromEntries(adapters.map(a=>[a.key,a.exportObject()]))});}
 function inspectJson(raw){if(typeof raw!=='string'||bytes(raw)>LIMIT)throw Error('Choose a project backup smaller than 5 MB.');let value;try{value=JSON.parse(raw.replace(/^\uFEFF/,''));}catch(e){throw Error('This file is not valid JSON.');}const canonical=validateObject(value);return {value:canonical,summary:summarize(canonical.sections),current:summarize(exportObject().sections)};}
 function restoreObject(value){
  // Validate every section before any store changes; retain an exact recovery copy.
  const incoming=validateObject(value),before=exportObject(),attempted=[];recovery=clone(before);
  try{for(const a of adapters){attempted.push(a);a.replaceObject(clone(incoming.sections[a.key]));}}
  catch(error){const failures=[];for(const a of attempted.reverse())try{a.replaceObject(clone(before.sections[a.key]));}catch(e){failures.push(a.label);}const e=Error(failures.length?'Restore stopped. Some previous records could not be restored; download the recovery backup.':'Restore stopped. Your previous project records were restored.');e.cause=error;e.rollbackFailed=failures;throw e;}
  return {summary:summarize(incoming.sections),warnings:warnings()};
 }
 return {exportObject,validateObject,inspectJson,restoreObject,restoreJson:raw=>restoreObject(inspectJson(raw).value),getRecovery:()=>recovery&&clone(recovery),status:warnings};
}
root.HopeProjectBackup={createController,format:FORMAT,limit:LIMIT};
const doc=root.document,host=doc?.getElementById('exportWorkspace');if(!host||doc.getElementById('hopeProjectBackup'))return;
const el=(tag,text)=>{const node=doc.createElement(tag);if(text)node.textContent=text;return node;};
const box=el('section');box.id='hopeProjectBackup';box.setAttribute('aria-label','Project records backup');const title=el('h3','Project backup');
const intro=el('p','Move your saved views, photo notes and marked corners, checklist, construction records and airflow readings between devices. Save pending photo adjustments first.');
const actions=el('div');actions.className='projectBackupActions';const download=el('button','Download project backup ↓'),choose=el('button','Choose backup to restore ↑');download.type=choose.type='button';download.id='hopeProjectBackupDownload';choose.id='hopeProjectBackupChoose';actions.append(download,choose);
const input=el('input');input.type='file';input.accept='.json,application/json';input.hidden=true;input.id='hopeProjectBackupFile';
const preview=el('div');preview.hidden=true;preview.className='projectBackupPreview';preview.id='hopeProjectBackupPreview';const previewTitle=el('strong','Backup contents'),date=el('p'),table=el('table'),thead=el('thead'),header=el('tr');for(const text of ['Records','On this device','In backup'])header.appendChild(el('th',text));thead.appendChild(header);const tbody=el('tbody');table.append(thead,tbody);const replacement=el('p','Restore replaces these saved records on this device and clears unsaved photo adjustments and pending corner marks. Save pending edits and download your current backup first if you want to keep both versions.');const restore=el('button','Restore these records');restore.type='button';restore.id='hopeProjectBackupRestore';const cancel=el('button','Cancel');cancel.type='button';cancel.id='hopeProjectBackupCancel';const restoreActions=el('div');restoreActions.className='projectBackupActions';restoreActions.append(restore,cancel);preview.append(previewTitle,date,table,replacement,restoreActions);
const notice=el('p');notice.id='hopeProjectBackupNotice';notice.setAttribute('role','status');const recovery=el('button','Download previous records ↓');recovery.type='button';recovery.hidden=true;recovery.id='hopeProjectBackupRecovery';
const privacy=el('p','Includes private notes and readings. Keep this JSON file private. Nothing is uploaded. Public Share view links remain separate. Original photographs and model geometry are kept in the Site.');privacy.className='projectBackupPrivacy';box.append(title,intro,actions,input,preview,notice,recovery,privacy);host.appendChild(box);
const objectCount=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).length:0;let controller=null,pending=null,busy=false;
function getController(){if(controller)return controller;const camera=root.hopeProjectCameraBackup,corners=root.hopeProjectCornerBackup,photos=root.hopePhotoAccuracy,milestones=root.hopeConstructionControls?.milestones,air=root.hopeAirflowCO2?.calibration;
 if(!camera?.replaceObject||!corners?.replaceObject||!photos?.replaceObject||!milestones?.replaceObject||!air?.importJson)throw Error('The project record stores are not ready. Reload the Site and retry.');
 controller=createController({adapters:[
 {key:'cameras',label:'Saved photo views and resets',exportObject:camera.exportObject,validateObject:camera.validateObject,replaceObject:camera.replaceObject,status:camera.status,count:v=>(v?.views?.length||0)+(v?.deleted?.length||0)},
 {key:'photoCorners',label:'Photos with marked corners',exportObject:corners.exportObject,validateObject:corners.validateObject,replaceObject:corners.replaceObject,status:corners.status,count:v=>v?.views?.length||0},
 {key:'photoChecklist',label:'Building checklist items',exportObject:photos.exportObject,validateObject:photos.validateObject,replaceObject:photos.replaceObject,status:()=>photos.getState?.().storage,count:v=>Object.values(v?.buildings||{}).reduce((n,items)=>n+objectCount(items),0)},
 {key:'construction',label:'Construction milestone records',exportObject:milestones.exportObject,validateObject:milestones.validateObject,replaceObject:milestones.replaceObject,status:milestones.status,count:v=>objectCount(v?.records)},
 {key:'airflow',label:'Airflow reading records',exportObject:air.exportObject,validateObject:air.validateObject,replaceObject:v=>air.importJson(JSON.stringify(v),{replace:true}),status:air.getStatus,count:v=>v?.records?.length||0}
 ]});return controller;
}
function message(text){notice.textContent=text;}
function setBusy(value){busy=value;download.disabled=choose.disabled=restore.disabled=cancel.disabled=value;}
function save(value,kind='Project_Backup'){let url;try{url=root.URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='HOPE_NYO_'+kind+'_'+new Date().toISOString().slice(0,10)+'.json';doc.body.appendChild(a);a.click();a.remove();root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);}catch(e){if(url)root.URL.revokeObjectURL(url);throw Error('Could not prepare the backup download. Try again.');}}
download.addEventListener('click',()=>{if(busy)return;try{save(getController().exportObject());message('Project backup prepared. Keep the downloaded JSON file private.');}catch(e){message(e.message);}});
choose.addEventListener('click',()=>{if(!busy)input.click();});
input.addEventListener('change',async()=>{const file=input.files?.[0];if(!file)return;setBusy(true);pending=null;preview.hidden=true;try{if(file.size>LIMIT)throw Error('Choose a project backup smaller than 5 MB.');const checked=getController().inspectJson(await file.text());pending=checked.value;tbody.replaceChildren();for(const [i,row]of checked.summary.entries()){const tr=el('tr');tr.append(el('th',row.label),el('td',String(checked.current[i].count)),el('td',String(row.count)));tbody.appendChild(tr);}date.textContent='Backup saved '+new Date(pending.createdAt).toLocaleString();preview.hidden=false;preview.scrollIntoView?.({block:'nearest'});message('Review the records below, then choose Restore. No saved records have changed.');}catch(e){message(e.message);}finally{input.value='';setBusy(false);}});
restore.addEventListener('click',()=>{if(busy||!pending)return;setBusy(true);try{const result=getController().restoreObject(pending);pending=null;preview.hidden=true;recovery.hidden=false;download.focus?.();message('Project records restored.'+(result.warnings.length?' '+result.warnings.join(' ')+' Download a backup before leaving.':''));}catch(e){recovery.hidden=!controller?.getRecovery();message(e.message);}finally{setBusy(false);}});
cancel.addEventListener('click',()=>{pending=null;preview.hidden=true;choose.focus?.();message('Restore cancelled. Saved project records are unchanged.');});
recovery.addEventListener('click',()=>{try{const prior=getController().getRecovery();if(!prior)throw Error('No previous records are available in this session.');save(prior,'Previous_Project_Records');message('Previous project records download prepared.');}catch(e){message(e.message);}});
box.addEventListener('keydown',e=>e.stopPropagation());box.addEventListener('keyup',e=>e.stopPropagation());
root.hopeProjectBackup={exportObject:()=>getController().exportObject(),inspectJson:raw=>getController().inspectJson(raw),restoreJson:raw=>getController().restoreJson(raw),getRecovery:()=>getController().getRecovery()};
})(typeof window!=='undefined'?window:globalThis);
