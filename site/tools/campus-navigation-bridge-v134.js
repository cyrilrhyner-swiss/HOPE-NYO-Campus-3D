// One public bridge for the simple viewer. Existing scene owners keep their state.
window.hopeCampusNavigation={
 pose(){return {mode:nav.mode,eye:[...nav.eye],forward:navForward(true),proposed:state.proposed};},
 mapLayout(){return {buildings:pickFootprints.filter(([k])=>['proposal','blockA','blockB','toilets','gardenToilet','kitchen','kitchenForest'].includes(k)).map(([key,bounds])=>({key,bounds:[...bounds]})),forest:v13TreeEvidence.forestPolygon.map(p=>[...p]),garden:[entities.garden.pos[0],entities.garden.pos[2]],entrance:[12.975,.59]};},
 capture:()=>window.hopeViewBridge.capture(),
 restore(snapshot){return window.hopeViewBridge.apply(snapshot);},
 stopLegacyTour:()=>stopV8Tour(),
 get(){return {project:window.hopeTDOutdoor?.get().enabled?'outdoor':state.proposed?'hope':'existing',workspace:root.dataset.panel,selected:active,selection:entities[active],navigation:nav.mode==='orbit'?(window.hopeViewTools?.getMode()||'orbit'):nav.mode,roofs:state.roof&&state.roofA&&state.roofB&&state.roofNew,doors:window.hopeDoorControls?.getState(),layers:{...state},cameraKey:activeCameraKey};},
 project(choice){
  if(!['existing','hope','B','outdoor'].includes(choice))return false;
  for(const name of ['hopeEvacuation','hopeAirflowCO2','hopeConstructionControls','hopeLivingSchool','hopeSupportSchool','hopeSunSimulation'])window[name]?.close?.();
  window.hopeSimulationToolbar?.close?.();
  window.hopeTDOutdoor?.close();
  if(!comparePanel.hidden)closeCompare();stopV8Tour();
  if(choice==='outdoor'){window.hopeTDOutdoor.open(window.innerWidth<=700?'forest':'3d');return true;}
  window.hopePlanningOptions.setOption(choice==='existing'?'existing':'B');state.existing=true;state.proposed=choice!=='existing';state.roof=true;state.roofNew=true;section.enabled=false;v8Only=false;
  v15SyncLayers();syncCompare();root.classList.add('panels-closed');select('campus');goView(choice==='existing'?'overview':'extension');redrawNow();v8Wake();return true;
 },
 view(key){if(!views[key])return false;stopV8Tour();goView(key);redrawNow();v8Wake();return true;},
 transition(pose){
  if(!pose||![pose.yaw,pose.el,pose.dist,...(pose.t||[])].every(Number.isFinite)||pose.t?.length!==3)return false;
  stopV8Tour();setNavigationMode('orbit');const next={...pose,t:[...pose.t]};
  next.yaw=cam.yaw+Math.atan2(Math.sin(next.yaw-cam.yaw),Math.cos(next.yaw-cam.yaw));
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){cam=next;dest=null;}else dest={...next,transitionRate:4,wallClockTransition:true};
  savedOrbit=null;v15LensFov=46;v15LensRoll=0;setActiveView('');redrawNow();v8Wake();return true;
 },
 navigate(mode){
  if(!['orbit','walk','fly','pan','select'].includes(mode))return false;
  stopV8Tour();
  if(mode==='walk'||mode==='fly'){
   if(nav.mode==='orbit')window.hopeViewTools?.setMode('orbit');
   v50PointerMode='orbit';setNavigationMode(mode);
  }else{setNavigationMode('orbit');window.hopeViewTools?.setMode(mode);}
  positionLabels();redrawNow();v8Wake();return true;
 },
 setRoofs(visible){
  if(typeof visible!=='boolean')return false;
  state.roof=visible;if(visible)for(const key of ['roofA','roofB','roofNew'])state[key]=true;
  v15SyncLayers();document.getElementById('roofsTool').classList.toggle('active',!visible);redrawNow();v8Wake();return true;
 },
 workspace(key){if(!['inspect','export'].includes(key))return false;setWorkspace(key);root.classList.remove('panels-closed');positionLabels();return true;},
 closeWorkspace(){root.classList.add('panels-closed');positionLabels();},
 clearSelection(){select('campus');positionLabels();},
 setLayer(key,value){if(!(key in state)||typeof value!=='boolean')return false;state[key]=value;v15SyncLayers();redrawNow();v8Wake();return true;},
 refreshLabels(){positionLabels();},
 refresh(){positionLabels();redrawNow();v8Wake();}
};
