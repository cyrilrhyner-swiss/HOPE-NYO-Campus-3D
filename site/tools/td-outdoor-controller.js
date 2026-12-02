// Optional separate outdoor proposal: camera and display changes are restored on exit.
(function installTDOutdoorController(){
 const copy=v=>JSON.parse(JSON.stringify(v));
 let enabled=false,prior=null,mode='3d',downloadUrl=null;const listeners=new Set();
 function redraw(){window.HopeCpuVisibility?.clear();walkBarrierCache=null;shadowState.key='';v8LastDrawKey='';redrawNow();v8Wake();for(const f of listeners)f(get());}
 function get(){return {enabled,mode,clean:root.classList.contains('td-clean'),title:'TC LTD Rwanda extension idea',financing:'HOPE will not finance these additions.'};}
 function stop(){stopV8Tour();autoRotate=false;nav.keys.clear();nav.velocity=[0,0,0];nav.vertical=0;resetStick();resetLookStick();resetWalkJump();drag=null;}
 function pose(next){
  const g=window.TD_OUTDOOR_GEOMETRY,station=g.stations?.find(s=>'station:'+s.id===next);
  mode=station?next:['plan','pitch','forest'].includes(next)?next:'3d';stop();setNavigationMode('orbit');
  const narrow=window.innerWidth<=700||(window.innerWidth<=1000&&window.innerHeight<=500),portrait=window.innerHeight>=window.innerWidth;
  const ratio=narrow?(portrait?(station?1.12:mode==='forest'?1:mode==='pitch'?1.6:1.85):(station?1:mode==='forest'?1.1:1)):window.innerWidth<1050?1.14:1;
  const preset=station?{yaw:2.6,el:.68,dist:12,t:station.position,...station.camera}:g.camera[mode==='3d'?'overview':mode];
  cam={yaw:preset.yaw,el:preset.el,dist:preset.dist*ratio,t:[...preset.t]};
  dest=null;savedOrbit=null;v15LensFov=46;v15LensRoll=0;v21StandardPresetActive=false;setActiveView('');updateNavReadout(true);redraw();return get();
 }
 function open(next='3d'){
  if(!enabled){
   window.hopeSimulationSessions?.activate('td-outdoor');
   window.hopeCameraFitBridge?.restore();
   prior={cam:copy(cam),dest:copy(dest),savedOrbit:copy(savedOrbit),activeKey:activeCameraKey,view:copy(window.hopeViewBridge.capture()),nav:nav.mode,eye:[...nav.eye],only:v8Only,rootClass:root.className,workspace:root.dataset.panel,standard:v21StandardPresetActive,autoRotate};
   if(!comparePanel.hidden)closeCompare();stop();enabled=true;
   window.hopePlanningOptions?.setOption('B');state.existing=true;state.proposed=true;state.roof=true;state.roofNew=true;state.trees=true;v8Only=false;section.enabled=false;
   root.classList.remove('comparing','v15-photo-frame','v15-compact');root.dataset.panel='explore';
   window.TD_OUTDOOR_GEOMETRY.setVisible(true);window.hopeTDVegetation?.setVisible(true);v15SyncLayers();syncCompare();
  }
  return pose(next);
 }
 function clean(value){if(value&&!enabled)open(mode);root.classList.toggle('td-clean',!!value);document.body.classList.toggle('td-clean-body',!!value);window.dispatchEvent(new Event('resize'));redraw();return get();}
 function close(){
  if(!enabled)return get();enabled=false;window.hopeTDVegetation?.setVisible(false);window.TD_OUTDOOR_GEOMETRY.setVisible(false);clean(false);
  const p=prior;prior=null;if(p){window.hopeViewBridge.apply(p.view);v8Only=p.only;v21StandardPresetActive=p.standard;root.className=p.rootClass;root.dataset.panel=p.workspace;setNavigationMode(p.nav,false);if(p.nav!=='orbit')nav.eye=[...p.eye];cam=copy(p.cam);dest=copy(p.dest);savedOrbit=copy(p.savedOrbit);setActiveView(p.activeKey);autoRotate=p.autoRotate;updateNavReadout(true);}
  redraw();return get();
 }
 function exportNotice(message,url,filename){
  for(const hostId of ['tdOutdoorPanel','tdOutdoorToolbar','tdMobileDownload']){
   const host=document.getElementById(hostId);if(!host)continue;
   let notice=document.getElementById(hostId+'Download');
   if(!notice){notice=document.createElement('div');notice.id=hostId+'Download';notice.setAttribute('role','status');notice.style.cssText='font:600 11px/1.45 Arial,sans-serif;padding:8px;color:#245844;max-width:220px';host.appendChild(notice);}
   notice.replaceChildren(document.createTextNode(message));
   if(url){const link=document.createElement('a');link.href=url;link.download=filename;link.textContent='Download PNG';link.style.cssText='display:block;color:#175847;text-decoration:underline;padding:5px 0;font-weight:700';notice.appendChild(link);}
  }
 }
 function save(){
  if(!enabled)open(mode);
  try{
   exportNotice('Preparing labelled PNG...');if(!gl)drawCpu();else draw();
   if(!canvas.width||!canvas.height)throw Error('The model image is not ready. Please try again.');
   const w=Math.max(900,canvas.width),h=Math.round(w*canvas.height/canvas.width),footer=174;
   const out=document.createElement('canvas');out.width=w;out.height=h+footer;const c=out.getContext('2d');if(!c)throw Error('PNG export is unavailable in this browser.');
   c.fillStyle='#e8eee7';c.fillRect(0,0,w,h);c.drawImage(canvas,0,0,w,h);
   const label=(text,y)=>c.fillText(globalThis.hopeLanguage?.translate(text) ?? text,24,h+y,w-48);
   c.fillStyle='#153e35';c.fillRect(0,h,w,footer);c.fillStyle='#f5dfb5';c.font='bold 22px Arial';label('TC LTD Rwanda extension idea',36);
   c.fillStyle='#ffffff';c.font='bold 17px Arial';label('HOPE will not finance these additions.',68);
   c.font='15px Arial';c.fillStyle='#d1e2d6';label('40 × 20 m football pitch in the garden · Forest garden, birdhouses and outdoor classroom',98);
   label('The woodland planting beds would require removing selected trees.',125);
   label('TC LTD Rwanda concept. Locations and clearances need to be checked on site.',150);
   const filename='TC_LTD_Rwanda_extension_idea_'+mode.replace(':','_')+'.png';
   out.toBlob(blob=>{
    try{
     if(!blob)throw Error('PNG creation failed. Please try again.');
     const previous=downloadUrl;downloadUrl=URL.createObjectURL(blob);
     exportNotice('PNG ready. If it did not download, use this link:',downloadUrl,filename);
     const link=document.createElement('a');link.download=filename;link.href=downloadUrl;link.style.display='none';document.body.appendChild(link);link.click();
     // Retain the visible links; a second click also works when automatic downloads are blocked.
     setTimeout(()=>{link.remove();if(previous)URL.revokeObjectURL(previous);},30000);
    }catch(error){exportNotice('Could not create PNG: '+error.message);}
   },'image/png');
  }catch(error){exportNotice('Could not create PNG: '+error.message);}
  return get();
 }

 window.hopeTDOutdoor=Object.freeze({get,open,close,clean,save,setView:pose,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}});
})();
