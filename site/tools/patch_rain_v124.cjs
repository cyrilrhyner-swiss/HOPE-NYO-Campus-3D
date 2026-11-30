'use strict';
// Guarded installer: edits only Rain and the optional camera transition bridge.
const fs=require('node:fs');
const file=process.argv[2]||'dist/index.html';let html=fs.readFileSync(file,'utf8');
function change(before,after){if(html.includes(after))return;if(!html.includes(before))throw Error('Rain v124 anchor missing: '+before.slice(0,100));html=html.replace(before,after);}
change("['existing-A-main-RT01','existing-A-main-RT03','existing-A-veranda','existing-B-main'].includes(r.id)","['existing-A-main-RT01','existing-A-main-RT03','existing-A-veranda','existing-B-main','existing-former-kitchen'].includes(r.id)");
change("note:drawingAbsent?'Catchment allocation is assumed; no pipe connection is drawn or verified.'", "note:drawingAbsent?'Catchment allocation is assumed. Flow follows the existing visible collectors where modelled; complete connections are not verified.'");
change("const start=points[0],mesh=add('PHYSICAL-'+source.id+'-FLOW-'+n,[start,[start[0]+.03,start[1],start[2]]],Math.min(.038,(Number(source.radius)||.063)*.48),'#8de6f3',{variant:'both',route:source.id,kind:'flow',physical:true});\n   water.push({mesh,route,phase:n/markers,physical:true});", "const start=points[0],radius=(Number(source.radius)||.063)+.004,mesh=add('PHYSICAL-'+source.id+'-FLOW-'+n,[start,[start[0]+.03,start[1],start[2]]],radius,'#8de6f3',{variant:'both',route:source.id,kind:'flow',physical:true,sourceMesh:source.sourceMesh||source.id});\n   water.push({mesh,route,phase:n/markers,physical:true,radius});");
change("  if(item.physical){a[1]+=.055;b[1]+=.055;}\n  const raw=new Float32Array(api.v17TubeRaw([a,b],item.physical ? .034 : .055,10));", "  // A short surface pulse follows the actual tube centreline, including elbows.\n  // Never offset it in world Y: that creates a second pipe on sloping spans.\n  const pulse=[a];if(item.physical){let along=0;for(let i=0;i<lengths.length;i++){along+=lengths[i];if(along>distance&&along<distance+.35)pulse.push(path[i+1]);}}pulse.push(b);\n  const raw=new Float32Array(api.v17TubeRaw(pulse,item.physical?item.radius:.055,10));");
change(' focusTarget(target){',' focusTarget(target,options={}){');
change("  if(mobile){\n   const caption=document.getElementById('hopeSimSceneCaption');", "  if(mobile||options.panelId){\n   const caption=document.getElementById('hopeSimSceneCaption');");
change("const panel=document.getElementById('hopeLightPanel');if(panel&&!panel.hidden&&!panel.classList.contains('simMobileMinimized'))", "const panel=document.getElementById(options.panelId||'hopeLightPanel');if(panel&&!panel.hidden&&!panel.classList.contains('simMobileMinimized'))");
change("  stopV8Tour();nav.keys.clear();nav.velocity=[0,0,0];nav.vertical=0;resetStick();resetLookStick();resetWalkJump();setNavigationMode('orbit');cam=pose;dest=null;savedOrbit=null;v50PointerMode='orbit';window.hopeViewTools?.setMode('orbit');setActiveView('');v15LensFov=46;v15LensRoll=0;v21StandardPresetActive=false;updateNavReadout(true);redrawNow();v8Wake();return true;", "  const previousPose={...cam,t:[...cam.t]};\n  stopV8Tour();nav.keys.clear();nav.velocity=[0,0,0];nav.vertical=0;resetStick();resetLookStick();resetWalkJump();setNavigationMode('orbit');\n  if(options.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){pose.yaw=previousPose.yaw+Math.atan2(Math.sin(pose.yaw-previousPose.yaw),Math.cos(pose.yaw-previousPose.yaw));cam=previousPose;dest={...pose,transitionRate:Math.max(.5,Math.min(7,Number(options.transitionRate)||7)),rainFocus:!!options.rainFocus};}else{cam=pose;dest=null;}\n  savedOrbit=null;v50PointerMode='orbit';window.hopeViewTools?.setMode('orbit');setActiveView('');v15LensFov=46;v15LensRoll=0;v21StandardPresetActive=false;updateNavReadout(true);redrawNow();v8Wake();return true;");
change('function v8Tick(now){v8Pending=false;const dt=clamp((now-v8LastTick)/1000,0,.05);', 'function v8Tick(now){v8Pending=false;const cameraElapsed=clamp((now-v8LastTick)/1000,0,1),dt=Math.min(cameraElapsed,.05);');
change('pose={yaw,el,dist,t};\n  const previousPose=', 'pose={yaw,el,dist,t};\n  if(options.animate&&options.rainFocus)v8LastTick=performance.now();\n  const previousPose=');
const oldCameraTick="if(v8Tour)v12TourTick(now);if(dest){const speed=window.matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-7*dt);";
const firstRainCameraTick="if(v8Tour)v12TourTick(now);if(dest?.rainFocus&&document.getElementById('hopeRainPanel')?.hidden)dest=null;if(dest){const speed=window.matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-(dest.transitionRate||7)*dt);";
const finalRainCameraTick=firstRainCameraTick.replace('||7)*dt)', '||7)*(dest.rainFocus?cameraElapsed:dt))');
change(html.includes(firstRainCameraTick)?firstRainCameraTick:oldCameraTick,finalRainCameraTick);
change('<p class="rain-note">18 s preview · illustrative flow.</p>', '<p class="rain-note">18 s preview · illustrative flow. Drag or pinch to explore.</p><button type="button" data-act="focus">View new building</button>');
change("if(el.dataset.act==='close'){panel.hidden=true;return;}if(el.dataset.act==='storage-defaults')", "if(el.dataset.act==='close'){panel.hidden=true;api.cancelFocus?.();return;}if(el.dataset.act==='focus'){api.focusNewBuilding?.();return;}if(el.dataset.act==='storage-defaults')");
change("panel.hidden=false;if(!visible)updateVisible(true);render();}else panel.hidden=true;});", "panel.hidden=false;if(!visible)updateVisible(true);render();api.focusNewBuilding?.();}else{panel.hidden=true;api.cancelFocus?.();}});");
change("  setVisible(on){visible=!!on;window.hopeRainLayerVisible=visible;", "  focusNewBuilding(){if(!comparePanel.hidden)return false;return window.hopeSimulationView.focusTarget('new',{animate:true,transitionRate:1.4,rainFocus:true,panelId:'hopeRainPanel'});},\n  cancelFocus(){if(dest?.rainFocus)dest=null;},\n  setVisible(on){visible=!!on;if(!visible&&dest?.rainFocus)dest=null;window.hopeRainLayerVisible=visible;");
const oldRegistration=` window.addEventListener('DOMContentLoaded',()=>{
  const physical=[],v17=id=>v17RainwaterEvidence.routes.find(r=>r.id===id);
  for(const id of ['V17-RT01-RAISED-COLLECTOR','V17-RT02-ANNEX-ROOF-COLLECTOR']){
   const r=v17(id);if(r)physical.push({id:r.id,points:r.points,radius:r.radius});
  }
  const repaired=window.hopePhotoAVerandaRepair?.drainage;
  if(repaired?.length)physical.push(...repaired.map(r=>({id:r.id,points:r.points,radius:r.radius})));
  else if(window.hopeV52RT02Collector){const n=window.hopeV52RT02Collector;physical.push({id:'RT02-VERANDA-TO-COLLECTOR',points:[n.canopyGutter,[n.canopyGutter[0],2.81,8.55],n.junction],radius:.067},{id:'RT02-ROOF-COLLECTOR',points:[[59.453709,3.52,8.58],[59.453709,3.20,8.58],n.junction,n.support,n.bridge],radius:.063});}
  const n=window.hopeV52RT02Collector;
  if(n)physical.push({id:'RT02-TANK-INLET',points:[n.bridge,n.inlet,n.socket],radius:.063});
  if(window.hopeV50RT03Collector?.points)physical.push({id:'RT03-ROOF-TO-TANK',points:window.hopeV50RT03Collector.points,radius:.065});
  if(window.hopeV54FormerKitchenPipe?.points)physical.push({id:'FORMER-KITCHEN-GUTTER',points:[[59.743709,2.84,1.28],window.hopeV54FormerKitchenPipe.points[0]],radius:.063},{id:'FORMER-KITCHEN-DROP',points:window.hopeV54FormerKitchenPipe.points,radius:.063});
  model.addPhysicalFlows(physical);
 },{once:true});`;
const newRegistration=` window.addEventListener('DOMContentLoaded',()=>{
  // V124: extract final tube rings, after geometry/photo corrections. Old V17
  // evidence coordinates describe retired collectors and must not drive water.
  const physical=[],specs=[
   ['V36-SITE-RT01-EAVE-DROP',10,.065],['R28-RT01-COLLECTOR-ESTIMATED',10,.065],
   ['V17-RT02-ANNEX-ROOF-COLLECTOR',14,.063],['V17-RT02-MAIN-TANK-INLET',14,.063],
   ['V50-RT03-ROOF-TO-TANK-COLLECTOR',16,.065],
   ['V54-FORMER-KITCHEN-STREET-GUTTER',14,.063],['V54-FORMER-KITCHEN-GUTTER-DROP',14,.063]
  ];
  const repaired=window.hopePhotoAVerandaRepair?.drainage;
  if(repaired?.length)specs.push(...repaired.map(r=>[r.id,14,r.radius]));
  else specs.push(['V17-RT02-MAIN-ROOF-COLLECTOR',14,.063],['V46-RT02-COLLECTOR-CONNECTION',14,.063],['V52-RT02-VERANDA-GUTTER-ELBOW',14,.067]);
  for(const [id,sides,radius] of specs){
   const source=meshes.find(o=>o.id===id&&!o.hidden&&!o.r28Retired),raw=source?.raw,stride=sides*36;
   if(!raw?.length||raw.length%stride)continue;
   const count=raw.length/stride,points=[];
   // v17TubeRaw emits (a,b,c),(a,c,d) for each ring face. Averaging one
   // copy of every a (or final d) gives the exact authored pipe centre.
   for(let k=0;k<=count;k++){
    const base=(k===count?count-1:k)*stride+(k===count?30:0),p=[0,0,0];
    for(let j=0;j<sides;j++)for(let axis=0;axis<3;axis++)p[axis]+=raw[base+j*36+axis]/sides;
    points.push(p);
   }
   if(points.every(p=>p.every(Number.isFinite)))physical.push({id,sourceMesh:id,points,radius,sides});
  }
  window.hopeRainPhysicalRoutes={source:'Final visible pipe mesh centreline rings',routes:physical};
  model.addPhysicalFlows(physical);
 },{once:true});`;
change(oldRegistration,newRegistration);
fs.writeFileSync(file,html);console.log('Prepared Rain v124: exact visible pipe flows and cancellable new-building focus.');
