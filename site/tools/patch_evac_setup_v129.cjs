'use strict';
const fs=require('node:fs'),file='dist/assets/hope-evacuation.js';let s=fs.readFileSync(file,'utf8');
if(s.includes('function prepareRoutes(work,options={})')){console.log('Cooperative evacuation setup already applied.');process.exit(0);}
function swap(from,to){if(!s.includes(from))throw Error('Missing setup patch anchor: '+from.slice(0,90));s=s.replace(from,to);}
swap('// Measurement is separate from routing:',`// Advance route preparation in short, cancellable tasks. Routing order stays identical
// to routeToAssembly; only the browser scheduling changes.
function prepareRoutes(work,options={}){
 const schedule=options.schedule||((fn)=>root.setTimeout(fn,0)),unschedule=options.unschedule||((id)=>root.clearTimeout(id)),clock=options.clock||(()=>root.performance?.now?.()||Date.now());
 let active=true,timer=null,phase='starting positions',error=null;
 const state=()=>({active,phase,error});
 function cancel(){if(!active)return;active=false;phase='cancelled';if(timer!==null)unschedule(timer);timer=null;work=null;}
 function tick(){
  timer=null;if(!active)return;const deadline=clock()+8;let advances=0;
  try{do{const item=work.next();if(item.done){active=false;phase='ready';work=null;options.onReady?.(item.value);return;}if(typeof item.value==='string')phase=item.value;advances++;}while(active&&advances<8&&clock()<deadline);
   options.onProgress?.(state());if(active)timer=schedule(tick);
  }catch(e){active=false;phase='failed';error=String(e?.message||'Could not prepare routes');work=null;options.onError?.(state());}
 }
 timer=schedule(tick);return {cancel,get:state};
}
// Measurement is separate from routing:`);
// More frequent yields bound a single costly grid chunk on slower devices.
s=s.replaceAll("i%2048===0)yield 'navigation'","i%512===0)yield 'navigation'").replaceAll("i%1024===0)yield 'navigation'","i%128===0)yield 'navigation'").replaceAll("k%2048===0)yield 'routes'","k%512===0)yield 'routes'");
swap('step,routeToAssembly,assemblyRouteWork,compareDoorChoices','step,routeToAssembly,assemblyRouteWork,prepareRoutes,compareDoorChoices');
swap('runId=0,comparison=null;',"runId=0,comparison=null,setup=null,setupPhase='idle';");
swap("function syncPlayback(){const button=el('hopeEvacPlay');button.textContent=playing?'Pause':runFinished()?'Replay':model?.time>0?'Resume':'Play';button.setAttribute('aria-pressed',String(playing));}","function syncPlayback(){const button=el('hopeEvacPlay'),preparing=setupPhase==='preparing';button.textContent=preparing?'Preparing…':playing?'Pause':runFinished()?'Replay':model?.time>0?'Resume':'Play';button.disabled=preparing||!model?.study||!!comparison?.get().active;button.setAttribute('aria-pressed',String(playing));el('hopeEvacCompareAll').disabled=preparing||!model?.study;}");
swap("el('hopeEvacCompareAll').textContent='Compare all 3 door choices';el('hopeEvacPlay').disabled=false;}","el('hopeEvacCompareAll').textContent='Compare all 3 door choices';syncPlayback();}");
const start=s.indexOf('function reset({focus=false}={})'),end=s.indexOf('\nfunction applySettings',start);if(start<0||end<0)throw Error('Reset anchor missing');
s=s.slice(0,start)+`function cancelSetup(message){
 setup?.cancel();setup=null;
 if(setupPhase==='preparing'){setupPhase='cancelled';panel.setAttribute('aria-busy','false');syncPlayback();if(message)el('hopeEvacStatus').textContent=message;}
}
function reset({focus=false,autoplay=false}={}){
 cancelSetup();cancelComparison('Settings changed · comparison cancelled');pause();
 const previousScope=model?.study?.settings.scope,settings=getSettings();el('hopeEvacCount').value=String(settings.count);const {scope,exits}=settings;
 scene.setExits(exits,scope);if(focus||previousScope!==scope)scene.focusScope(scope);
 expectedDoors=[];model=null;setupPhase='preparing';panel.setAttribute('aria-busy','true');syncPlayback();scenarioNote();scene.paint([]);
 el('hopeEvacStatus').textContent='Preparing routes · you can move the camera or change settings';
 for(const id of ['hopeEvacArrived','hopeEvacWaiting','hopeEvacElapsed','hopeEvacCleared','hopeEvacAssembled'])if(el(id))el(id).textContent='—';
 el('hopeEvacMovement').textContent='Preparing the selected population';el('hopeEvacDoorTotals').textContent='';el('hopeEvacRooms').replaceChildren();el('hopeEvacRoomCounts').replaceChildren();renderRuns();
 function* prepare(){
  yield 'starting positions';const data=scene.data(),existing=scene.existingData();
  if(scope==='all'||scope==='proposal')data.doors.forEach((d,i)=>expectedDoors.push(['proposal-'+i,exits==='both'||exits===d.face]));
  for(const room of existing.filter(r=>scope==='all'||scope==='existing'||scope===r.block))for(const d of room.doors)expectedDoors.push([d.key,exits==='both'||exits===d.face]);
  const candidate=buildCampus(data,existing,{...settings,radius:.155,illustrative:true});
  yield* assemblyRouteWork(candidate,data,existing,scene.outdoorObstacles(),settings.extras?scene.extraGroups():[]);
  beginStudy(candidate,settings);return candidate;
 }
 setup=prepareRoutes(prepare(),{
  onProgress(state){el('hopeEvacStatus').textContent='Preparing '+state.phase+' · camera controls remain available';},
  onReady(candidate){setup=null;setupPhase='ready';panel.setAttribute('aria-busy','false');if(!scene.get().open)return;model=candidate;roomSummary();renderRoomCounts();renderRuns();render();
   if(!doorsMatch()){el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(autoplay)play();},
  onError(){setup=null;setupPhase='failed';panel.setAttribute('aria-busy','false');syncPlayback();el('hopeEvacStatus').textContent='Routes could not be prepared. Press Reset to try again.';}
 });
}
`+s.slice(end);
swap("function close(focus=false){cancelComparison('Comparison cancelled');pause();","function close(focus=false){cancelSetup();cancelComparison('Comparison cancelled');pause();");
swap("el('hopeEvacPlay').addEventListener('click',()=>{if(comparison?.get().active)return;if(runFinished())reset();if(!doorsMatch()){pause();el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(playing){pause();return;}playing=true;syncPlayback();raf=root.requestAnimationFrame(frame);});",`function play(){if(setupPhase==='preparing'||!model?.study||comparison?.get().active)return;if(runFinished()){reset({autoplay:true});return;}if(!doorsMatch()){pause();el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(playing){pause();return;}playing=true;syncPlayback();raf=root.requestAnimationFrame(frame);}
el('hopeEvacPlay').addEventListener('click',play);`);
swap("if(doc.hidden){cancelComparison('Tab hidden · comparison cancelled');pause();}","if(doc.hidden){cancelSetup('Setup paused while tab was hidden · press Reset to prepare routes');cancelComparison('Tab hidden · comparison cancelled');pause();}");
swap("root.addEventListener('pagehide',()=>{cancelComparison();pause();});","root.addEventListener('pagehide',()=>{cancelSetup();cancelComparison();pause();});");
swap("get:()=>({open:scene.get().open,playing,time:model?.time,agents:","get:()=>({open:scene.get().open,playing,preparing:setupPhase==='preparing',setupPhase,time:model?.time||0,agents:");
fs.writeFileSync(file,s);console.log('Applied cooperative evacuation setup.');
