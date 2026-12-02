/* Load optional photo/simulation tools only after intent. Authored scene geometry
   stays in the initial load; loaded scripts keep their original dependency order. */
(function(root){'use strict';
 const doc=root.document;if(!doc||root.hopeProgressiveLoading)return;
 const el=id=>doc.getElementById(id);let promise=null,ready=false,intent=0,lastAction=null,box=null;
 const loaded=new Set();
 const triggers='[data-panel="photos"],[data-panel="simulations"],#hopeSimpleShare,#hopeShareView,[data-action="advanced:inspect"],[data-action="advanced:export"],#v8Photos,#compareTool,#learnPhotos,#openSources,#hopeRainButton,#hopeLightButton,#hopeSunButton,#hopeProjectBackupDownload,#hopeProjectBackupChoose';
 function show(label,failed=false){
  if(!box){box=doc.createElement('section');box.id='hopeFeatureStatus';box.setAttribute('role','status');box.setAttribute('aria-live','polite');box.innerHTML='<strong id="hopeFeatureMessage"></strong><progress id="hopeFeatureProgress" aria-label="Loading optional tools"></progress><button type="button" id="hopeFeatureDismiss">Cancel</button><button type="button" id="hopeFeatureRetry" hidden>Try again</button>';doc.body.appendChild(box);
   el('hopeFeatureDismiss').onclick=()=>{intent++;lastAction=null;box.hidden=true;};
   el('hopeFeatureRetry').onclick=()=>{if(lastAction)request(lastAction);else ensure('Opening shared view').catch(()=>{});};
   for(const kind of ['keydown','keyup'])box.addEventListener(kind,e=>e.stopPropagation());
  }
  box.hidden=false;el('hopeFeatureMessage').textContent=label;
  el('hopeFeatureProgress').hidden=failed;el('hopeFeatureRetry').hidden=!failed;el('hopeFeatureDismiss').textContent=failed?'Close':'Cancel';
 }
 function entries(){return [...doc.querySelectorAll('script[data-hope-src]')].map(n=>n.getAttribute('data-hope-src')).filter(Boolean);}
 function load(src){
  if(loaded.has(src))return Promise.resolve();
  return new Promise((resolve,reject)=>{const script=doc.createElement('script');script.src=src;script.async=false;script.dataset.hopeLoaded='true';
   script.onload=()=>{loaded.add(src);resolve();};
   script.onerror=()=>{script.remove();reject(Error('This tool could not download. Check your connection and try again.'));};
   doc.head.appendChild(script);
  });
 }
 function ensure(label='Preparing tools'){
  if(ready)return Promise.resolve();
  if(promise){show(label+'…');return promise;}
  show(label+'…');const sources=entries(),progress=el('hopeFeatureProgress');progress.max=Math.max(1,sources.length);progress.value=loaded.size;
  // Start the downloads together. Execute one script at a time, in the same
  // order as the original deferred list, so dependent controllers stay valid.
  for(const src of sources)if(!loaded.has(src)&&!src.startsWith('data:')){const hint=doc.createElement('link');hint.rel='preload';hint.as='script';hint.href=src;hint.dataset.hopePreload='true';doc.head.appendChild(hint);}
  promise=(async()=>{
   for(const src of sources){await load(src);progress.value=loaded.size;}
   ready=true;box.hidden=true;root.dispatchEvent(new Event('hope:optional-tools-ready'));
  })().catch(error=>{show(error.message,true);throw error;}).finally(()=>{promise=null;doc.querySelectorAll('link[data-hope-preload]').forEach(n=>n.remove());});
  return promise;
 }
 function request(node){
  const current=++intent;lastAction=node;
  const panel=node.dataset?.panel,label=panel==='photos'?'Preparing Photos':panel==='simulations'?'Preparing Simulations':node.id==='hopeSimpleShare'||node.id==='hopeShareView'?'Preparing Share view':'Preparing tools';
  ensure(label).then(()=>{if(current!==intent||!node.isConnected)return;lastAction=null;node.click();}).catch(()=>{});
 }
 doc.addEventListener('click',event=>{
  if(ready)return;const node=event.target?.closest?.(triggers);if(!node)return;
  event.preventDefault();event.stopImmediatePropagation();request(node);
 },true);
 function sharedView(){if(!ready&&String(root.location.hash||'').startsWith('#hope='))ensure('Opening shared view').catch(()=>{});}
 function finishStartup(){
  const startup=el('hopeStartupStatus');if(startup)startup.hidden=true;doc.body.classList?.remove('hope-booting');
  el('main')?.setAttribute('aria-busy','false');sharedView();
 }
 el('main')?.setAttribute('aria-busy','true');
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',finishStartup,{once:true});else finishStartup();
 root.addEventListener('hashchange',sharedView);
 root.addEventListener('error',()=>{const startup=el('hopeStartupStatus');if(startup)startup.hidden=true;doc.body.classList?.remove('hope-booting');});
 root.hopeProgressiveLoading=Object.freeze({ensure,get:()=>({ready,loading:!!promise,loaded:loaded.size,total:entries().length})});
})(window);
