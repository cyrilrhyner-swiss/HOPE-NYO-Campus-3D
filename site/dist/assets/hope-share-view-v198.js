/* Explicit, allow-listed view links. Notes, identities and saved camera records never enter URLs. */
(function(root){'use strict';
 const MAX=10000,clone=x=>JSON.parse(JSON.stringify(x));
 const schemas={
  evacuation:{scope:['all','existing','proposal','A','B'],count:[1,100],exits:['both','rear','courtyard'],extras:'bool',speed:[1,16]},
  living:{scenario:['current','expanded','event','custom'],zone:['campus','courtyard','blockA','blockB'],pupils:[0,300],visitors:'bool',density:['normal','reduced'],activity:['gathering','break','lesson','lunch'],speed:[1,4]},
  airflow:{room:[0,8],occupants:[0,100],activity:['class','sport','custom'],generation:[0,1],outdoor:[250,1500],initial:[250,10000],duration:[10,240],ventMode:['openings','manual'],ach:[0,100],weather:['calm','typical','breezy'],wind:['across','along'],direction:['forward','reverse'],speed:[1,1200],particles:'bool',cutaway:'bool'},
  construction:{progress:[0,100],cutaway:'bool',speed:[.5,2]},
  support:{topic:['classrooms','furniture','services'],item:['desks','teacher','boards','shelves'],count:[0,3],cutaway:'bool',basis:['unit','classroom','selection'],service:['gutters','downpipe','electrical','lightning','handwash']},
  sun:{minutes:[0,1440],speed:[1,60],enabled:'bool',shadows:'bool'},
  rain:{amount:[0,50],split:[0,100],variant:['existing','A','B']},
  light:{target:['all','new','A','B','other'],layout:['design','custom'],boards:'bool',veranda:'bool',mode:['normal','dim','dark'],lumens:[400,4000],dimmer:[0,1],count:[2,6]}
 };
 // Stable public room-door IDs only. Campus gate/access covers and arbitrary
 // object keys are deliberately excluded from shared lighting comparisons.
 const lightDoorSchema=Object.fromEntries([
  ...['A','B'].flatMap(block=>['front','rear'].flatMap(side=>Array.from({length:3},(_,i)=>block+'-'+side+'-'+i))),
  'teacher-A','teacher-B',...Array.from({length:6},(_,i)=>'proposal-'+i),
  'kitchen-double-L','kitchen-double-R','kitchen-west','storage-front','storage-rear-0','storage-rear-1',
  't01-D80','t01-D83','t01-D86','t01-wide','t01-rear',
  ...['FRONT','REAR'].flatMap(side=>Array.from({length:4},(_,i)=>'t02-'+side+'-'+i)),'t02-end'
 ].map(key=>[key,'bool']));
 function fields(input,schema){const out={};if(!input||typeof input!=='object'||Array.isArray(input))return out;for(const [k,rule]of Object.entries(schema)){const v=input[k];if(rule==='bool'){if(typeof v==='boolean')out[k]=v;}else if(typeof rule[0]==='number'){if(typeof v==='number'&&Number.isFinite(v)&&v>=rule[0]&&v<=rule[1])out[k]=Math.round(v*1e6)/1e6;}else if(rule.includes(v))out[k]=v;}return out;}
 function sanitize(input){
  if(!input||input.version!==1)throw Error('This view link is not supported.');
  const out={version:1},v=input.view;
  if(!v||!Array.isArray(v.eye)||v.eye.length!==3||!v.eye.every(n=>Number.isFinite(n)&&Math.abs(n)<=1000))throw Error('This view has an invalid camera.');
  const pose=fields(v,{yaw:[-100,100],el:[-1.57,1.57],dist:[.12,1500],fovDeg:[10,140],rollDeg:[-180,180]});
  if(Object.keys(pose).length!==5)throw Error('This view has an invalid camera.');
  out.view={...pose,eye:v.eye.map(n=>Math.round(n*1e6)/1e6),layers:fields(v.layers,Object.fromEntries(['existing','proposed','roof','roofA','roofB','roofNew','trees','photo','furniture','tanks','cad','xray'].map(k=>[k,'bool'])))};
  if(['existing','B'].includes(v.plan))out.view.plan=v.plan;
  if(typeof v.photo==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v.photo))out.view.photo=v.photo;
  out.view.section=fields(v.section,{enabled:'bool',axis:['x','y','z'],value:[-100,200],reverse:'bool',includeSite:'bool'});
  if(typeof v.overlay==='boolean')out.view.overlay=v.overlay;
  if(Number.isFinite(v.opacity))out.view.opacity=Math.max(0,Math.min(100,v.opacity));
  const sim=input.simulation;
  if(sim?.type==='performance'){
   const settings=root.hopeBuildingPerformance?.validateState?.(sim.settings);
   if(!settings)throw Error('This building study has invalid settings.');
   out.simulation={type:'performance',settings};
  }
  else if(sim&&Object.hasOwn(schemas,sim.type)){
   const settings=fields(sim.settings,schemas[sim.type]),src=sim.settings||{};
   if(sim.type==='airflow')for(const [key,n]of [['windows',4],['doors',2]])if(Array.isArray(src[key])&&src[key].length===n&&src[key].every(x=>typeof x==='boolean'))settings[key]=[...src[key]];
   if(sim.type==='evacuation'&&src.roomCounts&&typeof src.roomCounts==='object'){settings.roomCounts={};for(const [key,n]of Object.entries(src.roomCounts).slice(0,12))if(/^[A-Za-z0-9 -]{1,30}$/.test(key)&&Number.isInteger(n)&&n>=1&&n<=100)settings.roomCounts[key]=n;}
   if(sim.type==='rain'&&src.storage&&typeof src.storage==='object'){
    settings.storage=fields(src.storage,{runoff:[0,1],hours:[.1,168],dailyUse:[0,150000]});
    for(const [key,range] of [['initial',[0,100]],['capacities',[100,100000]]])settings.storage[key]=fields(src.storage[key],{RT01:range,RT02:range,RT03:range});
    if(src.storage.dailyByTank&&typeof src.storage.dailyByTank==='object')settings.storage.dailyByTank=fields(src.storage.dailyByTank,{RT01:[0,50000],RT02:[0,50000],RT03:[0,50000]});
    if(Array.isArray(src.storage.rainDays)&&src.storage.rainDays.length===7&&src.storage.rainDays.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=250))settings.storage.rainDays=src.storage.rainDays.map(n=>Math.round(n*1e6)/1e6);
   }
   if(sim.type==='light'&&src.count!==undefined&&![2,4,6].includes(src.count))delete settings.count;
   if(sim.type==='light'&&Array.isArray(src.roomLights)&&src.roomLights.length===15&&src.roomLights.every(v=>typeof v==='boolean'))settings.roomLights=[...src.roomLights];
   if(sim.type==='light'&&src.doorStates&&typeof src.doorStates==='object'&&!Array.isArray(src.doorStates))settings.doorStates=fields(src.doorStates,lightDoorSchema);
   if(sim.type==='sun'&&typeof src.date==='string'&&/^20\d\d-\d\d-\d\d$/.test(src.date))settings.date=src.date;
   out.simulation={type:sim.type,settings};
   if(sim.type==='airflow' && sim.lesson!==undefined){
    // The airflow module owns the schema for the lesson. Only its numeric
    // schedule and simulator settings belong in a shared view.
    if(!root.HopeCO2Math?.normalizeLesson)throw Error('The airflow lesson could not be loaded.');
    const lesson=root.HopeCO2Math.normalizeLesson(sim.lesson);
    if(!lesson)throw Error('This classroom lesson has invalid settings.');
    out.simulation.lesson=lesson;
   }
  }
  return out;
 }
 function encode(input){const json=JSON.stringify(sanitize(input));if(json.length>MAX)throw Error('This view is too large to share.');return root.btoa(json).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
 function decode(hash){const data=String(hash).replace(/^#hope=/,'');if(!data||data.length>MAX*1.4||!/^[\w-]+$/.test(data))throw Error('This view link is incomplete.');try{return sanitize(JSON.parse(root.atob(data.replace(/-/g,'+').replace(/_/g,'/'))));}catch(e){throw Error('This view link is invalid or uses an unsupported version.');}}
 root.HopeShareViewMath={sanitize,encode,decode};
 if(!root.document||!root.hopeViewBridge)return;
 const doc=root.document,el=id=>doc.getElementById(id),apis={evacuation:'hopeEvacuation',living:'hopeLivingSchool',airflow:'hopeAirflowCO2',construction:'hopeConstructionControls',support:'hopeSupportSchool',sun:'hopeSunSimulation'};
 function simState(){
  const study=root.hopeBuildingPerformance?.get?.();
  if(study?.open)return {type:'performance',settings:study.state};
  for(const type of ['evacuation','living','airflow','construction','support']){const api=root[apis[type]],s=api?.get?.();if(!s?.open)continue;let settings=api.getSettings?.();if(!settings){const scene=type==='construction'?root.hopeConstructionTimeline:root.hopeSupportScene;settings={...(scene?.get?.()||{}),...(type==='construction'?{speed:s.speed}:{})};}const lesson=type==='airflow' && api.getLesson?.();
   return lesson?{type,settings,lesson}:{type,settings};}
  if(el('hopeSunPanel')&&!el('hopeSunPanel').hidden)return {type:'sun',settings:root.hopeSunSimulation.get()};
  if(el('hopeRainPanel')&&!el('hopeRainPanel').hidden)return {type:'rain',settings:root.HopeRainUI.getSettings?.()||{}};
  if(el('hopeLightPanel')&&!el('hopeLightPanel').hidden){const l=root.hopeVisualLight.get();return {type:'light',settings:{mode:l.mode,...l.settings,roomLights:l.roomLights.map(Boolean),target:root.hopeLightQuickControls?.get?.().target||el('hopeLightTarget')?.value,doorStates:root.hopeDoorControls?.getState?.()}};}
 }
 function capture(){return sanitize({version:1,view:root.hopeViewBridge.capture(),simulation:simState()});}
 function change(id,value,event='change'){const node=el(id);if(!node)return;typeof value==='boolean'?node.checked=value:node.value=String(value);node.dispatchEvent(new root.Event(event,{bubbles:true}));}
 function apply(input){
  const value=sanitize(input),sim=value.simulation;
  for(const name of Object.values(apis))root[name]?.close?.();
  root.hopeBuildingPerformance?.close?.();
  root.hopeSimulationToolbar?.close?.();
  if(sim){const api=root[apis[sim.type]],s=sim.settings;
   if(sim.type==='performance'){
    if(!root.hopeBuildingPerformance.applyState(s))throw Error('This building study could not be restored.');
    root.hopeBuildingPerformance.open(s.topic);
   }
   else if(sim.type==='airflow' && sim.lesson){
    api.open();
    if(!api.applyLesson(sim.lesson))throw Error('This classroom lesson could not be restored.');
   }
   else if(api?.applySettings){api.open();const merged={...api.getSettings(),...s};if(sim.type==='living'&&s.scenario===undefined)merged.scenario='custom';const accepted=api.applySettings(merged);if(accepted===false)throw Error('This simulation setup could not be restored.');}
   else if(sim.type==='construction'){api.open();api.pause();if(s.progress!==undefined)root.hopeConstructionTimeline.setProgress(s.progress);if(s.cutaway!==undefined)root.hopeConstructionTimeline.setCutaway(s.cutaway);if(s.speed!==undefined)change('hopeConstructionSpeed',s.speed);}
   else if(sim.type==='support'){api.open();if(s.topic)el('hopeSupportPanel').querySelector('[data-support-topic="'+s.topic+'"]')?.click();if(s.item)el('hopeSupportPanel').querySelector('[data-support-item="'+s.item+'"]')?.click();if(s.count!==undefined)change('hopeSupportCount',s.count,'input');if(s.cutaway!==undefined)change('hopeSupportCutaway',s.cutaway);}
   else if(sim.type==='sun'){api.open();api.pause();api.set(s);if(el('hopeSolarControls'))el('hopeSolarControls').open=true;el('hopeSolarTile')?.setAttribute('aria-expanded','true');}
   else if(sim.type==='rain'){el('hopeRainButton')?.click();root.HopeRainUI.applySettings?.(s);}
   else if(sim.type==='light'){
    el('hopeLightButton')?.click();if(s.mode)root.hopeVisualLight.set(s.mode);root.hopeVisualLight.setSettings({...s,layout:s.layout||'custom'});if(s.roomLights)s.roomLights.forEach((on,i)=>root.hopeVisualLight.setPower(on,[i]));
    // Initial #hope links run before the deferred quick-control module. Use
    // the original target handler until its convenience API is available.
    if(s.target!==undefined){if(root.hopeLightQuickControls?.setTarget)root.hopeLightQuickControls.setTarget(s.target);else change('hopeLightTarget',s.target);}
    if(s.doorStates)root.hopeDoorControls?.setStates?.(s.doorStates);
    root.hopeLightQuickControls?.refresh?.();
   }
  }
  root.hopeViewBridge.apply(value.view);return value;
 }
 const button=doc.createElement('button');button.id='hopeShareView';button.className='icon-btn';button.type='button';button.textContent='↗ Share view';button.title='Copy this camera and simulation setup';button.setAttribute('aria-label','Share this view');doc.querySelector('.header-right')?.prepend(button);
 const box=doc.createElement('section');box.id='hopeSharePanel';box.hidden=true;box.setAttribute('aria-label','Share this view');box.innerHTML='<div><strong>Share this view</strong><button type="button" data-share-close aria-label="Close share view">×</button></div><p>The link opens this camera and simulation setup, paused. Photo notes and supporter names stay on your device.</p><label>View link<input readonly aria-label="View link"></label><p role="status"></p><button type="button" data-copy>Copy link</button>';doc.body.appendChild(box);
 const style=doc.createElement('style');style.textContent='#hopeSharePanel{position:fixed;right:14px;top:70px;width:min(340px,calc(100vw - 28px));box-sizing:border-box;z-index:180;padding:18px;background:#fbfdf8;color:#204a3d;border:1px solid #a8c5b3;border-radius:16px;box-shadow:0 12px 40px #17372b40;font:16px/1.5 system-ui}#hopeSharePanel[hidden]{display:none}#hopeSharePanel>div{display:flex;justify-content:space-between;align-items:center}#hopeSharePanel button{min-height:44px;border:1px solid #a8c5b3;border-radius:8px;background:#edf4ec;color:#204a3d;padding:8px 12px}#hopeSharePanel input{display:block;width:100%;box-sizing:border-box;padding:10px;margin:6px 0;border:1px solid #a8c5b3;border-radius:8px}#hopeSharePanel [data-copy]{width:100%;background:#205e49;color:white}#hopeSharePanel [role=status]{font-size:14px}@media(max-width:700px){#hopeShareView{font-size:0;min-width:36px}#hopeShareView::after{content:"↗";font-size:17px}}';doc.head.appendChild(style);
 const input=box.querySelector('input'),status=box.querySelector('[role=status]');
 function link(payload=capture()){if(!/^https?:$/.test(root.location.protocol))throw Error('Open the hosted campus to create a shareable link.');const language=root.hopeLanguage?.get();const query=['de','en','fr','es'].includes(language)?'?lang='+language:'';return root.location.origin+root.location.pathname+query+'#hope='+encode(payload);}
 function open(payload){box.hidden=false;try{input.value=link(payload);status.textContent='Anyone with access to the campus can open this view.';}catch(e){input.value='';status.textContent=e.message;}input.focus();input.select();}
 button.addEventListener('click',()=>{if(!box.hidden){box.hidden=true;return;}open();});
 root.hopeLanguage?.subscribe?.(()=>{if(!box.hidden&&input.value&&root.hopeLanguage.linkForLanguage)input.value=root.hopeLanguage.linkForLanguage(input.value);});
 box.querySelector('div button').addEventListener('click',()=>{box.hidden=true;(el('hopeSimpleShare')||button).focus();});
 box.querySelector('[data-copy]').addEventListener('click',async()=>{if(!input.value)return;try{await root.navigator.clipboard.writeText(input.value);status.textContent='View link copied.';}catch(e){input.focus();input.select();status.textContent='Copy the selected link with Ctrl+C or your device’s Copy command.';}});
 if(typeof root.navigator?.share==='function'){
  const nativeShare=doc.createElement('button');
  nativeShare.type='button';nativeShare.textContent='Share with another app';
  nativeShare.style.width='100%';nativeShare.style.marginTop='8px';
  box.appendChild(nativeShare);
  nativeShare.addEventListener('click',async()=>{
   if(!input.value)return;
   try{await root.navigator.share({title:'HOPE · NYO School',url:input.value});}
   catch(error){if(error.name!=='AbortError')status.textContent='Use Copy link to share this view.';}
  });
 }
 for(const kind of ['keydown','keyup'])box.addEventListener(kind,e=>{e.stopPropagation();if(e.key==='Escape'){box.hidden=true;(el('hopeSimpleShare')||button).focus();}});
 function fromHash(){if(!String(root.location.hash||'').startsWith('#hope='))return;try{apply(decode(root.location.hash));}catch(e){box.hidden=false;status.textContent=e.message;}}
 root.addEventListener('hashchange',fromHash);root.hopeShareView={capture,apply,link,open};fromHash();
})(typeof window!=='undefined'?window:globalThis);
