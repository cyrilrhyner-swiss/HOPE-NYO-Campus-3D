// Test the actual campus model and timer-driven tour using the integration harness.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace("this.classList={add(){},remove(){},toggle(){},contains:()=>false}","this.classList={add:(...v)=>{this.className=[...new Set([...this.className.split(/\\s+/).filter(Boolean),...v])].join(' ')},remove:(...v)=>{this.className=this.className.split(/\\s+/).filter(x=>!v.includes(x)).join(' ')},toggle:(v,f)=>{const has=this.className.split(/\\s+/).includes(v);if(f===undefined?!has:f)this.classList.add(v);else this.classList.remove(v)},contains:v=>this.className.split(/\\s+/).includes(v)}");
harness=harness.replace('let context={console,document,','let context={console,document,Event:class{constructor(type){this.type=type}},');
harness=harness.replace('redrawNow=()=>{};v8Wake=()=>{};window.__audit={','draw=()=>{};v8Pending=false;window.__audit={');
harness=harness.replace('window.__audit={meshes','window.__audit={closestMeshHit,vNorm,vSub,draft:notes=>{document.getElementById("v15Notes").value=notes;v15LensFov+=1;v15RememberDraft()},meshes');
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
let ms=0,serial=0,queue=new Map(),reduced=false;
const docEvents=new Map();
document.addEventListener=(type,listener)=>{if(!docEvents.has(type))docEvents.set(type,[]);docEvents.get(type).push(listener)};
context.clearTimeout=id=>queue.delete(id);
context.setTimeout=(fn,delay)=>{const id=++serial;queue.set(id,{fn,at:ms+delay});return id};
context.performance.now=()=>ms;
context.requestAnimationFrame=fn=>context.setTimeout(()=>fn(ms),16);
context.cancelAnimationFrame=context.clearTimeout;
let widePhotoStage=false, onPhotoWidthChange;
context.matchMedia=q=>q.includes('min-width')?{
 get matches(){return widePhotoStage},
 addEventListener(type,listener){if(type==='change')onPhotoWidthChange=listener}
}:{get matches(){return q.includes('reduced-motion')&&reduced}};
for(const file of ['hope-photo-a-veranda-repair.js','hope-photo-tank-plinths.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
context.dispatchEvent({type:'DOMContentLoaded'});
const loadAsset=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
for(const file of ['hope-simulation-sessions.js','hope-td-outdoor-vegetation.js','hope-td-outdoor-geometry.js','hope-td-outdoor.js','hope-guided-visit-v134.js','hope-geo-reference.js','hope-solar-math.js','hope-intro-airflow.js','hope-intro-weather.js','hope-intro-life.js','hope-school-tour.js'])loadAsset(file);
const tour=context.hopeSchoolTour,td=context.hopeTDOutdoor,scene=context.hopeSchoolTourScene,nav=context.hopeCampusNavigation;
function advance(time){
 const end=ms+time;for(;;){const entry=[...queue].filter(([,e])=>e.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!entry)break;ms=entry[1].at;queue.delete(entry[0]);entry[1].fn();}ms=end;
}
const snap=()=>plain(scene.capture()),pose=()=>plain(context.hopeViewBridge.capture()),original=snap();
function firstSurface(point){const eye=pose().eye;return a.closestMeshHit({origin:eye,dir:a.vNorm(a.vSub(point,eye))},a.meshes,o=>a.canRender(o))?.mesh;}
const outlines=()=>a.meshes.filter(o=>o.hopeTourOutline&&a.canRender(o));
let observations=[];const unsubscribe=tour.subscribe(s=>observations.push({...s}));
tour.start({autoplay:false});assert.equal(tour.get().id,'campus');assert(!tour.get().playing);assert(!nav.get().layers.proposed);
function current(beat){assert.equal(tour.get().beat.id,beat)}
for(const beat of ['nursery1','nursery2','nursery3']){
 tour.next();current(beat);assert.equal(tour.get().id,'nursery');
 assert(nav.get().layers.roof&&!nav.get().layers.roofA&&nav.get().layers.roofB,'only Block A is open');
}
for(const beat of ['primary1','primary2','primary3']){
 tour.next();current(beat);assert.equal(tour.get().id,'primary');
 assert(nav.get().layers.roof&&nav.get().layers.roofA&&!nav.get().layers.roofB,'only Block B is open');
}
tour.next();current('facilities');assert.equal(tour.get().id,'facilities');assert.equal(tour.get().beatTotal,1);
assert(!td.get().enabled,'the regular tour stays in the existing school grounds');
assert(nav.get().layers.roofA&&nav.get().layers.roofB&&!nav.get().layers.proposed);
for(const alias of ['toilets','garden','gardenToilet','kitchen','storage','gardenVisit','storageVisit']){tour.go(alias);current('facilities');}
tour.next();current('infrastructure');const before=pose();
const preservedPose=['eye','yaw','el','dist','fovDeg','rollDeg'];
assert.equal(tour.get().comparison,'before');assert(!before.layers.proposed);
assert(!tour.get().comparisonReady);
assert.equal(tour.get().beatTotal,2);
tour.go('rainwater');current('infrastructure');
tour.next();current('reveal');
assert(tour.get().comparisonReady&&!nav.get().layers.proposed);
for(const key of preservedPose)assert.deepEqual(pose()[key],before[key],'reveal retains '+key);
tour.setComparison('after');
assert.equal(tour.get().comparison,'after');
for(const key of preservedPose)assert.deepEqual(pose()[key],before[key],'matched comparison retains '+key);
assert(nav.get().layers.proposed);
tour.setComparison('before');assert.equal(outlines().length,0);assert(!nav.get().layers.proposed);
// Re-enter the reveal to exercise timed construction and its pause/resume.
tour.go('reveal');tour.play();advance(1250);tour.pause();
const paused=tour.get();
assert.equal(paused.comparison,'before');
assert.equal(paused.elapsed,tour.get().beat.elapsed+1250,'progress includes the preceding infrastructure beat');
advance(22000);assert.equal(tour.get().progress,paused.progress);
tour.play();advance(2500);assert.equal(tour.get().comparison,'after');
for(const key of preservedPose)assert.deepEqual(pose()[key],before[key],'automated construction retains '+key);
advance(2150);current('newClassrooms');assert(nav.get().layers.proposed);
advance(2300);
assert(nav.get().layers.roof&&nav.get().layers.roofA&&nav.get().layers.roofB&&!nav.get().layers.roofNew,
 'the plan view exposes new classrooms and keeps existing roofs');
assert(a.meshes.some(o=>o.roof&&o.v33PlanVariant==='B'));
assert(!a.meshes.some(o=>o.roof&&o.v33PlanVariant==='B'&&a.canRender(o)));
assert.equal(tour.get().comparison,null);assert.equal(outlines().length,0);
assert.equal(tour.get().beatTotal,5,'stop 6 includes a separate construction detail view');
for(const id of ['designLearning','designOpenings','designServices','designDetails','simAirflow','simRain','simSun','simLife','controlsMove','controlsPhotos','controlsSimulations']){
 tour.next();current(id);assert(nav.get().layers.proposed);
 if(id==='controlsMove')assert.equal(nav.get().navigation,'walk','entering the movement stop activates Walk');
 if(id==='controlsPhotos')assert.equal(nav.get().navigation,'orbit','leaving the movement stop restores the guided orbit');
}
tour.next();current('support');assert(tour.get().finished&&!tour.get().playing);assert.equal(tour.get().progress,1);
assert(nav.get().layers.roofNew,'the closing stop restores the new roof');
tour.play();current('campus');advance(7000);current('nursery1');
tour.stop();advance(60000);assert(!tour.get().active);assert.deepEqual(snap(),original,'exact original camera, layers, navigation and display');
const nurseryRoofs=a.meshes.filter(mesh=>mesh.roof&&mesh.cat==='existing'&&
 (mesh.v14Building==='A'||mesh.id.startsWith('EX-A'))&&a.canRender(mesh));
const opaqueRoofs=nurseryRoofs.map(mesh=>mesh.alpha);
const campusBeat=tour.chapters[0].beats[0];
tour.start();const wideCampus=snap().scene.cam;
advance(campusBeat.duration+420);current('nursery1');
const moving=snap().scene.cam;
assert.notDeepEqual(moving,wideCampus,'the classroom approach moves across the campus');
tour.pause();advance(3000);
assert.deepEqual(snap().scene.cam,moving,'pausing holds the camera mid-approach');
tour.play();advance(420);
const wideClassroom=snap().scene.cam;
assert.deepEqual(nurseryRoofs.map(mesh=>mesh.alpha),opaqueRoofs,'the roof stays solid during the approach');
advance(280);
assert.deepEqual(snap().scene.cam,wideClassroom,'the camera holds wide during the fade');
const fadedRoofs=nurseryRoofs.map(mesh=>mesh.alpha);
assert(fadedRoofs.some((opacity,index)=>opacity>0&&opacity<opaqueRoofs[index]));
tour.pause();advance(1500);
assert.deepEqual(nurseryRoofs.map(mesh=>mesh.alpha),fadedRoofs,'pausing holds the fade');
tour.play();advance(1200);
assert(!nav.get().layers.roofA&&nurseryRoofs.every(mesh=>!a.canRender(mesh)));
assert(snap().scene.cam.dist<wideClassroom.dist,'the camera moves closer after the roof fades');
assert.deepEqual(nurseryRoofs.map(mesh=>mesh.alpha),opaqueRoofs,'the fade restores mesh materials');
const closeClassroom=snap().scene.cam;
tour.stop({restore:false});
assert.deepEqual(snap().scene.cam,closeClassroom,'Explore keeps the camera');
assert(nurseryRoofs.every(mesh=>!a.canRender(mesh)),'Explore keeps the cutaway');
nav.setRoofs(true);
assert(nurseryRoofs.some(mesh=>a.canRender(mesh)),'the roof toggle still works in Explore');
scene.restore(original);
tour.start();advance(campusBeat.duration+1050);
const interrupted=snap().scene.cam;
ids.get('view').listeners.wheel.at(-1)();
advance(1500);tour.play();advance(1000);
assert.deepEqual(snap().scene.cam,interrupted,'using the camera discards the guided move');
assert.deepEqual(nurseryRoofs.map(mesh=>mesh.alpha),opaqueRoofs,'camera input clears the temporary fade');
tour.stop();
tour.start({index:'reveal',autoplay:true});tour.setComparison('after');tour.stop({restore:false});advance(10000);assert.equal(outlines().length,0);scene.restore(original);
reduced=true;tour.start();assert(!tour.get().playing);
tour.go('nursery1');assert(!nav.get().layers.roofA&&snap().scene.cam.dist===closeClassroom.dist,'reduced motion cuts directly to the cutaway');
tour.go('reveal');tour.setComparison('after');assert.equal(outlines().length,0);tour.stop();reduced=false;
td.open('station:crops');td.clean(true);const inOutdoor=snap();tour.start({autoplay:false});assert(!td.get().enabled);tour.stop();
assert(td.get().enabled);assert.equal(td.get().mode,'station:crops');assert(td.get().clean);assert.deepEqual(snap(),inOutdoor);td.close();
tour.start({autoplay:false});td.open('pitch');assert(!tour.get().active);td.close();assert.deepEqual(snap(),original);
tour.start({autoplay:false});nav.project('B');assert(!tour.get().active);assert(nav.get().layers.proposed);
scene.restore(original);tour.start({autoplay:false});tour.go('reveal');tour.setComparison('after');tour.next();assert.equal(outlines().length,0);tour.stop();
assert.equal(a.meshes.filter(o=>o.hopeTourOutline).length,3,'fixed number of reusable outline meshes');
// Project each actual roof and veranda corner through the same camera math as
// the renderer, including the stage left by a phone sheet or desktop rail.
const modelCanvas=ids.get('view'),project=context.hopeR28Proposal.getData();
for(const [width,height] of [[360,440],[920,840],[460,320]]){
 modelCanvas.clientWidth=width;modelCanvas.clientHeight=height;tour.start({index:'reveal',autoplay:false});
 const camera=snap().scene, {yaw,el,t,dist}=camera.cam,sy=Math.sin(yaw),cy=Math.cos(yaw),se=Math.sin(el),ce=Math.cos(el);
 const yTan=Math.tan(camera.fov*Math.PI/360),xTan=yTan*width/height;
 for(const bounds of [project.roof,project.veranda]){
  for(const x of [bounds[0],bounds[2]])for(const z of [bounds[1],bounds[3]])for(const y of [0,context.hopeR28Proposal.roofHeightAt(z)]){
   const dx=x-t[0],dy=y-t[1],dz=z-t[2],radial=dx*sy+dz*cy,depth=dist-(ce*radial+se*dy);
   assert(depth>0&&Math.abs((dx*cy-dz*sy)/(depth*xTan))<1&&Math.abs((ce*dy-se*radial)/(depth*yTan))<1,'actual option B fits '+width+' x '+height);
  }
 }
 tour.setComparison('after');const afterCamera=snap().scene;
 assert.deepEqual(afterCamera.cam,camera.cam);
 for(const [x0,z0,x1,z1] of project.rooms){const at=firstSurface([(x0+x1)/2,3.7,(z0+z1)/2]);assert.equal(at.v33PlanVariant,'B','visible roof bay at '+width);}
 tour.stop();
}
context.HOPEGuidedVisit.start();tour.start({autoplay:false});assert(!context.HOPEGuidedVisit.get().active);context.HOPEGuidedVisit.start();assert(!tour.get().active);context.HOPEGuidedVisit.stop();assert.deepEqual(snap(),original);
// Let the ordinary tour advance through every chapter on the production timer.
const autoOrder=[];
const leaveAutoplay=tour.subscribe(state=>{if(state.active&&autoOrder.at(-1)!==state.beat.id)autoOrder.push(state.beat.id)});
tour.start();
assert(tour.get().playing,'ordinary playback starts immediately');
advance(tour.chapters.reduce((total, chapter)=>total+chapter.duration,0));
assert.deepEqual(autoOrder,['campus','nursery1','nursery2','nursery3','primary1','primary2','primary3','facilities','infrastructure','reveal','newClassrooms','designLearning','designOpenings','designServices','designDetails','simAirflow','simRain','simSun','simLife','controlsMove','controlsPhotos','controlsSimulations','support']);
assert(tour.get().finished&&!tour.get().playing);
tour.stop();leaveAutoplay();
assert.equal(tour.get().total,9);

const openings=()=>plain([0,1,2].map(index=>context.hopeAirflowScene.roomOpenings(index).map(o=>o.kind==='window' ? context.hopeWindowSashes.isOpen(o.id) : context.hopeDoorControls.isOpen(o.doorKey))));
const previewMeshes=key=>a.meshes.filter(mesh=>mesh[key]&&mesh.n&&a.canRender(mesh));
const rainState=()=>plain(context.HopeRainModel.getAnimationState());
const originalOpenings=openings();
tour.start({index:'simAirflow',autoplay:true});
const beforeRain=rainState();
advance(3100);
assert(previewMeshes('hopeIntroAirflow').length>0,'the airflow preview uses real 3D flow traces');
assert.notDeepEqual(openings(),originalOpenings,'the preview changes the actual windows and doors');
tour.next();current('simRain');
assert.equal(previewMeshes('hopeIntroAirflow').length,0,'leaving airflow hides the traces');
assert.deepEqual(openings(),originalOpenings,'leaving airflow restores every window and door');
assert(context.HopeIntroWeather.isRaining());
const startingProgress=rainState().eventProgress;
advance(1800);
assert(rainState().eventProgress>startingProgress,'the rainwater preview advances along the pipes');
tour.pause();
const pausedRain=rainState();
advance(1600);
assert.deepEqual(rainState(),pausedRain,'pausing the tour freezes the storm');
tour.play();
advance(1800);
assert(rainState().eventProgress>pausedRain.eventProgress,'resuming the tour continues the storm');
tour.next();current('simSun');
assert(!context.HopeIntroWeather.isRaining());
assert.deepEqual(rainState(),beforeRain,'leaving Rainwater restores the prior storm state');
const morning=context.HopeIntroWeather.getSunState().minutes;
advance(2500);
assert(context.HopeIntroWeather.getSunState().minutes>morning,'the solar preview advances through the day');
tour.next();current('simLife');
assert.equal(context.HopeIntroWeather.getSunState(),null,'leaving Sunlight restores normal shading');
const startingPupils=previewMeshes('hopeIntroChildren');
assert(startingPupils.length>0,'Living School draws pupils');
const firstGeometry=Array.from(startingPupils[0].raw);
advance(1800);
assert.notDeepEqual(Array.from(startingPupils[0].raw),firstGeometry,'pupils move during the preview');
tour.stop();
assert.equal(previewMeshes('hopeIntroChildren').length,0,'Exit clears the Living School meshes');
assert.deepEqual(snap(),original,'Exit after the simulation sequence restores the original view');

tour.start();advance(1250);
ids.get('view').listeners.wheel.at(-1)();
const visitorPause=tour.get();
assert(visitorPause.freeCamera&&!visitorPause.playing,'manual orbit pauses the guided visit');
advance(10000);assert.equal(tour.get().elapsed,1250);
tour.play();advance(1000);assert(tour.get().freeCamera&&tour.get().playing);
document.hidden=true;for(const listener of docEvents.get('visibilitychange')||[])listener();
advance(15000);assert.equal(tour.get().elapsed,2250,'the intro does not advance out of sight');
document.hidden=false;tour.play();advance(4750);
current('nursery1');assert(!tour.get().freeCamera,'the next stop frames itself after the visitor resumes');
tour.stop();
let solar={enabled:true,playing:true,minutes:588};
context.hopeSunSimulation={get:()=>({...solar}),close:()=>{solar.playing=false},suspend:()=>{solar.enabled=false},set:s=>Object.assign(solar,s),play:()=>{solar.playing=true}};
tour.start({autoplay:false});assert(!solar.enabled&&!solar.playing);tour.stop();assert.deepEqual(solar,{enabled:true,playing:true,minutes:588});
const priorCount=observations.length;unsubscribe();tour.start({autoplay:false});tour.stop();assert.equal(observations.length,priorCount);

// Boot the published controls. The shared lightweight parser flattens HTML, so
// offer simple containment/focus hooks and scope the comparison to its buttons.
El.prototype.contains=function(node){while(node){if(node===this)return true;node=node.parentElement}return false};
El.prototype.getClientRects=function(){return this.hidden?[]:[this.getBoundingClientRect()]};
const queryAll=El.prototype.querySelectorAll;
El.prototype.querySelectorAll=function(selector){
 if(this.id==='hopeSchoolTourCompare'&&selector==='button')return els.filter(node=>node.dataset.tourState);
 if(this.id==='hopeSchoolTourPhotoPairs'&&selector==='button')return this.children.map(pair=>pair.children[0].children[1]);
 return queryAll.call(this,selector);
};
const progressIntervals=new Map();
context.setInterval=fn=>{const id=++serial;progressIntervals.set(id,fn);return id};
context.clearInterval=id=>progressIntervals.delete(id);
context.location.search='?tour=school';
const uiAsset=[...html.matchAll(/<script\b[^>]*\ssrc="([^"?]+)(?:\?[^"]*)?"[^>]*>/g)].map(m=>m[1]).find(src=>src==='assets/hope-school-tour-ui.js');
assert(uiAsset,'the page loads the guided tour controls');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',uiAsset),'utf8'),context);
const control=id=>ids.get('hopeSchoolTour'+id);
const galleryCards=()=>control('Photos').children;
function activate(node){
 assert(node?.listeners.click?.length,'the control uses its production click handler');
 node.focus();
 for(const handler of node.listeners.click)handler({target:node});
}
function escape(){
 let handled=false;
 windowEvents.get('keydown').at(-1)({key:'Escape',preventDefault(){handled=true},stopImmediatePropagation(){}});
 assert(handled);
}
assert(tour.get().active&&tour.get().playing,'the published shared tour URL starts playback');
assert.equal(document.activeElement,control('Panel'));
assert(document.body.classList.contains('hope-tour-welcome'));
assert.equal(control('Title').textContent,'Welcome to NYO School');
assert.equal(control('Next').textContent,'Begin tour');
assert(control('SceneNext').hidden,'the centered welcome already has a primary button');
assert(!control('Place').hidden&&!control('WelcomeHint').hidden);
const beforeTick=control('Meter').value;
advance(2200);for(const paintProgress of progressIntervals.values())paintProgress();
assert(control('Meter').value>beforeTick);
tour.stop();
activate(control('Launch'));
assert.equal(tour.get().beat.id,'campus');
assert(!tour.get().playing&&control('Play').hidden,'manual entry has one primary welcome action');
advance(8000);
assert.equal(tour.get().beat.id,'campus','the welcome waits for the visitor to begin');
activate(control('Next'));
assert.equal(tour.get().index,1,'Begin tour opens the first classroom stop');
assert(tour.get().playing,'Begin tour starts the guided camera sequence');
tour.stop();
tour.start();
activate(control('Stops'));
assert(!tour.get().playing&&!control('StopsPanel').hidden);
assert.equal(control('Stops').getAttribute('aria-expanded'),'true');
const facilitiesButton=control('StopsPanel').children.find(button=>button.dataset.tourStop==='facilities');
activate(facilitiesButton);
assert.equal(tour.get().id,'facilities');current('facilities');assert(control('StopsPanel').hidden);
assert(!document.body.classList.contains('hope-tour-welcome'));
assert(control('Place').hidden&&control('WelcomeHint').hidden);
assert.equal(facilitiesButton.getAttribute('aria-current'),'step');
assert.equal(document.activeElement,control('Stops'));
const facilitiesPhotos=['garden','gardenToilet','storage','toilets','kitchen'];
assert.deepEqual(galleryCards().map(button=>button.dataset.tourPhoto),facilitiesPhotos,'all five facilities have photographs visible in one stop');
assert.equal(context.hopeSchoolTourPhoto('kitchen',{original:true}).reviewKey,'wa27_0023','the kitchen reference matches the exterior views');
const gardenCard=galleryCards()[0],storageCard=galleryCards()[2];
const photoReview=context.hopePhotoReview;
const openTourPhoto=(key,beforeOpen)=>{
 if(!beforeOpen(()=>photoReview.close()))return;
 assert(photoReview.select(key),'the requested tour reference is in Photos');
};
context.hopeProgressiveLoading={openTourPhoto};
activate(storageCard);
assert(!control('Photo').hidden&&!tour.get().playing);
assert(control('SceneNext').hidden,'the scene shortcut stays out of the way while inspecting a photo');
assert.equal(control('Image').src,context.hopeSchoolTourPhoto('storage',{original:true}).src);
escape();assert(control('Photo').hidden);assert.equal(document.activeElement,storageCard);
activate(gardenCard);assert.equal(document.activeElement,control('PhotoClose'));
activate(control('PhotoClose'));assert.equal(document.activeElement,gardenCard);
activate(galleryCards()[1]);
assert(!control('PhotoCompare').hidden,'the garden toilets original has a comparison action');
activate(control('PhotoCompare'));
assert.equal(a.view().currentPhoto,'wa27_0030');
escape();current('facilities');
assert.equal(document.activeElement,galleryCards()[1]);
const content=control('Content');
content.scrollHeight=1300;
activate(control('Play'));advance(1325);
content.listeners.touchstart.at(-1)({touches:[{clientX:20,clientY:120}]});
content.listeners.touchmove.at(-1)({touches:[{clientX:40,clientY:116}]});
assert(tour.get().playing,'a horizontal gesture through the story does not pause it');
content.listeners.touchmove.at(-1)({touches:[{clientX:20,clientY:95}]});
assert(!tour.get().playing,'a scroll through the tour content pauses playback');
content.scrollTop=42;
const facilitiesView=pose(),facilitiesTime=tour.get().elapsed;
activate(storageCard);activate(control('PhotoCompare'));
assert(tour.get().photoReview&&!tour.get().active&&!control('PhotoDock').hidden);
assert.equal(document.activeElement,control('PhotoReturn'));
const storageKey=context.hopeSchoolTourPhoto('storage').reviewKey;
assert.equal(a.view().currentPhoto,storageKey);
const savedView=plain(a.v15Store.getSaved(storageKey)??null);
a.draft('Storage note from the photo handoff');
const draft=plain(a.v15Drafts.get(storageKey));
advance(16000);escape();current('facilities');
assert(!tour.get().playing&&control('PhotoDock').hidden);
assert.equal(tour.get().elapsed,facilitiesTime,'return retains time spent at the stop');
assert.deepEqual(pose(),facilitiesView,'return restores the exact paused camera and layers');
assert.equal(content.scrollTop,42);
assert.deepEqual(galleryCards().map(button=>button.dataset.tourPhoto),facilitiesPhotos);
assert.equal(document.activeElement,galleryCards()[2]);
assert.deepEqual(plain(a.v15Drafts.get(storageKey)),draft);
assert.deepEqual(plain(a.v15Store.getSaved(storageKey)??null),savedView);
assert.equal(control('Next').textContent,'Next stop');
assert(!control('SceneNext').hidden);
assert.equal(control('SceneNext').textContent,control('Next').textContent);
activate(control('SceneNext'));current('infrastructure');
assert.deepEqual(galleryCards().map(button=>button.dataset.tourPhoto),['tank','tankGarden']);
activate(galleryCards()[1]);activate(control('PhotoCompare'));
assert.equal(a.view().currentPhoto,'wa27_0028');
escape();current('infrastructure');
activate(control('Back'));current('facilities');
activate(control('Play'));assert(tour.get().playing);
ids.get('view').listeners.wheel.at(-1)();
assert.match(control('Scene').textContent,/paused/i);
activate(control('Play'));assert(tour.get().playing&&tour.get().freeCamera);
assert.doesNotMatch(control('Scene').textContent,/paused/i);
activate(control('Play'));assert(!tour.get().playing);
activate(control('Close'));assert(!tour.get().active);assert(control('Panel').hidden);
assert.equal(document.activeElement,control('Launch'));
assert.deepEqual(snap(),original,'explicit exit restores the original viewer');
assert.equal(progressIntervals.size,0,'progress polling stops once the visitor leaves');

let pendingSimulation;
let closeCount=0;
const closeSimulation=()=>{closeCount++;};
context.hopeProgressiveLoading={openTourPhoto,openSimulation(action, beforeOpen, onFailure){pendingSimulation={action,beforeOpen:()=>beforeOpen(closeSimulation),onFailure}}};
const simulationChoices=()=>control('Guide').children.map(button=>button.children.at(-1).textContent);
const simulationChoice=action=>control('Guide').children.find(button=>button.dataset.tourGuideAction===action);
activate(control('Launch'));activate(control('Stops'));
assert(control('SceneNext').hidden,'the stops menu suspends the scene shortcut');
const stopLink=id=>control('StopsPanel').children.find(button=>button.dataset.tourStop===id);
activate(stopLink('designDetails'));current('designDetails');
assert.equal(stopLink('designDetails').getAttribute('aria-current'),'step');
assert.equal(stopLink('newClassrooms').getAttribute('aria-current'),null,'one navigation item is current');
assert(!control('PlanDetail').hidden);
const protectedPlan='documents/source-omitted.html';
assert.equal(control('PlanDetail').href,protectedPlan+'#page=25');
assert(fs.statSync(path.join(__dirname,'../dist',protectedPlan)).isFile());
assert.equal(control('PlanLabel').textContent,'Illustrative ramp detail · A‑401');
assert.equal(control('PlanNote').textContent,'Location and levels to be confirmed.');
assert.equal(control('PlanDetail').getAttribute('aria-labelledby'),control('PlanLabel').id);
assert.equal(control('PlanDetail').getAttribute('aria-describedby'),control('PlanNote').id);
assert(fs.existsSync(path.join(__dirname,'../dist',control('PlanImage').src)));
context.HOPEDocuments={language:'de',sections:[{id:'ramp',href:protectedPlan+'#page=25'}]};
tour.go('designServices');
tour.go('designDetails');
assert.equal(control('PlanDetail').href,context.HOPEDocuments.sections[0].href);
assert.equal(control('PlanDetail').hreflang,'de');
delete context.HOPEDocuments;
tour.go('controlsMove');current('controlsMove');
assert(control('PlanDetail').hidden,'the ramp drawing appears only at the construction details stop');
assert.equal(tour.get().moveMode,'walk');
assert.equal(document.activeElement,ids.get('view'),'keyboard movement is available immediately');
assert.equal(simulationChoice('walk').getAttribute('aria-pressed'),'true');
activate(simulationChoice('orbit'));
assert.equal(tour.get().moveMode,'orbit');
assert(tour.get().active&&!tour.get().playing,'move mode switches work within the tour');
activate(simulationChoice('walk'));
assert.equal(nav.get().navigation,'walk');
activate(control('SceneNext'));current('controlsPhotos');
assert.equal(nav.get().navigation,'orbit');
const guideView=pose();
const curatedPhotos=['nursery','classroom','storage','gardenPath'];
const pairCards=()=>control('PhotoPairs').children;
const currentPair=()=>pairCards().find(pair=>pair.dataset.current==='true');
const pairButton=key=>pairCards().find(pair=>pair.dataset.tourPhoto===key).children[0].children[1];
assert(!control('PhotoStage').hidden&&control('Gallery').hidden);
assert.deepEqual(pairCards().map(pair=>pair.dataset.tourPhoto),curatedPhotos);
const pairImageSources=pair=>pair.children[1].children.map(frame=>frame.children[0].src);
const expectedPairImageSources=pair=>{
 const photo=context.hopeSchoolTourPhoto(pair.dataset.tourPhoto);
 return [photo.comparisonSrc,photo.modelSrc];
};
assert.equal(control('PhotoStage').dataset.layout,'single');
assert.deepEqual(pairImageSources(pairCards()[0]),expectedPairImageSources(pairCards()[0]));
assert(pairCards().slice(1).every(pair=>pairImageSources(pair).every(src=>!src)),'compact entry defers both images of every hidden pair');
for(const pair of pairCards())for(const source of expectedPairImageSources(pair)){
 assert(fs.existsSync(path.join(__dirname,'../dist',source)),'both comparison images must be shipped');
}
widePhotoStage=true;onPhotoWidthChange();
assert.equal(control('PhotoStage').dataset.layout,'grid');
for(const pair of pairCards())assert.deepEqual(pairImageSources(pair),expectedPairImageSources(pair));
pairButton('storage').focus();
widePhotoStage=false;onPhotoWidthChange();
assert.equal(currentPair().dataset.tourPhoto,'storage','the newly compact gallery keeps the focused comparison visible');
tour.go('controlsMove');tour.go('controlsPhotos');
assert(pairCards().slice(1).every(pair=>pairImageSources(pair).every(src=>!src)));
assert.equal(currentPair().dataset.tourPhoto,curatedPhotos[0]);
assert.equal(control('PhotoPage').textContent,'1 / 4');
tour.play();
const tickComparison=()=>{for(const update of progressIntervals.values())update()};
const pairDuration=tour.get().beat.duration/curatedPhotos.length;
for(const key of curatedPhotos.slice(1)){
 advance(pairDuration);tickComparison();assert.equal(currentPair().dataset.tourPhoto,key,'autoplay shows each comparison in the compact gallery');
}
activate(control('PhotoNext'));
assert(!tour.get().playing);advance(pairDuration);tickComparison();
assert.equal(currentPair().dataset.tourPhoto,curatedPhotos[0],'manual paging holds the selected pair');
tour.play();tickComparison();
assert.equal(currentPair().dataset.tourPhoto,curatedPhotos[0],'resuming keeps the selected pair');
tour.pause();
activate(control('PhotoNext'));
assert.equal(currentPair().dataset.tourPhoto,curatedPhotos[1]);
activate(control('PhotoPrevious'));activate(control('PhotoPrevious'));
assert.equal(currentPair().dataset.tourPhoto,curatedPhotos[3]);
const chooseComparison=key=>activate(pairButton(key));
const curatedKeys=curatedPhotos.map(key=>context.hopeSchoolTourPhoto(key).reviewKey);
for(const [i,key] of curatedPhotos.entries()){
 chooseComparison(key);
 assert(control('PhotoStage').hidden,'the original comparison remains available from its optional interactive action');
 assert.equal(a.view().currentPhoto,curatedKeys[i]);
 assert(!control('PhotoChoice').hidden);
 assert.deepEqual([...control('PhotoChoice').options].map(option=>option.value),['',...curatedKeys]);
 assert.equal(control('PhotoChoice').value,curatedKeys[i]);
 if(i===0){
  control('PhotoChoice').value=curatedKeys[3];
  control('PhotoChoice').listeners.change.at(-1)();
  assert.equal(a.view().currentPhoto,curatedKeys[3]);
  assert(photoReview.select(curatedKeys[2]));
  assert.equal(control('PhotoChoice').value,curatedKeys[2]);
 }
 activate(control('PhotoReturn'));current('controlsPhotos');
 assert.deepEqual(pose(),guideView);
 assert.equal(currentPair().dataset.tourPhoto,key);
 assert.equal(document.activeElement,pairButton(key));
 assert.deepEqual(pairImageSources(currentPair()),expectedPairImageSources(currentPair()));
 assert(pairCards().filter(pair=>pair!==currentPair()).every(pair=>pairImageSources(pair).every(src=>!src)),
  'returning from the interactive model loads the restored comparison alone');
}
chooseComparison('classroom');
ids.get('closeCompare').listeners.click.at(-1)({preventDefault(){},stopImmediatePropagation(){}});
current('controlsPhotos');assert(tour.get().active&&!a.view().compareOpen);
assert.deepEqual(pose(),guideView,'the native Photos close restores the same tour stop');
escape();
assert(!tour.get().active&&document.activeElement===control('Launch'),'Escape restores keyboard focus from the comparison stage');
tour.start({index:'controlsPhotos',autoplay:false});
chooseComparison('gardenPath');activate(control('PhotoExit'));
assert(!tour.get().active&&!tour.get().photoReview&&a.view().compareOpen,'leaving the tour keeps Photos open');
assert.equal(document.activeElement,ids.get('closeCompare'));
photoReview.close();scene.restore(original);tour.start({index:'controlsPhotos',autoplay:false});
activate(control('Stops'));activate(stopLink('controlsSimulations'));
assert.deepEqual(control('Guide').children.map(button=>button.dataset.tourGuideAction),['evacuation','construction','lighting']);
tour.go('simRain');
assert.deepEqual(simulationChoices(),['Try the rainwater controls']);
activate(simulationChoice('rain'));
assert.equal(pendingSimulation.action,'rain');
assert(tour.get().active&&!tour.get().playing,'tapping a shortcut holds the tour at the guide');
tour.go('controlsPhotos');
assert.equal(pendingSimulation.beforeOpen(),false,'navigation away suppresses the pending shortcut');
assert.equal(closeCount,0);
function openSimulation(beat,action){
 tour.go(beat);activate(simulationChoice(action));
 assert.equal(pendingSimulation.action,action);
 const sunBefore = action==='sun' && context.HopeIntroWeather.getSunState();
 const handoff = pendingSimulation.beforeOpen();
 if(sunBefore)assert.deepEqual(plain(handoff.sunlight),plain(sunBefore),'Sun starts at the preview time');
 else assert.equal(handoff,true);
 assert.equal(tour.get().simulation,action);
 assert(!tour.get().active&&control('Panel').hidden&&!control('SimulationDock').hidden,'successful handoff shows the tour controls beside the simulation');
 assert.equal(control('SimulationTip').textContent,tour.get().simulationTip,'the try-it instruction survives entering the simulator');
 assert.match(tour.get().simulationTip,/\S/);
 assert.deepEqual(plain(context.hopeSimulationSessions.active()),[],'the tour relinquishes its exclusive scene');
}
openSimulation('simAirflow','airflow');
const beforeLesson = pose();
assert.equal(previewMeshes('hopeIntroAirflow').length,0,'opening the full lesson removes preview traces');
context.hopeSimulationView.zoom(1);
assert.notDeepEqual(pose(),beforeLesson);
activate(control('SimulationReturn'));current('simAirflow');
assert(tour.get().active&&!tour.get().playing&&control('SimulationDock').hidden);
assert.deepEqual(pose(),beforeLesson,'Go back restores the preview camera');
assert.equal(document.activeElement,simulationChoice('airflow'),'Go back focuses the lesson launcher');
assert.equal(closeCount,1,'Back to tour closes the standalone simulation');
openSimulation('simRain','rain');
activate(control('SimulationNext'));current('simSun');
assert(tour.get().active&&!tour.get().playing&&control('SimulationDock').hidden);
assert.equal(closeCount,2,'Next simulation closes the standalone simulation');
openSimulation('simLife','living');
assert.equal(control('SimulationNext').textContent,'Continue tour');
activate(control('SimulationNext'));current('controlsMove');
assert.equal(closeCount,3);
assert.equal(nav.get().navigation,'walk');
openSimulation('simSun','sun');
activate(control('SimulationExit'));
assert.equal(closeCount,4,'Exit closes the standalone simulation');
assert(!tour.get().active&&!tour.get().simulation&&control('SimulationDock').hidden);
assert.deepEqual(snap(),original,'Exit from a full simulation restores the original visitor scene');
activate(control('Launch'));
openSimulation('controlsSimulations','evacuation');
assert(tour.get().simulationFromGallery);
assert.match(control('SimulationTip').textContent,/Compare all/);
assert.equal(control('SimulationNext').textContent,'Continue tour');
activate(control('SimulationReturn'));current('controlsSimulations');
assert(!tour.get().playing && !tour.get().simulation);
openSimulation('controlsSimulations','construction');
activate(control('SimulationNext'));current('support');
assert(control('SceneNext').hidden);
activate(control('Close'));
assert.equal(closeCount,6);
assert.deepEqual(snap(),original,'the gallery simulator restores the original visitor scene');

activate(control('Launch'));
tour.go('simSun');tour.play();advance(2100);tour.pause();
const sunlightBefore=context.HopeIntroWeather.getSunState();
const elapsedBefore=tour.get().elapsed;
activate(simulationChoice('sun'));
assert.deepEqual(plain(pendingSimulation.beforeOpen().sunlight),plain(sunlightBefore));
advance(3200);
escape();current('simSun');
assert(!tour.get().playing&&!tour.get().simulation);
assert.equal(tour.get().elapsed,elapsedBefore,'Escape preserves the tour clock');
assert.deepEqual(plain(context.HopeIntroWeather.getSunState()),plain(sunlightBefore),'Escape restores the same time in the Sun preview');
assert.equal(document.activeElement,simulationChoice('sun'));

openSimulation('simRain','rain');
let clickedClose=false;
windowEvents.get('click').at(-1)({target:{closest:selector=>selector.includes('.rain-close')},preventDefault(){clickedClose=true},stopImmediatePropagation(){}});
assert(clickedClose&&!tour.get().simulation,'the native close returns to the tour');
current('simRain');

openSimulation('simAirflow','airflow');
pendingSimulation.onFailure();
current('simAirflow');
assert(!tour.get().simulation,'an opening failure returns control to the same tour stop');
activate(control('Close'));

reduced=true;activate(control('Launch'));
assert(tour.get().active&&!tour.get().playing&&control('Play').hidden);
activate(control('Next'));current('nursery1');
escape();assert(!tour.get().active);assert.equal(document.activeElement,control('Launch'));
reduced=false;activate(control('Launch'));activate(control('Next'));assert(tour.get().playing);
tour.go('reveal');
const compare=control('Compare'),afterChoice=els.find(node=>node.dataset.tourState==='after');
afterChoice.closest=()=>afterChoice;
for(const handler of compare.listeners.click)handler({target:afterChoice});
assert.equal(tour.get().comparison,'after');assert(!tour.get().playing);
const exploreCamera=pose();activate(control('Explore'));
assert(!tour.get().active&&nav.get().layers.proposed);
for(const key of ['eye','yaw','el','dist','fovDeg'])assert.deepEqual(pose()[key],exploreCamera[key],'Explore keeps '+key);
assert.equal(progressIntervals.size,0);

tour.start({index:'primary2',autoplay:true});current('primary2');
const primaryCard=galleryCards()[0];
assert.equal(primaryCard.children[0].src,context.hopeSchoolTourPhoto('classroom').src);
assert(!control('Gallery').hidden,'the current photograph is visible immediately');
activate(primaryCard);
assert(!tour.get().playing&&!control('Photo').hidden);
advance(16000);current('primary2');
escape();assert(control('Photo').hidden);
activate(control('Next'));current('primary3');
assert.deepEqual(galleryCards().map(button=>button.dataset.tourPhoto),['primaryThree']);
for(const chapter of tour.chapters)for(const beat of chapter.beats){
 tour.go(beat.id);
 assert(!control(beat.guide==='photos'?'PhotoStage':'Gallery').hidden,beat.id+' visibly includes an original site photo');
 const keys=beat.photos||[beat.photo];
 for(const key of keys)for(const original of [false,true]){
  const photo=context.hopeSchoolTourPhoto(key,{original});
  assert(photo?.alt&&photo.label&&fs.existsSync(path.join(__dirname,'../dist',photo.src)),key+' resolves to an included photo asset');
 }
 if(beat.reference)assert.match(control('PhotoLabel').textContent,/Existing school · Reference photo/);
}
tour.stop();
console.log('PASS 23 guided beats with photo placeholders, Photos return, touch-scroll pause, construction details, walk mode, scene navigation and simulation handoffs.');
`;
new Function('require','__dirname','process',harness+tests)(require,__dirname,process);
