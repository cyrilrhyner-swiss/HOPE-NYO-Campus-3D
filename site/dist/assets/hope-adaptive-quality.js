/* Adaptive rendering uses measured JavaScript draw cost, not a claimed GPU FPS. */
(function(root){'use strict';
const modes=['auto','low','balanced','high'];
function createController(onChange,options={}){
 let mode='auto',quality=modes.slice(1).includes(options.initialQuality)?options.initialQuality:options.backend==='Canvas2D'?'low':'balanced',lastAt=null,slow=0,fast=0,fastSince=0,lastChange=-Infinity,visible=true;
 const clear=()=>{lastAt=null;slow=0;fast=0;fastSince=0;};
 function select(value,now=0){if(!modes.includes(value))return false;mode=value;clear();lastChange=now;const next=value==='auto'?(options.backend==='Canvas2D'?'low':'balanced'):value;if(next!==quality){quality=next;onChange(next);}return true;}
 function sample(ms,now){
  if(!visible||mode!=='auto'||!Number.isFinite(ms)||ms<0||ms>10000||!Number.isFinite(now))return null;
  // Rest and background pauses are not slow frames. Accumulate only a continuous
  // sequence of actual draws; no timer or requestAnimationFrame runs at rest.
  if(lastAt===null||now-lastAt>1500||now<=lastAt){clear();lastAt=now;return null;}
  lastAt=now;if(now-lastChange<8000)return null;
  const expensive=quality==='high'?ms>28:ms>45;
  slow=expensive?slow+1:Math.max(0,slow-2);
  if(ms<12){if(!fast)fastSince=now;fast++;}else{fast=0;fastSince=0;}
  let next=null;
  if(slow>=12&&quality!=='low')next=quality==='high'?'balanced':'low';
  // Auto never promotes to High and never promotes the software renderer: its
  // geometry traversal dominates drawing even when the raster is smaller.
  if(quality==='low'&&options.backend!=='Canvas2D'&&fast>=90&&now-fastSince>=12000)next='balanced';
  if(next){quality=next;lastChange=now;clear();onChange(next);return next;}return null;
 }
 return {select,sample,setVisible(value){visible=!!value;clear();},get:()=>({mode,quality,visible,slowSamples:slow,fastSamples:fast})};
}
root.HopeAdaptiveQualityMath={createController,modes};
if(!root.document||!root.hopeRenderQuality)return;
const doc=root.document,el=id=>doc.getElementById(id),originalSelect=el('v8Quality'),left=doc.querySelector('.panel.left'),storageKey='hope.rendering.preference.v1';
let pending=false,applying=false;
const controller=createController(scheduleApply,{backend:root.hopeRenderStats?.backend,initialQuality:root.hopeRenderStats?.quality});
function scheduleApply(){if(pending)return;pending=true;const defer=root.queueMicrotask||((fn)=>root.setTimeout(fn,0));defer(()=>{pending=false;apply();});}
function label(mode){return {low:'Fast',high:'Full quality',auto:'Automatic',balanced:'Balanced'}[mode];}
function sync(){const s=controller.get();for(const node of [originalSelect,el('hopeQualityMode'),el('hopeHeaderQuality'),el('hopeSimpleQuality')])if(node)node.value=s.mode;const note=el('hopeQualityStatus');if(note)note.textContent=s.mode==='auto'?`Automatic · ${label(s.quality)}`:`${label(s.quality)} · fixed`;const old=el('v58HighQuality');if(old){old.setAttribute('aria-pressed',String(s.mode==='high'));old.textContent=`Visual quality: ${s.mode==='auto'?'Automatic · ':''}${label(s.quality)}`;}const inspectNote=el('v8QualityNote');if(inspectNote)inspectNote.textContent=s.mode==='auto'?'Adapts during navigation and playback.':'Your chosen quality stays fixed.';}
function apply(explicit=false){if(applying)return;applying=true;try{const s=controller.get(),stats=root.hopeRenderStats;if((explicit||!stats?.starting)&&(stats?.quality!==s.quality||stats?.detailError))root.hopeRenderQuality(s.quality);sync();}finally{applying=false;}}
function choose(value){if(!controller.select(value,root.performance?.now?.()||0))return false;root.hopeRenderPreference=value;try{root.localStorage?.setItem(storageKey,value);}catch(e){}apply(true);return true;}
if(originalSelect){if(!Array.from(originalSelect.options).some(o=>o.value==='auto')){const option=doc.createElement('option');option.value='auto';option.textContent='Automatic';originalSelect.insertBefore(option,originalSelect.firstChild);}for(const option of originalSelect.options)option.textContent=label(option.value);originalSelect.addEventListener('change',()=>choose(originalSelect.value));}
if(left&&!el('hopeQualityMode')){
 const row=doc.createElement('div');row.className='hope-quality-control';const text=doc.createElement('label');text.htmlFor='hopeQualityMode';text.textContent='Visual quality';const select=doc.createElement('select');select.id='hopeQualityMode';for(const mode of modes){const option=doc.createElement('option');option.value=mode;option.textContent=mode==='auto'?'Automatic':label(mode);select.appendChild(option);}select.addEventListener('change',()=>choose(select.value));row.appendChild(text);row.appendChild(select);const note=doc.createElement('p');note.id='hopeQualityStatus';note.className='hope-quality-status';const prior=el('v58HighQuality');if(prior){prior.before(row);prior.before(note);prior.hidden=true;const heading=row.previousElementSibling;if(heading?.classList.contains('small-title')&&(root.hopeLanguage?.sourceText(heading)??heading.textContent)==='VISUAL QUALITY')heading.hidden=true;}else{left.appendChild(row);left.appendChild(note);}
 // Move existing nodes, preserving their event listeners, values and IDs.
 // Everyday views and navigation remain visible; specialist views stay a click away.
 const advanced=doc.createElement('details');advanced.id='hopeExploreAdvanced';advanced.className='hope-explore-advanced';const summary=doc.createElement('summary');summary.textContent='More views & display options';advanced.appendChild(summary);const specialist=doc.createElement('div');specialist.className='hope-detail-views';const basic=new Set(['overview','extension','courtyard','plan','photoRegistered']);for(const button of Array.from(left.querySelectorAll('.views [data-camera]')))if(!basic.has(button.dataset.camera))specialist.appendChild(button);if(specialist.childElementCount)advanced.appendChild(specialist);const review=left.querySelector('.v11-review');if(review)advanced.appendChild(review);const tree=el('treeShowAll')?.closest('[role="group"]');if(tree&&left.contains(tree)){const heading=tree.previousElementSibling;if(heading?.classList.contains('small-title'))advanced.appendChild(heading);advanced.appendChild(tree);}const before=el('navBar');if(before&&before.parentElement===left)left.insertBefore(advanced,before);else left.appendChild(advanced);
}
// Prefer the Fast preset on constrained connections unless the visitor explicitly saved another choice.
const connection=root.navigator?.connection||root.navigator?.mozConnection||root.navigator?.webkitConnection;
const lowDataConnection=!!(connection&&(connection.saveData||['slow-2g','2g','3g'].includes(connection.effectiveType)));
let preference=lowDataConnection?'low':root.hopeRenderPreference||'low';
try{const stored=root.localStorage?.getItem(storageKey);if(modes.includes(stored))preference=stored;}catch(e){}
controller.select(preference,root.performance?.now?.()||0);apply();
doc.addEventListener('visibilitychange',()=>controller.setVisible(!doc.hidden));controller.setVisible(!doc.hidden);
root.hopeAdaptiveQuality={choose,get:controller.get,recordFrame(ms,now){if(!applying)controller.sample(ms,now);}};
})(typeof window!=='undefined'?window:globalThis);
