/* Device-local photo evidence notes. These do not change the model or saved cameras. */
(function(root){'use strict';
const BUILDINGS={blockA:'Block A / nursery',blockB:'Block B / primary',proposal:'New classroom block',kitchen:'Current kitchen',formerKitchen:'Former kitchen',storage:'Storage room',t01:'T01 toilets',t02:'T02 toilets',campus:'Grounds and paths'};
const ASPECTS={openings:'Doors and windows',joins:'Walls and joins',roof:'Roof and drainage',furniture:'Furniture',ground:'Ground and levels'};
const STATUSES={pending:'Needs review',checked:'Photo checked',measure:'Needs measurement'};
// Public review guidance describes existing source-backed repairs, not verified measurements.
const GUIDANCE={
 blockA:{
  openings:{observation:'The façade openings retain the requested 0.40 m streetward adjustment. Blue frames, breeze blocks and green surrounds have been compared with the October photographs.',next:'Check the opening order in two directions; measure each clear doorway and sill height before using them for route or ventilation decisions.',photos:['oct26_a_overview','oct26_a_oblique','oct26_a_corner']},
  joins:{observation:'Interior green finishes and the exterior bands have been repaired using the existing wall faces and photograph references. Band widths remain visual estimates.',next:'Check the end-wall join and veranda corner in both front and oblique views; record any measured offsets.',photos:['oct26_a_corner','oct26_a_overview']},
  roof:{observation:'The three translucent roof strips were repositioned from classroom photographs. Roof and canopy geometry still need comparison from more than one direction.',next:'Compare the main roof edge, canopy slope, supports and strip positions; record roof and gutter heights on site.',photos:['oct26_a_overview','oct26_a_oblique','oct26_a_baby','oct26_a_middle','wa27_0028']},
  furniture:{observation:'Room-specific furniture has source photographs. Middle Class board orientation and arrangements vary with the view and remain open checks.',next:'Confirm Middle Class board orientation and desk positions against another view or a room measurement; do not move the room to fit one photograph.',photos:['oct26_a_middle','oct26_a_baby']},
  ground:{observation:'Veranda and planting are modeled; photograph alignment does not establish levels or accessible slopes.',next:'Measure veranda step/ramp heights, clear path widths and courtyard levels.',photos:['oct26_a_corner','oct26_a_oblique']}
 },
 blockB:{
  openings:{observation:'The courtyard frame and ventilation bands have source-photo repairs; actual opening dimensions remain to be checked.',next:'Compare front and oblique views, then measure clear doors, openable window area and sill levels.',photos:['oct26_b_overview','oct26_b_oblique']},
  furniture:{observation:'Primary 1–3 corner cupboards follow the room photographs and the user correction. Cupboard sizes and wall clearances remain estimated.',next:'Check each cupboard corner, desk rows and the usable aisle on site.',photos:['oct26_b_p1','oct26_b_p2','oct26_b_p3']},
  roof:{observation:'The tank-side view supports a visual roof/drainage comparison; it does not prove pipe connectivity or inlet height.',next:'Follow the physical downpipes to RT01 and record gutter, pipe and tank inlet levels.',photos:['oct26_b_tank','oct26_b_overview']}
 },
 kitchen:{
  openings:{observation:'The false east/right door was removed. The existing barred window and continuous brick/plinth follow WA0020.',next:'Cross-check the east window, the front double door and the west door in the other kitchen views; measure the usable door widths.',photos:['wa27_0020','wa27_0021','wa27_0027']},
  joins:{observation:'The veranda corner support and roof underside have existing photo-based repairs.',next:'Check the roof-to-post contact and the corner set-out against a second view.',photos:['wa27_0020','wa27_0021']},
  roof:{observation:'The kitchen flue routes remain unlocated; the model must not be read as a verified flue installation.',next:'Photograph and measure the cooking flue outlet, roof penetration and nearby combustible clearances.',photos:['wa27_0020','wa27_0021','wa27_0027']}
 },
 formerKitchen:{roof:{observation:'The former-kitchen catchment is included as an assumed rainwater source.',next:'Trace the existing collector to RT02 and photograph all intermediate connections; measure the roof footprint and inlet heights.',photos:[]}},
 storage:{roof:{observation:'Storage roof and drainage assumptions remain separate from measured evidence.',next:'Confirm roof fall, gutter route and tank connection with a site photograph and dimensions.',photos:[]}},
 t01:{openings:{observation:'Cubicle occupants use the registered toilet fixtures; door layout still depends on model assumptions.',next:'Check one door and cubicle at a time, including the accessible cubicle and rear teacher door; measure clear widths.',photos:[]}},
 t02:{openings:{observation:'The toilet fixture inventory provides individual cubicle positions in the model.',next:'Check the cubicle door positions and the path to the courtyard against photographs and clear-width measurements.',photos:[]}},
 proposal:{openings:{observation:'The proposed opening layout is a design scenario and has no finished-building photo evidence.',next:'Compare door and window sizes with the current issued drawing; record drawing number, revision and dimensions in the note.',photos:[]}},
 campus:{ground:{observation:'Ground cover and tree positions are modeled from source data; photographs alone do not establish a level survey.',next:'Check clear courtyard paths, actual assembly space, ramps and construction/tree conflicts using a measured site plan.',photos:['campus','oct26_garden','wa27_0028','wa27_0029']}}
};
const STORAGE='hope.photo.accuracy.v1',MAX_PHOTOS=12,own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k),copy=v=>JSON.parse(JSON.stringify(v));
const short=(v,n=1200)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,n):'';
function sourceList(value,known){const out=[],seen=new Set();for(const p of Array.isArray(value)?value:[]){if(out.length===MAX_PHOTOS)break;const key=short(p?.key,100);if(!known.has(key)||seen.has(key))continue;seen.add(key);out.push({key,title:short(known.get(key)||p.title||key,180)});}return out;}
function cleanEntry(raw,known){const photos=sourceList(raw?.photos,known),status=own(STATUSES,raw?.status)?raw.status:'pending';return {status:status==='checked'&&!photos.length?'pending':status,note:short(raw?.note),photos,updatedAt:typeof raw?.updatedAt==='string'&&/^\d{4}-\d\d-\d\dT/.test(raw.updatedAt)&&Number.isFinite(Date.parse(raw.updatedAt))?new Date(raw.updatedAt).toISOString():null};}
function sanitize(value,known){const out={schema:'hope-photo-accuracy',version:1,buildings:{}};if(!value||value.schema!==out.schema||value.version!==1)return out;for(const building of Object.keys(BUILDINGS)){if(!own(value.buildings,building))continue;const source=value.buildings[building];if(!source||typeof source!=='object')continue;const target={};for(const aspect of Object.keys(ASPECTS))if(own(source,aspect))target[aspect]=cleanEntry(source[aspect],known);out.buildings[building]=target;}return out;}
function createStore({storage=null,photos=[],now=()=>new Date().toISOString()}={}){
 const known=new Map(photos.filter(p=>p&&typeof p.key==='string').map(p=>[p.key,short(p.title||p.key,180)]));let data=sanitize(null,known),persistent=!!storage,error='';
 try{const raw=storage?.getItem(STORAGE);if(raw){const parsed=JSON.parse(raw);if(parsed.schema!=='hope-photo-accuracy'||parsed.version!==1)throw Error('Unsupported checklist file.');data=sanitize(parsed,known);}}catch(e){persistent=false;error='Previous checklist could not be read. New notes are available for this session.';}
 const check=(building,aspect)=>{if(!own(BUILDINGS,building)||!own(ASPECTS,aspect))throw Error('Choose a known building and checklist item.');};
 function get(building,aspect){check(building,aspect);return copy(data.buildings[building]?.[aspect]||cleanEntry(null,known));}
 function persist(){try{if(!storage)throw Error('No storage');storage.setItem(STORAGE,JSON.stringify(data));persistent=true;error='';}catch(e){persistent=false;error='Device saving is unavailable. Download the checklist to keep these notes.';}}
 function update(building,aspect,patch={}){check(building,aspect);const old=get(building,aspect),next=cleanEntry({...old,...patch,updatedAt:now()},known);if(patch.status==='checked'&&!next.photos.length)throw Error('Add at least one source photo before marking this item photo checked.');if(!data.buildings[building])data.buildings[building]={};data.buildings[building][aspect]=next;persist();return copy(next);}
 function validateObject(raw){let size;try{size=JSON.stringify(raw).length;}catch(e){throw Error('Choose a compatible photo checklist object.');}if(size>1000000)throw Error('Choose a checklist JSON file smaller than 1 MB.');if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schema!=='hope-photo-accuracy'||raw.version!==1||!raw.buildings||typeof raw.buildings!=='object'||Array.isArray(raw.buildings))throw Error('This file is not a compatible photo checklist.');return sanitize(raw,known);}
 function replaceObject(raw){const next=validateObject(raw);data=next;persist();return copy(data);}
 function importJson(text){if(typeof text!=='string'||text.length>1000000)throw Error('Choose a checklist JSON file smaller than 1 MB.');const raw=JSON.parse(text);if(raw?.schema!=='hope-photo-accuracy'||raw.version!==1)throw Error('This file is not a compatible photo checklist.');const incoming=sanitize(raw,known);let count=0;for(const [building,items]of Object.entries(incoming.buildings)){if(!data.buildings[building])data.buildings[building]={};for(const [aspect,entry]of Object.entries(items)){data.buildings[building][aspect]=entry;count++;}}persist();return count;}
 function setPhotoTitle(key,title){if(!known.has(key)||typeof title!=='string'||!title.trim())return;known.set(key,short(title,180));for(const items of Object.values(data.buildings))for(const entry of Object.values(items))for(const photo of entry.photos)if(photo.key===key)photo.title=known.get(key);}
 return {get,update,importJson,validateObject,replaceObject,setPhotoTitle,exportObject:()=>copy(data),status:()=>({persistent,error}),known:()=>new Map(known)};
}
// Use source subject metadata before editable display titles. Generic offices and
// teacher rooms do not establish a building; uncertainty leaves the user's choice.
function subjectBuilding(value){
 const text=typeof value==='string'?value.toLowerCase().replace(/[_–—-]+/g,' ').replace(/\s+/g,' ').trim():'';
 if(!text)return null;
 const blockA=/\bblock\s*a\b/.test(text),blockB=/\bblock\s*b\b/.test(text);
 if(blockA&&blockB)return 'ambiguous';
 if(blockA||blockB)return blockA?'blockA':'blockB';
 if(/\bformer kitchen\b/.test(text))return 'formerKitchen';
 if(/\bstorage\b/.test(text))return 'storage';
 if(/\bcurrent kitchen\b|\bcooking room\b/.test(text))return 'kitchen';
 if(/\bt\s*0?1\b|\bcentral toilet/.test(text))return 't01';
 if(/\bt\s*0?2\b|\bpupils.? toilets/.test(text))return 't02';
 const nursery=/\bnursery\b|\bnursury\b|\bbaby class\b|\bmiddle class\b/.test(text),primary=/\bprimary\b/.test(text);
 return nursery&&primary?'ambiguous':nursery?'blockA':primary?'blockB':null;
}
function classifyPhoto({key='',title='',metadata=[]}={}){
 for(const record of Array.isArray(metadata)?metadata:[metadata]){
  if(!record||typeof record!=='object')continue;
  for(const field of ['building','block']){
   const value=record[field];if(typeof value!=='string')continue;
   if(own(BUILDINGS,value))return value;
   if(/^a$/i.test(value.trim()))return 'blockA';if(/^b$/i.test(value.trim()))return 'blockB';
   const found=subjectBuilding(value);if(found)return found==='ambiguous'?null:found;
  }
  for(const field of ['location','subject','title']){const found=subjectBuilding(record[field]);if(found)return found==='ambiguous'?null:found;}
 }
 const found=subjectBuilding(title);if(found)return found==='ambiguous'?null:found;
 if(/^(?:a|aRear|nursery\d+|oct26_a(?:_.*)?)$/i.test(key))return 'blockA';
 if(/^(?:b|bRear|oct26_b(?:_.*)?)$/i.test(key))return 'blockB';
 if(key==='campus')return 'campus';return null;
}
root.HopePhotoAccuracyStore={createStore,sanitize,classifyPhoto,buildings:copy(BUILDINGS),aspects:copy(ASPECTS),statuses:copy(STATUSES),guidance:copy(GUIDANCE)};
const doc=root.document,bridge=root.hopeCameraFitBridge,review=root.hopePhotoReview,host=doc?.getElementById('photoComparePanel');
if(!host||!review||doc.getElementById('hopeAccuracyChecklist'))return;
const selector=doc.getElementById('v27PhotoSelect');
// Store the canonical photo title so notes and building suggestions survive language changes.
function photoTitle(key){
 const option=Array.from(selector?.options||[]).find(o=>o.value===key);
 return option?(root.hopeLanguage?.sourceText(option)??option.textContent).replace(/^\d+\s*·\s*/, '').replace(/ [•✓]$/,''):'';
}
const photos=(review.getKeys?.()||[]).map(key=>({key,title:photoTitle(key)||key}));
let storage=null;try{storage=root.localStorage;}catch(e){}const store=createStore({storage,photos}),known=store.known();
const make=(tag,text,id)=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(id)e.id=id;return e;};
const style=make('style');style.textContent="/* The checklist is independent of camera calibration and never marks geometry automatically. */\n#hopeAccuracyChecklist{margin:12px 0;border:1px solid #bfd0c4;border-radius:10px;background:#f4f8f1;color:#244c3b;padding:10px;font:11px/1.45 system-ui}#hopeAccuracyChecklist>summary{cursor:pointer;font-weight:650;font-size:12px}#hopeAccuracyChecklist p{font-size:11px;line-height:1.5;margin:8px 0;color:#536c5a}#hopeAccuracyChecklist label{display:grid;gap:5px;margin:9px 0;font-size:11px}#hopeAccuracyChecklist select,#hopeAccuracyChecklist textarea{font:inherit;width:100%;box-sizing:border-box;background:white;color:#254b3b;border:1px solid #b7cbbd;border-radius:7px;padding:8px;min-height:38px}#hopeAccuracyChecklist textarea{resize:vertical;min-height:65px}#hopeAccuracyChecklist button{background:white;color:#24523d;border:1px solid #b7cbbd;border-radius:7px;padding:7px 8px;min-height:36px;font:600 11px/1.3 system-ui;cursor:pointer}#hopeAccuracyChecklist :is(button,select,textarea,summary):focus-visible{outline:3px solid #b38943;outline-offset:2px}#hopeAccuracyChecklist .accuracyGrid{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:10px 0}#hopeAccuracyChecklist .accuracyGrid button{display:flex;justify-content:space-between;gap:5px;text-align:left;align-items:center;font-weight:500}#hopeAccuracyChecklist .accuracyGrid button[aria-pressed=true]{border-color:#316b4b;background:#e0eddf}#hopeAccuracyChecklist .accuracyGrid small{font-size:9px;white-space:nowrap;color:#5c715f}#hopeAccuracyChecklist .accuracyActions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#hopeAccuracyChecklist .accuracySources{list-style:none;margin:7px 0;padding:0}#hopeAccuracyChecklist .accuracySources li{display:flex;gap:5px;margin:4px 0;align-items:center}#hopeAccuracyChecklist .accuracySources button:first-child{flex:1;text-align:left;font-weight:400;overflow-wrap:anywhere}#hopeAccuracyChecklist .accuracySources button:last-child{flex:0 0 36px}#hopeAccuracyChecklist #hopeAccuracyNotice{color:#30573d;min-height:1.5em}#hopeAccuracyChecklist .accuracyHint{padding:8px;border-radius:7px;background:#eaf1e7}@media(max-width:700px){#hopeAccuracyChecklist :is(button,select){min-height:44px}#hopeAccuracyChecklist .accuracySources button:last-child{flex-basis:44px}}\n#hopeAccuracyChecklist .accuracyGuidance{padding:10px;border:1px solid #c5d7c8;border-radius:8px;margin:10px 0;background:#fff}#hopeAccuracyChecklist .accuracyGuidance strong{font-size:11px}#hopeAccuracyChecklist .accuracySuggested{display:grid;gap:5px}#hopeAccuracyChecklist .accuracySuggested button{text-align:left;font-weight:400}#hopeAccuracyChecklist .accuracySuggested button:last-child{font-weight:650}#hopeAccuracyChecklist #hopeAccuracyNextItem{width:100%;margin:3px 0 8px}\n";doc.head.appendChild(style);
const panel=make('details',null,'hopeAccuracyChecklist'),summary=make('summary','Building accuracy checklist');panel.appendChild(summary);panel.setAttribute('aria-label','Building photo accuracy checklist');
const lead=make('p','Compare several views before marking a detail checked. Photo checks record your observations; dimensions still need measurements.');panel.appendChild(lead);
function select(label,id,items,parent=panel){const l=make('label',label),s=make('select',null,id);for(const [value,text]of Object.entries(items)){const o=make('option',text);o.value=value;s.appendChild(o);}l.appendChild(s);parent.appendChild(l);return s;}
const building=select('Building','hopeAccuracyBuilding',BUILDINGS);building.value='blockA';
const grid=make('div');grid.className='accuracyGrid';grid.setAttribute('role','group');grid.setAttribute('aria-label','Building details to check');panel.appendChild(grid);const aspectButtons={};let aspect='openings';
for(const [key,label]of Object.entries(ASPECTS)){const b=make('button');b.type='button';b.appendChild(make('span',label));const badge=make('small');b.appendChild(badge);b.addEventListener('click',()=>{aspect=key;render();});grid.appendChild(b);aspectButtons[key]={button:b,badge};}
const statusSelect=select('Review result','hopeAccuracyState',STATUSES),sources=make('ul');sources.className='accuracySources';sources.setAttribute('aria-label','Reference photos for this detail');panel.appendChild(sources);
const add=make('button','Add current photo');add.type='button';add.id='hopeAccuracyAddPhoto';panel.appendChild(add);
const sourceHint=make('p');sourceHint.className='accuracyHint';panel.appendChild(sourceHint);
const guidanceBox=make('section');guidanceBox.className='accuracyGuidance';guidanceBox.setAttribute('aria-label','Source evidence and next check');const evidenceLabel=make('strong','Model evidence'),evidence=make('p'),nextLabel=make('strong','Next check'),nextCheck=make('p'),suggested=make('div');suggested.className='accuracySuggested';guidanceBox.append(evidenceLabel,evidence,nextLabel,nextCheck,suggested);panel.appendChild(guidanceBox);
const nextItem=make('button','Next detail needing attention');nextItem.type='button';nextItem.id='hopeAccuracyNextItem';panel.appendChild(nextItem);
const noteLabel=make('label','Observation / measurement needed'),note=make('textarea',null,'hopeAccuracyNote');note.maxLength=1200;note.rows=3;note.placeholder='Example: compare the opposite wall; sill height still needs measuring.';noteLabel.appendChild(note);panel.appendChild(noteLabel);
const actions=make('div');actions.className='accuracyActions';const download=make('button','Download checklist'),upload=make('button','Import checklist'),input=make('input');download.type=upload.type='button';input.type='file';input.accept='.json,application/json';input.hidden=true;actions.append(download,upload,input);panel.appendChild(actions);
const notice=make('p',null,'hopeAccuracyNotice');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');panel.appendChild(notice);
panel.appendChild(make('p','Saved on this device only. Download to share or keep a backup. Import updates matching checklist items. Camera angles are saved separately.'));
const more=doc.getElementById('v27MoreOptions');if(more?.parentNode===host)host.insertBefore(panel,more);else host.appendChild(panel);
let currentKey='',lastOpen=false,message='';
function current(){try{return review.getState();}catch(e){return {open:false};}}
function showMessage(text){message=text;const state=store.status();notice.textContent=[text,state.error||(!state.persistent?'Session only · download to keep your notes.':'')].filter(Boolean).join(' ');}
function render(){const entry=store.get(building.value,aspect),guide=GUIDANCE[building.value]?.[aspect];evidence.textContent=guide?.observation||'This detail has not been independently verified. Existing camera alignment and visual detail are not a dimension check.';nextCheck.textContent=guide?.next||'Compare two views and record a dated photograph or measurement for this detail. Use Needs measurement where field information is missing.';suggested.replaceChildren();const references=(guide?.photos||[]).filter(key=>known.has(key));for(const key of references){const button=make('button','View: '+known.get(key));button.type='button';button.addEventListener('click',()=>{const selectedBuilding=building.value,selectedAspect=aspect;review.select(key);building.value=selectedBuilding;aspect=selectedAspect;render();});suggested.appendChild(button);}if(references.length){const attach=make('button','Attach these references');attach.type='button';attach.addEventListener('click',()=>{const current=store.get(building.value,aspect),photos=[...current.photos,...references.map(key=>({key,title:known.get(key)}))];edit({photos});});suggested.appendChild(attach);}
let checked=0;for(const [key,els]of Object.entries(aspectButtons)){const item=store.get(building.value,key);if(item.status==='checked')checked++;els.badge.textContent=item.status==='checked'?'Checked':item.status==='measure'?'Measure':'Review';els.button.setAttribute('aria-pressed',String(key===aspect));els.button.setAttribute('aria-label',ASPECTS[key]+' · '+STATUSES[item.status]);}
 summary.textContent='Details verified in photos: '+checked+' of 5';statusSelect.value=entry.status;note.value=entry.note;sources.replaceChildren();for(const p of entry.photos){const li=make('li'),go=make('button',p.title),remove=make('button','×');go.type=remove.type='button';go.addEventListener('click',()=>{const selected=building.value;review.select(p.key);building.value=selected;render();});remove.setAttribute('aria-label','Remove source photo '+p.title);remove.addEventListener('click',()=>{const next=store.get(building.value,aspect);next.photos=next.photos.filter(q=>q.key!==p.key);store.update(building.value,aspect,{photos:next.photos});showMessage('Source removed.'+(entry.status==='checked'&&!next.photos.length?' This detail needs review again.':''));render();});li.append(go,remove);sources.appendChild(li);}
 add.disabled=!known.has(currentKey)||entry.photos.some(p=>p.key===currentKey)||entry.photos.length>=MAX_PHOTOS;sourceHint.textContent=known.has(currentKey)?'Current photo: '+known.get(currentKey):'Open a reference photo to attach evidence.';showMessage(message);
}
function suggestion(key){
 let evidence=null;try{evidence=review.getOctoberEvidence?.().photos?.[key];}catch(e){}
 const record=root.v17PhotoArchiveInfo?.records?.find?.(item=>item.key===key);
 return classifyPhoto({key,title:known.get(key)||key,metadata:[evidence,record]});
}
function sync(){const s=current(),key=s.key||s.photoKey||'';const title=photoTitle(key);if(title&&known.has(key)){known.set(key,title);store.setPhotoTitle(key,title);}if(key!==currentKey){currentKey=key;const suggested=suggestion(key);if(suggested)building.value=suggested;message='';render();}if(s.open!==lastOpen){lastOpen=!!s.open;if(!lastOpen)panel.open=false;}}
function edit(patch){try{store.update(building.value,aspect,patch);showMessage('Checklist updated.');render();}catch(e){showMessage(e.message);statusSelect.value=store.get(building.value,aspect).status;}}
nextItem.addEventListener('click',()=>{const keys=Object.keys(ASPECTS),offset=keys.indexOf(aspect);let next=null;for(const status of ['measure','pending']){next=Array.from({length:keys.length},(_,i)=>keys[(offset+i+1)%keys.length]).find(key=>store.get(building.value,key).status===status);if(next)break;}if(next){aspect=next;message='Reviewing '+ASPECTS[next].toLowerCase()+'.';}else message='All five details are photo checked. This does not establish measured dimensions.';render();});
building.addEventListener('change',()=>{message='';render();});statusSelect.addEventListener('change',()=>edit({status:statusSelect.value}));note.addEventListener('input',()=>{store.update(building.value,aspect,{note:note.value});showMessage(store.status().persistent?'Note saved on this device.':'Note kept for this session.');});
add.addEventListener('click',()=>{if(!known.has(currentKey))return;const e=store.get(building.value,aspect);edit({photos:[...e.photos,{key:currentKey,title:known.get(currentKey)}]});});
download.addEventListener('click',()=>{let url;try{url=root.URL.createObjectURL(new Blob([JSON.stringify(store.exportObject(),null,2)],{type:'application/json'}));const a=make('a');a.href=url;a.download='HOPE_NYO_Photo_Checklist_'+new Date().toISOString().slice(0,10)+'.json';doc.body.appendChild(a);a.click();a.remove();showMessage('Checklist download prepared. Keep the JSON file with your project notes.');root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);}catch(e){if(url)root.URL.revokeObjectURL(url);showMessage('Could not prepare the checklist download. Try again.');}});
upload.addEventListener('click',()=>input.click());input.addEventListener('change',async()=>{const f=input.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error('Choose a checklist file smaller than 1 MB.');const n=store.importJson(await f.text());showMessage(n+' checklist item'+(n===1?'':'s')+' imported. Matching items were updated.');render();}catch(e){showMessage(e.message);}finally{input.value='';}});
for(const event of ['keydown','keyup'])panel.addEventListener(event,e=>e.stopPropagation());
bridge?.subscribe(sync);if(!bridge){selector?.addEventListener('change',sync);panel.addEventListener('toggle',sync);}sync();render();
root.hopePhotoAccuracy={getState:()=>({building:building.value,aspect,photoKey:currentKey,storage:store.status(),open:panel.open}),exportObject:store.exportObject,validateObject:store.validateObject,replaceObject(raw){const next=store.replaceObject(raw);render();return next;},importJson(text){const n=store.importJson(text);render();return n;},refresh:sync};
})(typeof window!=='undefined'?window:globalThis);
