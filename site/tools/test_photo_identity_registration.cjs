// Exercise identity corrections in the real initialized scene, including the
// shared preset boundary that previously made A/B camera registration unsafe.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const marker='// PASS4 PHOTO IDENTITY CORRECTIONS';
const snapshot="window.__identityBefore=JSON.stringify({photoB:views.photoB,photoTank:views.photoTank,rt01:views.v25RT01PhotoContext});\n"+marker;
harness=harness.replace("scripts[i].replace('window.HopeRainUI.init({',","scripts[i].replace("+JSON.stringify(marker)+","+JSON.stringify(snapshot)+").replace('window.HopeRainUI.init({',");
harness=harness.replace('timeout:30000','timeout:90000');
const semanticHook='worldCamera:v33WorldCamera,photoSemantics:()=>({shared:{photoB:views.photoB,photoTank:views.photoTank,rt01:views.v25RT01PhotoContext},defaults:v17PhotoDefaults,catalog:v17PhotoCatalog,meta:v15PhotoMeta,views,active:[...v32AllReviewKeys],earlier:[...v32EarlierKeys],october:[...v32OctoberKeys],archive:[...v29ArchivedPhotoKeys],aKeys:window.hopeGeometryV33.getAViewKeys(),nurseryReviewNote:v16PhotoReviewNotes.nursery76,rt01Photos:v25WaterEvidence.rt01DefaultReview.photoKeys}),';
harness=harness.replace('window.__audit={meshes','window.__audit={'+semanticHook+'meshes');
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
const state=plain(a.photoSemantics()),prior=JSON.parse(context.__identityBefore);
assert(Object.keys(prior).length>=2,'shared B presets were captured before correction');
assert.deepEqual(state.shared,prior,'A identity corrections leave all shared B/RT01 presets unchanged');
assert.equal(state.active.length,78);assert.equal(new Set(state.active).size,78);
assert.equal(state.earlier.length,41);assert.equal(state.october.length,37);
for(const key of ['oct26_kitchen_cooking','oct26_kitchen_flues']){
 assert(!state.active.includes(key)&&!state.archive.includes(key),'removed kitchen close-up is absent from every folder');
 assert.equal(a.openCompare(key),false,'old links cannot open the removed kitchen close-up');
}
for(const key of ['wa27_0024','wa27_0028'])assert(state.october.includes(key),'the two geometry reference photos remain available');
assert.equal(state.archive.length,38);
const photoReview=context.hopePhotoReview,originalSaves=plain(a.v15Store.exportObject()).views;
for(const [alias,key] of [['campus','a'],['p_0520_0055','a'],['tank','p_0518_0053'],['p_0518_0067','b'],['p_0520_0086','office']]){
 assert(!state.active.includes(alias)&&!state.archive.includes(alias),'retired capture has no second gallery entry: '+alias);
 assert(state.meta[alias],'the original calibration identity is preserved: '+alias);
 assert.equal(photoReview.resolveKey(alias),key);
 assert(photoReview.select(alias),'legacy selection opens its retained photo: '+alias);
 assert.equal(photoReview.getState().key,key);
}
a.closeCompare();
assert.deepEqual(plain(a.v15Store.exportObject()).views,originalSaves);
assert(!state.active.includes('tank'));assert(state.active.includes('p_0518_0053'));
assert.equal(ids.get('v29ArchivePhotos').textContent,'Archived photos (38)');
assert(!state.rt01Photos.includes('p_0518_0061'),'A photo no longer receives the RT01 fallback');
const evidence=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass4_20261116.json'),'utf8'));
for(const key of ['p_0518_0061','p_0518_0066','p_0518_0069']){
 const item=evidence[key],defaults=state.defaults[key],view=state.views[defaults.view];
 assert.equal(defaults.entity,'blockA');assert(defaults.view.startsWith('v150_A_north_'));
 assert.equal(view.geometryFrame,'V33');assert(state.aKeys.includes(key));
 assert.equal(state.catalog.find(x=>x.key===key).entity,'blockA');
 assert(state.meta[key].title.startsWith('Block A'));
 const once=plain(a.worldCamera(item.originalRecord,key));
 const twice=plain(a.worldCamera(once,key));assert.deepEqual(twice,once,'source registration is idempotent: '+key);
 const expectedX=item.originalRecord.eye[0]+(item.originalRecord.geometryFrame==='V33'?0:2.6837090326446678);
 assert(Math.abs(once.eye[0]-expectedX)<1e-9,'original camera receives exactly one appropriate A registration');
 const candidate={...item.originalRecord,...item.candidatePose,geometryFrame:'V33'};
 assert.deepEqual(plain(a.worldCamera(candidate,key)).eye,item.candidatePose.eye,'candidate eye is already V33');
 const ce=Math.cos(view.el),eye=[view.t[0]+Math.sin(view.yaw)*ce*view.dist,view.t[1]+Math.sin(view.el)*view.dist,view.t[2]+Math.cos(view.yaw)*ce*view.dist];
 eye.forEach((v,i)=>assert(Math.abs(v-item.candidatePose.eye[i])<1e-9,'dedicated preset keeps reviewed eye'));
}
for(const file of ['hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const valid=Object.values(context.hopePhotoFitPilots).filter(p=>p.reviewed===true).length;
const rejected=Object.entries(context.hopePhotoFitPilots).filter(([key,p])=>p.reviewed===true&&!context.hopeCameraFitBridge.registerReviewed({[key]:p})).map(([key])=>key);
assert.deepEqual(rejected,[],'every reviewed record registers individually');
assert.equal(context.hopeCameraFitBridge.registerReviewed(context.hopePhotoFitPilots),valid,'all archived-source reviewed records remain registrable after caption/identity changes');
// Exercise the actual photo-selection chain after clearing source/draft priority.
// The older V22 context must not replace this reviewed lens with its 66° preset.
a.v15Store.reset('p_0518_0063');a.v15Drafts.delete('p_0518_0063');
a.openCompare('p_0518_0063');
assert.equal(context.hopeCameraFitBridge.state().pose.fovDeg,65,'reviewed courtyard lens survives legacy photo-selection wrappers');
const pass5=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass5_20261116.json'),'utf8'));
const pass6=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass6_20261116.json'),'utf8'));
const pass7=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass7_20261116.json'),'utf8'));
const pass8=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass8_20261116.json'),'utf8'));
const pass9=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass9_20261117.json'),'utf8'));
const pass10=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass10_20261117.json'),'utf8'));
const pass11=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass11_20261117.json'),'utf8'));
const pass12=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass12_20261117.json'),'utf8'));
const pass14=JSON.parse(fs.readFileSync(path.join(__dirname,'photo_refinements_pass14_20261117.json'),'utf8'));
const latest={...pass5,...pass6,...pass7,...pass8,...pass9,...pass10,...pass11,...pass12,...pass14};
const rawRecords=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views;
for(const [key,item]of Object.entries(latest)){
 const raw=rawRecords.find(p=>p.photoKey===key);
 if(key==='p_0518_0069'){assert.equal(raw,undefined,'no personal saved calibration existed for recovered factory view');assert.deepEqual(item.originalRecord,evidence[key].originalRecord,'exact previously recovered factory record retained');}else assert.deepEqual(item.originalRecord,raw,'exact raw source camera retained: '+key);
 a.v15Store.reset(key);a.v15Drafts.delete(key);a.openCompare(key);
 const actual=plain(context.hopeCameraFitBridge.state().pose);
 item.candidatePose.eye.forEach((v,i)=>assert(Math.abs(actual.eye[i]-v)<1e-7,'registered latest eye survives real selection: '+key));
 assert(Math.abs(actual.fovDeg-item.candidatePose.fovDeg)<1e-7,'reviewed lens selected: '+key);
 assert(Math.abs(actual.rollDeg-item.candidatePose.rollDeg)<1e-7,'reviewed roll selected: '+key);
 for(const field of ['yaw','el','dist'])assert(Math.abs(actual[field]-item.candidatePose[field])<1e-7,'reviewed '+field+' selected: '+key);
}
// In both newly reviewed photos, the original can still be displayed, and an
// independently saved camera or unsaved draft must take precedence on re-entry.
const bridge=context.hopeCameraFitBridge,review=context.v21CameraReviewAPI;
const samePose=(actual,expected,key)=>{
 for(let i=0;i<3;i++)assert(Math.abs(actual.eye[i]-expected.eye[i])<1e-7,'eye '+i+': '+key);
 for(const field of ['yaw','el','dist','fovDeg','rollDeg'])assert(Math.abs(actual[field]-expected[field])<1e-7,field+': '+key);
};
for(const key of ['oct26_storage_tank','wa27_0025']){
 const item=pass14[key],original=item.originalRecord;
 assert.deepEqual(item.originalRecord,rawRecords.find(p=>p.photoKey===key),'original camera preserved exactly: '+key);
 a.v15Store.reset(key);a.v15Drafts.delete(key);a.openCompare(key);
 samePose(plain(bridge.state().pose),item.candidatePose,key+' suggested');
 review.showOriginal(key);samePose(plain(bridge.state().pose),original,key+' original');
 review.showSuggested(key);samePose(plain(bridge.state().pose),item.candidatePose,key+' suggested restored');
 const custom={...original,eye:original.eye.map((v,i)=>v+(i===0?.23:0)),notes:'Independent user camera for pass14 regression'};
 context.__pass14CustomJSON=JSON.stringify(custom);
 const stored=plain(vm.runInContext('__audit.v15Store.save(JSON.parse(__pass14CustomJSON))',context));
 a.openCompare('oct26_a_baby');a.openCompare(key);
 samePose(plain(bridge.state().pose),stored,key+' custom saved');
 assert(review.getStatus(key).userSavedHasPriority,'personal saved view takes priority: '+key);
 const draft={...stored,eye:stored.eye.map((v,i)=>v+(i===2?.31:0)),notes:'Unsaved user adjustment for pass14 regression'};
 a.openCompare('oct26_a_baby');a.v15Drafts.set(key,draft);a.openCompare(key);
 samePose(plain(bridge.state().pose),draft,key+' draft');
 assert(review.getStatus(key).hasDraft,'user draft takes priority: '+key);
 assert.deepEqual(plain(a.v15Store.getSaved(key)),stored,'draft did not overwrite personal saved camera: '+key);
 a.v15Drafts.delete(key);a.v15Store.reset(key);
}
assert.equal(state.defaults.p_0515_0052.entity,'kitchenForest');assert.equal(state.defaults.p_0515_0052.view,'v161KitchenCorner52');
assert.equal(state.catalog.find(p=>p.key==='p_0515_0052').entity,'kitchenForest');assert(state.meta.p_0515_0052.title.startsWith('Kitchen'));
assert(!state.aKeys.includes('p_0515_0052'),'kitchen corner never receives the Block A registration');
assert(rawRecords.find(p=>p.photoKey==='p_0515_0052').photoTitle.startsWith('Block B'),'original source title remains intact behind corrected display caption');
assert.equal(state.defaults.p_0515_0049.entity,'kitchenForest');assert.equal(state.defaults.p_0515_0049.view,'v162KitchenBoundary49');
assert.equal(state.catalog.find(p=>p.key==='p_0515_0049').entity,'kitchenForest');assert(state.meta.p_0515_0049.title.startsWith('Kitchen boundary'));
assert(!state.aKeys.includes('p_0515_0049'),'kitchen boundary never receives Block A registration');
assert(rawRecords.find(p=>p.photoKey==='p_0515_0049').photoTitle.startsWith('Block B'),'original source49 title is retained');
for(const key of ['nursery74','nursery76','nursery78']){
 assert.equal(state.defaults[key].entity,'blockA');assert.equal(state.defaults[key].view,'v155_A1_'+key);
 assert.equal(state.views[state.defaults[key].view].geometryFrame,'V33');
 assert(state.catalog.find(p=>p.key===key).description.includes('photo-informed, not surveyed'));
}
assert(!state.nurseryReviewNote.includes('adjacent bay'),'retired unsupported nursery outlier warning');
assert(state.nurseryReviewNote.includes('Baby Class / A1'),'unique source identity supersedes generic A2 inference');
assert.equal(state.defaults.wa27_0025.entity,'blockA');assert.equal(state.defaults.wa27_0025.view,'v155_A_office_garden');assert(state.aKeys.includes('wa27_0025'));assert.equal(state.views.v155_A_office_garden.geometryFrame,'V33');
const ledger=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/qa/photo-positioning-audit-81.json'),'utf8'));
const active=ledger.photos.filter(p=>p.active!==false),totals=Object.fromEntries(['good','needs_work','unverified'].map(s=>[s,active.filter(p=>p.status===s).length]));
assert.equal(active.length,78);assert.deepEqual(totals,ledger.counts);assert.equal(ledger.photos.find(row=>row.key==='p_0518_0040').status,'good','the corrected former kitchen entrance is confirmed');
assert.equal(ledger.confirmedGoodPercent,totals.good/active.length*100);
const woodlandButton=ids.get('relatedWoodlandPhoto');
const woodlandSelection=context.hopePhotoReview;
const woodlandTitles={
 p_0515_0025:'Block B through the planting · WA0025',
 p_0515_0029:'Classroom veranda through the trees · WA0029',
 p_0515_0071:'Gate and woodland from the forecourt · WA0071',
 p_0515_0075:'Woodland from the forecourt · WA0075'
};
const woodlandSaves=plain(a.v15Store.exportObject()).views;
for(const [photoKey,title] of Object.entries(woodlandTitles)){
 assert(woodlandSelection.select(photoKey));
 assert.equal(ids.get('compareImage').alt,title+' (genuine school reference)');
 assert.equal(state.meta[photoKey].title,title);
 assert.equal(state.catalog.find(photo=>photo.key===photoKey).title,title);
 assert(ids.get('v27PhotoSelect').options.find(option=>option.value===photoKey).textContent.includes(title));
}
assert.equal(state.defaults.p_0515_0025.entity,'blockB');
assert.equal(state.defaults.p_0515_0029.entity,'woods');
assert.equal(ledger.photos.find(row=>row.key==='p_0515_0025').status,'good');
assert.equal(ledger.photos.find(row=>row.key==='p_0515_0029').status,'unverified');
assert(!woodlandButton.hidden);
assert.equal(woodlandButton.textContent,'Same trees in WA0071');
woodlandButton.onclick();
assert.equal(context.hopeCameraFitBridge.state().photoKey,'p_0515_0071');
assert.equal(woodlandButton.textContent,'Same trees in WA0075');
woodlandButton.onclick();
assert.equal(context.hopeCameraFitBridge.state().photoKey,'p_0515_0075');
woodlandSelection.select('p_0515_0025');
assert(woodlandButton.hidden && woodlandButton.onclick===null);
assert.deepEqual(plain(a.v15Store.exportObject()).views,woodlandSaves);
const relatedSelect=ids.get('relatedViewsSelect'),relatedField=ids.get('relatedViewsField');
assert(!relatedField.hidden);
assert.equal(ids.get('relatedViewsLabel').textContent,'Compare woodland veranda views');
const entranceKeys=['p_0515_0039','p_0515_0043','p_0515_0058','p_0515_0071'];
const historicGate='streetViewGate2024',entranceOptions=[...entranceKeys,historicGate];
woodlandSelection.select(entranceKeys[0]);
assert.deepEqual(plain(relatedSelect.options.map(o=>o.value)),entranceOptions);
assert.equal(ids.get('relatedViewsLabel').textContent,'Compare entrance views');
for(const [language,property] of Object.entries({de:'hopeGermanLabels',fr:'hopeFrenchLabels',es:'hopeSpanishLabels'})){
 const catalogWindow={};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-'+language+'.js'),'utf8'),{window:catalogWindow});
 for(const option of relatedSelect.options){
  const translated=catalogWindow[property][option.textContent];
  assert(translated && translated!==option.textContent,language+' translation for '+option.textContent);
  if(option.value===historicGate)assert(translated.includes('2024'));
  else assert(translated.endsWith(' · WA'+option.value.slice(-4)),language+' keeps the original photo number');
 }
}
for(const key of entranceKeys.slice(1)){
 assert(!relatedField.hidden);
 relatedSelect.value=key;
 relatedSelect.onchange();
 assert.equal(context.hopeCameraFitBridge.state().photoKey,key);
 assert.equal(relatedSelect.value,key);
 assert(ids.get('compareImage').alt.includes(state.meta[key].title));
}
const gateInspector=context.v19PhotoInspectorAPI,selectedGate=context.hopeCameraFitBridge.state().photoKey;
const beforeInspection=plain(context.hopeCameraFitBridge.state().pose);
let pickerRefocused=false;relatedSelect.focus=()=>{pickerRefocused=true;};
relatedSelect.value=historicGate;relatedSelect.onchange();
assert(gateInspector.getState().open);
assert.equal(gateInspector.getState().key,historicGate);
assert.equal(ids.get('v19InspectImage').src,context.hopeEntranceGate.asset);
assert.equal(ids.get('v19InspectTitle').textContent,'Entrance gate · February 2024');
assert(ids.get('v19InspectCaption').textContent.includes('Google Street View'));
assert(!state.active.includes(historicGate)&&!state.archive.includes(historicGate));
assert.equal(relatedSelect.value,selectedGate);
gateInspector.setZoom(2);assert.equal(gateInspector.getState().zoom,2);
gateInspector.close();assert(pickerRefocused);
assert.equal(context.hopeCameraFitBridge.state().photoKey,selectedGate);
const afterInspection=plain(context.hopeCameraFitBridge.state().pose);
// Live captures timestamp each read. The geometry, lens, view state and stored records must survive inspection.
assert.deepEqual({...afterInspection,updatedAt:beforeInspection.updatedAt},beforeInspection);
assert.deepEqual(plain(a.v15Store.exportObject()).views,woodlandSaves);
woodlandButton.onclick();
assert.equal(context.hopeCameraFitBridge.state().photoKey,'p_0515_0075');
assert(!relatedField.hidden);
assert.equal(ids.get('relatedViewsLabel').textContent,'Compare woodland veranda views');
woodlandSelection.select('p_0515_0046');
assert(relatedField.hidden);
const compareGroups=[
 {first:'p_0518_0057',label:'Compare Block B views',originals:['p_0520_0063','p_0520_0081','p_0520_0061']},
 {first:'a',label:'Compare nursery views',originals:['p_0520_0090']}
];
const inspect=context.v19PhotoInspectorAPI;
for(const group of compareGroups){
 woodlandSelection.select(group.first);
 assert(!relatedField.hidden);
 assert.equal(ids.get('relatedViewsLabel').textContent,group.label);
 const keys=plain(relatedSelect.options.map(o=>o.value));
 const activeKeys=keys.filter(key=>state.active.includes(key));
 assert(activeKeys.length>1);
 const originalKeys=keys.filter(key=>state.archive.includes(key));
 assert.equal(activeKeys.length+originalKeys.length,keys.length);
 assert.deepEqual(originalKeys,group.originals);
 for(const key of activeKeys){
  relatedSelect.value=key;relatedSelect.onchange();
  assert.equal(context.hopeCameraFitBridge.state().photoKey,key);
  assert.equal(ids.get('relatedViewsLabel').textContent,group.label);
  assert.equal(relatedSelect.value,key);
  assert(ids.get('compareImage').alt.includes(state.meta[key].title));
 }
 const selectedBefore=context.hopeCameraFitBridge.state().photoKey;
 for(const key of originalKeys){
  relatedSelect.value=key;relatedSelect.onchange();
  assert(inspect.getState().open);
  assert.equal(inspect.getState().key,key);
  assert.equal(relatedSelect.value,selectedBefore);
  assert.equal(context.hopeCameraFitBridge.state().photoKey,selectedBefore);
  inspect.close();
 }
}
for(const [label,photoKeys] of [
 ['Compare kitchen garden fence views',['wa27_0020','wa27_0026','wa27_0027']],
 ['Compare woodland veranda views',['p_0515_0025','p_0515_0029','p_0515_0060','p_0515_0075']],
 ['Compare Block A and garden views',['wa27_0025','office','oct26_office_tank','wa27_0028','p_0518_0069','oct26_garden','wa27_0031']],
 ['Compare former kitchen views',['p_0518_0040','p_0518_0042','p_0518_0045','oct26_storage_wide','oct26_passage']]
]){
 woodlandSelection.select(photoKeys[0]);
 assert(!relatedField.hidden);
 assert.equal(ids.get('relatedViewsLabel').textContent,label);
 assert.deepEqual(plain(relatedSelect.options.map(o=>o.value)),photoKeys);
 for(const key of photoKeys.slice(1)){
  relatedSelect.value=key;
  relatedSelect.onchange();
  assert.equal(context.hopeCameraFitBridge.state().photoKey,key);
  assert.equal(ids.get('relatedViewsLabel').textContent,label);
  assert.equal(relatedSelect.value,key);
  assert(ids.get('compareImage').alt.includes(state.meta[key].title));
 }
}
woodlandSelection.select('p_0515_0043');
assert.deepEqual(plain(relatedSelect.options.map(o=>o.value)),entranceOptions);
assert.deepEqual(plain(a.v15Store.exportObject()).views,woodlandSaves);
console.log('PASS: source cameras preserved; all latest camera defaults survive real photo selection; personal saved/draft precedence and the active review ledger agree.');
`;
new Function('require','__dirname',harness+tests)(require,__dirname);
