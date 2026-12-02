/* Load optional photo/simulation tools only after intent. Authored scene geometry
   stays in the initial load; loaded scripts keep their original dependency order. */
(function(root){'use strict';
 const doc=root.document;if(!doc||root.hopeProgressiveLoading)return;
 const el=id=>doc.getElementById(id);
 // Route Escape before individual simulator hotkeys. The phone workspace
 // handles an open camera menu or share dialog before closing its simulation.
 root.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(doc.body?.classList?.contains('hopePhoneSim')){
   if(!root.dispatchEvent(new Event('hope:phone-escape',{cancelable:true}))){
    event.preventDefault();event.stopImmediatePropagation();
   }
   return;
  }
  const tour=root.hopeSchoolTour;
  if(!tour?.get().simulation||[...doc.querySelectorAll('[aria-modal="true"]:not([hidden])')].some(dialog=>dialog.getClientRects().length))return;
  event.preventDefault();event.stopImmediatePropagation();
  tour.returnToTour();
 },true);
 let ready=false,intent=0,lastAction=null,box=null,showing=0,finishDom;
 const domReady=new Promise(resolve=>{finishDom=resolve;});
 const loaded=new Set(),pending=new Map(),hints=new Map(),jobs=new Set();
 let wantsDetail=false;
 const triggers='[data-panel="photos"],#hopeSimpleShare,#hopeShareView,[data-action="advanced:inspect"],[data-action="advanced:export"],#v8Photos,#compareTool,#learnPhotos,#v28AllPhotos,#v29ArchivePhotos,#openSources,#hopeRainButton,#hopeLightButton,#hopeSunButton,#hopeProjectBackupDownload,#hopeProjectBackupChoose';
 function cancelPending(){
  intent++;lastAction=null;
  if(box)box.hidden=true;
 }
 function show(label,failed=false){
  if(!box){box=doc.createElement('section');box.id='hopeFeatureStatus';box.setAttribute('role','status');box.setAttribute('aria-live','polite');box.innerHTML='<strong id="hopeFeatureMessage"></strong><progress id="hopeFeatureProgress" aria-label="Loading optional tools"></progress><button type="button" id="hopeFeatureDismiss">Cancel</button><button type="button" id="hopeFeatureRetry" hidden>Try again</button>';doc.body.appendChild(box);
   el('hopeFeatureDismiss').onclick=cancelPending;
   el('hopeFeatureRetry').onclick=()=>{if(lastAction)lastAction();else ensure('Opening shared view').catch(()=>{});};
   for(const kind of ['keydown','keyup'])box.addEventListener(kind,e=>e.stopPropagation());
  }
  box.hidden=false;el('hopeFeatureMessage').textContent=label;
  el('hopeFeatureProgress').hidden=failed;el('hopeFeatureRetry').hidden=!failed;el('hopeFeatureDismiss').textContent=failed?'Close':'Cancel';
 }
 // Keep the logical path for dependencies. Portable editions supply an
 // embedded source URL for each deferred script, including offline re-exports.
 function entries(scope){
  const nodes=[...doc.querySelectorAll('script[data-hope-src]')].filter(node=>!['language','language-es','language-fr'].includes(node.getAttribute('data-hope-group')));
  const quality=node=>node.getAttribute('data-hope-quality')==='full';
  const scenery=node=>node.getAttribute('data-hope-group')==='scenery';
  if(scope==='quality')return nodes.filter(quality);
  if(scope==='scenery')return nodes.filter(scenery);
  if(scope==='immersive')return nodes.filter(node=>node.getAttribute('data-hope-group')==='immersive');
  const optional=nodes.filter(node=>!quality(node)&&!scenery(node)&&node.getAttribute('data-hope-group')!=='immersive');
  if(scope==='simulations')return optional.filter(node=>!['photos','extras'].includes(node.getAttribute('data-hope-group')));
  if(scope==='photos'){
   const photos=optional.filter(node=>node.getAttribute('data-hope-group')==='photos');
   if(photos.length)return photos;
  }
  return optional;
 }
 const logical=node=>node.getAttribute('data-hope-src');
 const actual=node=>node.getAttribute('data-hope-offline-src')||logical(node);
 function hint(node){
  const id=logical(node),src=actual(node);
  if(loaded.has(id)||hints.has(id)||src.startsWith('data:')||src.startsWith('blob:'))return;
  const link=doc.createElement('link');link.rel='preload';link.as='script';link.href=src;
  link.dataset.hopePreload='true';hints.set(id,link);doc.head.appendChild(link);
 }
 function load(node){
  const id=logical(node);
  if(loaded.has(id))return Promise.resolve();
  if(pending.has(id))return pending.get(id);
  const promise=new Promise((resolve,reject)=>{
   const script=doc.createElement('script');script.src=actual(node);script.async=false;script.dataset.hopeLoaded='true';
   script.onload=()=>{loaded.add(id);resolve();};
   script.onerror=()=>{script.remove();reject(Error('Could not load these details. Try again.'));};
   doc.head.appendChild(script);
  }).finally(()=>{pending.delete(id);hints.get(id)?.remove();hints.delete(id);});
  pending.set(id,promise);return promise;
 }
 const pendingStyles=new WeakMap();
 function styleLinks(scope){
  if(!['tools','simulations','immersive'].includes(scope))return [];
  return [...doc.querySelectorAll('link[data-hope-style-src]')]
   .filter(link=>scope==='tools'?link.dataset.hopeStyleGroup!=='immersive':link.dataset.hopeStyleGroup===scope);
 }
 function activateStyles(scope){
  return styleLinks(scope).flatMap(link=>{
   if(link.sheet)return [];
   const existing=pendingStyles.get(link);
   if(existing)return [existing];
   const ready=new Promise((resolve,reject)=>{
    link.onload=()=>{pendingStyles.delete(link);resolve();};
    link.onerror=()=>{
     pendingStyles.delete(link);
     link.removeAttribute('href');
     link.removeAttribute('rel');
     reject(Error('Could not load these details. Try again.'));
    };
   });
   pendingStyles.set(link,ready);
   link.rel='stylesheet';
   link.href=link.dataset.hopeStyleSrc;
   return [ready];
  });
 }
 const done=nodes=>nodes.every(node=>loaded.has(logical(node)));
 async function run(scope,onProgress){
  const nodes=entries(scope);
  if(done(nodes))return;
  const token={},quality=scope==='quality';jobs.add(token);
  if(!quality)nodes.forEach(hint);
  try{
   for(let i=0;i<nodes.length;i++){
    if(quality){
     if(!wantsDetail)return;
     if(i+1<nodes.length)hint(nodes[i+1]);
    }
    await load(nodes[i]);onProgress?.(nodes);
   }
  }finally{jobs.delete(token);}
 }
 // Independent user intents share individual downloads and executions. Photo
 // comparison does not start simulation, backup, lighting or sharing tools.
 function ensure(label='Preparing tools',scope='tools'){
  const nodes=entries(scope),styles=activateStyles(scope);
  if(done(nodes)&&!styles.length)return Promise.resolve();
  const serial=++showing;
  show(label+'…');const progress=el('hopeFeatureProgress');progress.max=Math.max(1,nodes.length);
  const update=list=>{if(serial===showing)progress.value=list.filter(node=>loaded.has(logical(node))).length;};
  update(nodes);
  return Promise.all([run(scope,update),...styles]).then(()=>{
   if(!ready&&done(entries('tools'))){ready=true;root.dispatchEvent(new Event('hope:optional-tools-ready'));}
   if(serial===showing)box.hidden=true;
  },error=>{if(serial===showing)show(error.message,true);throw error;});
 }
 function requestAction(label,open,scope='tools'){
  const current=++intent;
  lastAction=()=>requestAction(label,open,scope);
  ensure(label,scope).then(()=>{
   if(current!==intent)return;
   lastAction=null;
   open();
  }).catch(()=>{});
 }
 root.hopeLoadQualityAssets=mode=>{
  wantsDetail=mode==='high'||mode==='balanced';
  if(!wantsDetail)return Promise.resolve();
  return domReady.then(()=>wantsDetail&&run('quality'));
 };
 function scopeFor(node){
  if(node.dataset?.panel==='photos'||['v8Photos','compareTool','learnPhotos','v28AllPhotos','v29ArchivePhotos'].includes(node.id))return 'photos';
  if(node.dataset?.panel==='simulations'||['hopeRainButton','hopeLightButton','hopeSunButton'].includes(node.id))return 'simulations';
  return 'tools';
 }
 function request(node){
  const panel=node.dataset?.panel,label=panel==='photos'?'Preparing Photos':panel==='simulations'?'Preparing Simulations':node.id==='hopeSimpleShare'||node.id==='hopeShareView'?'Preparing Share view':'Preparing tools';
  requestAction(label,()=>{if(node.isConnected)node.click();},scopeFor(node));
 }
 function requestedPhoto(){
  if(!root.location.search||String(root.location.hash||'').startsWith('#hope='))return;
  const requested=new URLSearchParams(root.location.search).get('align');
  const review=root.hopePhotoReview;
  const key=review?.resolveKey?.(requested)||requested;
  if(!key||!review?.getKeys?.().includes(key))return;
  requestAction('Opening photo comparison',()=>{
   if(!review.select(key))return;
   const layout=root.hopePhotoCompareLayout;
   if(root.innerWidth<=700)layout?.setOrientation('auto');
   layout?.setEnabled(true);
   const hint=el('hopeManualPhotoHint');
   if(hint&&!hint.hidden)hint.open=true;
  },'photos');
 }
 doc.addEventListener('click',event=>{
  if(ready)return;
  const node=event.target?.closest?.(triggers);if(!node)return;
  const scope=scopeFor(node);
  if(done(entries(scope))&&styleLinks(scope).every(link=>link.sheet))return;
  event.preventDefault();event.stopImmediatePropagation();request(node);
 },true);
 function sharedView(){if(!ready&&String(root.location.hash||'').startsWith('#hope='))ensure('Opening shared view').catch(()=>{});}
 function prepareScenery(){
  finishDom();
  run('scenery').catch(()=>{});
  const stats=root.hopeRenderStats;
  const enhance=()=>{
   const wasStarting=stats?.starting;
   if(wasStarting)stats.starting=false;
   // Read the preference now in case the visitor changed it during startup.
   const mode=root.hopeAdaptiveQuality?.get().quality??stats?.quality;
   if(mode==='high'||mode==='balanced'){
    if(root.hopeRenderQuality)root.hopeRenderQuality(mode,{prepare:true});
    else root.hopeLoadQualityAssets(mode).catch(()=>{});
   }else if(wasStarting)root.hopeCampusNavigation?.refresh?.();
  };
  // Initial ground textures and the saved rendering level can wait until
  // after the first frame. Give an early click or orbit gesture a turn too.
  if(stats?.starting&&typeof root.requestIdleCallback==='function')root.requestIdleCallback(enhance,{timeout:1100});
  else enhance();
 }
 function finishStartup(){
  const startup=el('hopeStartupStatus');if(startup)startup.hidden=true;doc.body.classList?.remove('hope-booting');
  el('main')?.setAttribute('aria-busy','false');
  root.hopeCampusNavigation?.refresh?.();
  if(typeof root.requestAnimationFrame==='function'){
   root.requestAnimationFrame(()=>root.requestAnimationFrame(prepareScenery));
  }else prepareScenery();
  const params=new URLSearchParams(root.location.search||'');
  if(params.get('photos')==='1' && !root.location.hash && !params.has('align')){
   requestAction('Preparing Photos',()=>root.hopePhotoReview.openGallery(),'photos');
  }else if(params.get('lesson')==='airflow' && !root.location.hash && !params.has('align')){
   requestAction('Opening classroom lesson',()=>{
    if(root.location.hash)return;
    const air=root.hopeAirflowCO2;
    air.open();
    air.startLesson({play:false});
   },'simulations');
  }else if(params.get('simulations')==='1' && !root.location.hash && !params.has('align')){
   requestAction('Opening simulations',()=>{if(!root.location.hash)root.hopeSunSimulation.open();},'simulations');
  }else{sharedView();requestedPhoto();}
 }
 el('main')?.setAttribute('aria-busy','true');
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',finishStartup,{once:true});else finishStartup();
 root.addEventListener('hashchange',sharedView);
 root.addEventListener('error',()=>{const startup=el('hopeStartupStatus');if(startup)startup.hidden=true;doc.body.classList?.remove('hope-booting');});
 function openExpansion(beforeOpen){
  requestAction('Opening the classroom expansion',()=>{
   if(beforeOpen?.()===false)return;
   root.hopeSupportSchool.openExpansion();
  },'simulations');
 }
 function openTourPhoto(key,beforeOpen,openFailed){
  requestAction('Opening photo comparison',()=>{
   const review=root.hopePhotoReview;
   if(!review?.getKeys().includes(key)||beforeOpen(()=>review.close())===false)return;
   const layout=root.hopePhotoCompareLayout;
   let opened=false;
   try{
    layout?.beginTourComparison();
    opened=review.select(key)&&!el('photoComparePanel')?.hidden;
   }finally{
    if(!opened){layout?.close();openFailed();}
   }
  },'photos');
 }
 function openSimulation(kind,beforeOpen,onFailure){
  let cleanup;
  const actions={
   rain:['Rainwater',()=>{
    const restoreRain=root.HopeRainUI.openTourExample();
    if(typeof restoreRain!=='function')return false;
    cleanup=restoreRain;
   },()=>{cleanup?.();root.hopeSimulationToolbar?.close?.();}],
   airflow:['the airflow lesson',()=>{
    root.hopeAirflowCO2.open();
    return root.hopeAirflowCO2.startLesson?.({play:false,room:2,view:'desk'});
   },()=>root.hopeAirflowCO2.close()],
   sun:['Sunlight',context=>{
    const sun=root.hopeSunSimulation;
    const prior=sun.get();
    const controls=el('hopeSolarControls'),panel=el('hopeSunPanel');
    const controlsWereOpen=controls?.open;
    const sliderRow=el('hopeSunTimeSlider')?.parentElement;
    const originalNext=sliderRow?.nextElementSibling;
    const summary=controls?.querySelector('summary');
    const moveSlider=summary&&sliderRow?.parentElement===controls;
    let frame;
    cleanup=()=>{
     if(frame)root.cancelAnimationFrame(frame);
     sun.close();
     if(moveSlider)controls.insertBefore(sliderRow,originalNext);
     if(controls)controls.open=controlsWereOpen;
     sun.set({enabled:false,date:prior.date,minutes:prior.minutes});
    };
    sun.open();
    if(controls)controls.open=true;
    if(moveSlider)summary.after(sliderRow);
    if(panel)panel.scrollTop=0;
    const {date,minutes}=context?.sunlight||{};
    sun.set({enabled:true,date,minutes});
    if(root.requestAnimationFrame)frame=root.requestAnimationFrame(()=>{
     frame=root.requestAnimationFrame(()=>{
      frame=0;
      if(panel&&!panel.hidden)root.hopeSimulationView?.focusTarget('new',{
       panelId:'hopeSunPanel',sunVeranda:true,animate:true,transitionRate:2.2
      });
     });
    });
   },()=>cleanup?.()],
   living:['Living School',()=>root.hopeLivingSchool.open(),()=>root.hopeLivingSchool.close()],
   evacuation:['Classroom evacuation',()=>root.hopeEvacuation.open(),()=>root.hopeEvacuation.close()],
   construction:['the construction timeline',()=>root.hopeConstructionControls.open(),()=>root.hopeConstructionControls.close()],
   lighting:['Classroom lighting',()=>{
    const panel=el('hopeLightPanel');
    if(panel?.hidden)el('hopeLightButton')?.click();
    panel?.querySelector('.lightClose')?.focus({preventScroll:true});
   },()=>root.hopeSimulationToolbar?.close?.()]
  };
  if(!Object.hasOwn(actions,kind))return;
  const [label,open,close]=actions[kind];
  requestAction('Opening '+label,()=>{
   const context=beforeOpen?.(close);
   if(context===false)return;
   try{
    if(open(context)===false)onFailure?.();
   }catch(error){
    onFailure?.();
    throw error;
   }
  },'simulations');
 }
 root.hopeProgressiveLoading=Object.freeze({ensure,requestAction,cancelPending,openExpansion,openTourPhoto,openSimulation,get:()=>({ready,loading:jobs.size>0,loaded:loaded.size,total:entries('tools').length+entries('quality').length+entries('scenery').length+entries('immersive').length})});
})(window);
