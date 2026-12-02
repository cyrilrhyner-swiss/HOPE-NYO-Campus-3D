/* A short, manually paced campus visit. Keeps the previous project/view on Close. */
(function (root) {
 'use strict';
 if (root.HOPEGuidedVisit) return;
 const doc = root.document;
 if (!doc) return;
 const stops = Object.freeze([
  { id:'campus', title:'The existing school', project:'existing', view:'overview', context:'Existing school', text:'The nursery and primary classrooms face a shared courtyard, with kitchens, toilets and gardens around them.' },
  { id:'classroom', title:'Inside a classroom', project:'existing', view:'nurseryInside', context:'Existing school', text:'Look around the nursery classroom to see the teaching area, furniture and openings in their modelled setting.' },
  { id:'extension', title:'Three additional classrooms', project:'B', view:'extension', context:'HOPE classroom extension', text:'The proposed classroom block adds three rooms and a covered veranda beside the existing school.' },
  { id:'rainwater', title:'Collecting rainwater', project:'B', view:'tank', context:'HOPE classroom extension', text:'Roofs, gutters and pipes connect with the campus rainwater tanks; the model illustrates the proposed routes.' },
  { id:'garden', title:'Football in the garden', outdoor:'pitch', context:'TC LDT Rwanda extension idea', text:'A proposed 40 × 20 m football pitch sits in the rear garden, separate from the forest learning area.' },
  { id:'forest', title:'Learning among the trees', outdoor:'forest', context:'TC LDT Rwanda extension idea', text:'Small growing beds, birdhouses, a worm farm and a learning table introduce children to agriculture and nature.' }
 ]);
 let active=false,index=0,prior=null,busy=false,returnFocus=null;
 const listeners=new Set();
 const copy=value=>JSON.parse(JSON.stringify(value));
 const el=id=>doc.getElementById(id);
 const navigation=()=>root.hopeCampusNavigation;
 const get=()=>({active,index,total:stops.length,stop:stops[index].id});
 function notify(){const state=get();for(const fn of listeners)fn(state);root.dispatchEvent(new root.CustomEvent('hope:tour-change',{detail:state}));return state;}
 function capture(){if(root.hopeSchoolTour&&root.hopeSchoolTourScene)return {campus:root.hopeSchoolTourScene.capture()};return navigation()?.capture?.() || {view:copy(root.hopeViewBridge.capture()),rootClass:el('main')?.className,workspace:el('main')?.dataset.panel};}
 function restore(snapshot){
  if(snapshot.campus&&root.hopeSchoolTourScene)return root.hopeSchoolTourScene.restore(snapshot.campus);
  if(navigation()?.restore)return navigation().restore(snapshot);
  root.hopeViewBridge.apply(snapshot.view);
  if(el('main')&&snapshot.rootClass!==undefined)el('main').className=snapshot.rootClass;
  if(el('main')&&snapshot.workspace!==undefined)el('main').dataset.panel=snapshot.workspace;
 }
 function chooseView(key){
  if(navigation()?.view)return navigation().view(key);
  const button=doc.querySelector('[data-camera="'+key+'"]');
  if(button){button.click();return;}
  const selector=el('v11CorrectionView');
  if(selector&&[...selector.options].some(o=>o.value===key)){selector.value=key;el('v11ShowCorrection')?.click();return;}
  throw Error('This tour view is not available yet.');
 }
 function paint(){
  const stop=stops[index],card=el('hopeGuidedVisit');if(!card)return;
  card.hidden=!active;
  doc.body.classList.toggle('hope-guided-visit',active);
  el('hopeVisitCount').textContent='Stop '+(index+1)+' of '+stops.length+' · '+stop.context;
  el('hopeVisitTitle').textContent=stop.title;
  el('hopeVisitText').textContent=stop.text;
  el('hopeVisitFunding').hidden=!stop.outdoor;
  el('hopeVisitBack').disabled=index===0;
  el('hopeVisitNext').textContent=index===stops.length-1?'Finish visit':'Next stop →';
  el('hopeVisitProgress').value=index+1;
  const legacy=el('tourPlay');if(legacy){legacy.textContent=active?'■ End school visit':'▷ Start school visit';legacy.setAttribute('aria-expanded',String(active));}
 }
 function go(next){
  if(!active)return start(next);
  const n=typeof next==='string'?stops.findIndex(s=>s.id===next):Number(next);
  if(!Number.isInteger(n)||n<0||n>=stops.length)return get();
  busy=true;
  try{
   const stop=stops[n];
   if(stop.outdoor){root.hopeTDOutdoor.open(stop.outdoor);}
   else{
    if(root.hopeTDOutdoor?.get().enabled)root.hopeTDOutdoor.close();
    if(navigation()?.project)navigation().project(stop.project);
    else root.hopePlanningOptions.setOption(stop.project);
    chooseView(stop.view);
   }
   index=n;el('hopeVisitError').hidden=true;paint();return notify();
  }catch(error){
   el('hopeVisitError').textContent='This view could not be opened. Close the visit and try again.';el('hopeVisitError').hidden=false;
   paint();return notify();
  }finally{busy=false;}
 }
 function start(at=0){
  if(active)return go(at);
  if(!root.hopeViewBridge||!root.hopeTDOutdoor)return get();
  root.hopeSchoolTour?.stop();
  navigation()?.stopLegacyTour?.();
  returnFocus=doc.activeElement;
  const td={...root.hopeTDOutdoor.get()},snapshot=capture();
  // Opening the final stops must not replace a previously open proposal's
  // original campus snapshot with a tour snapshot.
  if(td.enabled)root.hopeTDOutdoor.close();
  prior={snapshot,td,base:td.enabled?capture():snapshot};
  active=true;index=0;
  const result=go(at);
  el('hopeGuidedVisit').focus({preventScroll:true});
  return result;
 }
 function stop(options={}){
  if(!active)return get();
  const shouldRestore=options.restore!==false,saved=prior;
  active=false;prior=null;busy=true;
  try{
   if(shouldRestore&&saved){
    if(root.hopeTDOutdoor.get().enabled)root.hopeTDOutdoor.close();
    restore(saved.base);
    if(saved.td.enabled){
     root.hopeTDOutdoor.open(saved.td.mode);
     restore(saved.snapshot);
     root.hopeTDOutdoor.clean(saved.td.clean);
    }
   }
  }finally{
   busy=false;paint();notify();
   if(shouldRestore&&returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus({preventScroll:true});
   returnFocus=null;
  }
  return get();
 }
 function next(){return index===stops.length-1?stop():go(index+1);}
 function previous(){return go(Math.max(0,index-1));}
 function install(){
  const host=el('main');if(!host)return;
  const card=doc.createElement('section');card.id='hopeGuidedVisit';card.hidden=true;card.tabIndex=-1;
  card.setAttribute('role','region');card.setAttribute('aria-label','Guided school visit');
  card.innerHTML='<div class="hope-visit-heading"><div aria-live="polite" aria-atomic="true"><small id="hopeVisitCount"></small><h2 id="hopeVisitTitle"></h2></div><button type="button" id="hopeVisitClose" aria-label="Close guided visit">×</button></div><p id="hopeVisitText"></p><p id="hopeVisitFunding" hidden><strong>TC LDT Rwanda extension idea.</strong> HOPE will not finance these additions.</p><p id="hopeVisitError" role="status" hidden></p><progress id="hopeVisitProgress" max="6" value="1" aria-label="Visit progress"></progress><div class="hope-visit-actions"><button type="button" id="hopeVisitBack">← Back</button><button type="button" id="hopeVisitNext">Next stop →</button></div>';
  host.appendChild(card);
  el('hopeVisitClose').addEventListener('click',()=>stop());el('hopeVisitBack').addEventListener('click',previous);el('hopeVisitNext').addEventListener('click',next);
  card.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();event.stopPropagation();event.key==='ArrowRight'?next():previous();}});
  doc.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopPropagation();stop();}},true);
  // Replace the old walking-tour handler without deleting its implementation.
  doc.addEventListener('click',event=>{
   const node=event.target.closest?.('button, [data-camera], [data-stage], [data-workspace]');if(!node)return;
   if(node.id==='tourPlay'){event.preventDefault();event.stopImmediatePropagation();active?stop():start();return;}
   if(!active||busy||node.closest('#hopeGuidedVisit'))return;
   if(node.matches('[data-camera],[data-stage],[data-workspace],[data-nav]')||/^(resetView|planView|focusExtension|showCurrent|showWith|compareTool|v8Photos|v11ShowCorrection|hope.*(?:Button|Tile))$/.test(node.id))stop({restore:false});
  },true);
  paint();
 }
 root.HOPEGuidedVisit=Object.freeze({start,stop,go,next,previous,get,stops:()=>stops.map(s=>({...s})),subscribe(fn){if(typeof fn!=='function')return()=>{};listeners.add(fn);return()=>listeners.delete(fn);}});
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',install,{once:true});else install();
})(typeof window!=='undefined'?window:globalThis);
