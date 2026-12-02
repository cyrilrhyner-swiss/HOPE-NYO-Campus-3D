// Execute the real exported input handlers after the guarded patch. No DOM/GPU layout claim.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {patch}=require('./patch_simulation_navigation_v121.cjs');
const file=process.argv[2]||path.join(__dirname,'../dist/index.html'),base=fs.readFileSync(file,'utf8'),html=patch(base);
assert.equal(patch(html),html,'guarded transform is idempotent');
const projection=html.slice(html.indexOf('function hopePhoneSimulationActive('),html.indexOf('function cameraMatrix()'));
const source=projection+'\n'+html.slice(html.indexOf("let v50PointerMode='orbit';"),html.indexOf('// Photo alignment keeps'));
assert(source.includes('// V121: continuous touch pan'));
const handlers={},pivots=[],calls=[];
const canvas={clientWidth:390,clientHeight:510,listeners:handlers,addEventListener(t,f){(handlers[t]||=[]).push(f)},getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){},classList:{add(){},remove(){}}};
const context={console,Math,Map,Number,performance:{now:()=>0},canvas,document:{pointerLockElement:null,getElementById:()=>({textContent:''})},window:{},cam:{yaw:.7,el:.4,dist:30,t:[30,2,30]},dest:null,drag:null,touchDist:0,v15Editing:false,nav:{mode:'orbit',speed:1,eye:[0,0,0],keys:new Set(),velocity:[0,0,0]},savedOrbit:null,cadTool:{mode:null},entities:{},clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),navRight:()=>[-1,0,0],navForward:()=>[0,0,-1],v21UsesStandardPhotoProjection:()=>false,lookFree(dx,dy){this.cam.yaw+=dx*.0062;this.cam.el+=dy*.0057},freeDolly(d){calls.push(['dolly',d])},moveNavigationEye(...d){calls.push(['move',...d])},setActiveView(){},hopeTrackCameraGesture(){},activeCameraKey:"",v8Wake(){},redrawNow(){},goView(){calls.push(['overview'])},setOrbitPivot(pos){pivots.push(pos)},pickAt:()=>({pos:[3,2,1],object:'wall'}),screenPoint:()=>null,setNavigationMode(mode){context.nav.mode=mode},stopV8Tour(){},resetStick(){},resetLookStick(){},resetWalkJump(){},updateNavReadout(){},v15LensFov:46,v15LensRoll:0,v21StandardPresetActive:false};
vm.createContext(context);vm.runInContext(source+'\nwindow.__input={pointers,getMoved:()=>isMoved,getHeld:()=>pointerGestureHeld};',context);
let clock=0;function fire(type,id,x,y,extra={}){clock+=20;const event={type,pointerId:id,clientX:x,clientY:y,buttons:type==='pointerup'?0:1,button:0,timeStamp:clock,shiftKey:false,preventDefault(){},...extra};for(const fn of handlers[type]||[])fn(event);}
function reset(){context.cam={yaw:.7,el:.4,dist:30,t:[30,2,30]};context.window.hopeSimulationView.setMode('orbit');calls.length=0;}
fire('pointerdown',1,200,200);fire('pointerup',1,200,200);fire('click',1,200,200);assert.equal(pivots.length,1,'short click moves orbit pivot');
reset();fire('pointerdown',1,200,200);fire('pointermove',1,240,225);const draggedYaw=context.cam.yaw;fire('pointerup',1,240,225);fire('click',1,240,225);assert.notEqual(draggedYaw,.7,'one finger rotates');assert.equal(pivots.length,1,'drag never moves pivot');
fire('pointerdown',1,200,200);clock+=500;fire('pointerup',1,200,200);fire('click',1,200,200);assert.equal(pivots.length,1,'hold never moves pivot');
reset();fire('pointerdown',1,150,200);fire('pointerdown',2,250,200);fire('pointermove',1,170,210);fire('pointermove',2,270,210);
assert.notDeepEqual(context.cam.t,[30,2,30],'two-finger translation pans target');assert.equal(context.cam.yaw,.7,'two-finger movement does not orbit');assert(Math.abs(context.cam.dist-30)<1e-9,'equal translation keeps zoom unchanged');
const beforePinch=context.cam.dist;fire('pointermove',1,130,210);fire('pointermove',2,310,210);assert(context.cam.dist<beforePinch,'fingers moving apart zoom in');
fire('pointerup',2,310,210);const beforeResume=context.cam.yaw;fire('pointermove',1,140,210);assert(Math.abs(context.cam.yaw-beforeResume-.062)<1e-10,'lifting one finger rebases smooth one-finger orbit');fire('pointerup',1,140,210);fire('click',1,140,210);assert.equal(pivots.length,1,'multi-touch never moves pivot');
reset();context.window.hopeSimulationView.setMode('pan');fire('pointerdown',1,200,200);fire('pointermove',1,220,215);fire('pointerup',1,220,215);assert.notDeepEqual(context.cam.t,[30,2,30],'Pan mode gives one-finger pan');assert.equal(context.cam.yaw,.7);
reset();fire('pointerdown',1,200,200);fire('pointercancel',1,200,200);fire('click',1,200,200);assert.equal(pivots.length,1,'cancel does not pick');assert.equal(context.window.__input.pointers.size,0);
reset();fire('pointerdown',1,200,200);fire('pointermove',1,225,225,{buttons:2});fire('pointerup',1,225,225);assert.notDeepEqual(context.cam.t,[30,2,30],'desktop right-drag still pans');
const preZoom=context.cam.dist;fire('wheel',1,0,0,{deltaY:-120});assert(context.cam.dist<preZoom,'desktop wheel zoom remains available');
context.window.hopeSimulationView.setPreset('assembly');assert.deepEqual(Array.from(context.cam.t),[35,0,23]);assert.equal(context.nav.mode,'orbit');assert.deepEqual(calls,[],'camera view changes never call simulation lifecycle/physics');
const current=JSON.parse(JSON.stringify(context.cam));context.window.hopeSimulationView.setPreset('unknown');assert.equal(JSON.stringify(context.cam),JSON.stringify(current));
console.log('PASS: real v121 input handlers: one-finger orbit/Pan, centroid pan+pinch, clean finger handover, click/hold/drag/cancel pivot rules, desktop pan/wheel, camera-only presets.');

// The shared phone sheet leaves an independent stage. Verify the world point at
// the old pinch midpoint still projects to the new midpoint using the actual
// zoom and pan handlers. The projection and touch coordinates are canvas-local.
context.document.body={classList:{contains:key=>key==='hopePhoneSim'}};
context.navRight=()=>[1,0,0];
reset();context.cam.yaw=0;context.cam.el=0;
canvas.getBoundingClientRect=()=>({left:7,top:60,width:390,height:510});
const halfTangent=vm.runInContext('hopeViewHalfTangent(46,390/510)',context);
const expected=2*context.cam.dist*halfTangent/510;
context.window.hopeSimulationView.setMode('pan');
fire('pointerdown',3,135,206);fire('pointermove',3,151,220);fire('pointerup',3,151,220);
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' differs from '+b);
near(context.cam.t[0],30-16*expected);near(context.cam.t[1],2+14*expected);
const stagePoint=(x,y)=>{
 const scale=2*context.cam.dist*halfTangent/canvas.clientHeight;
 return [context.cam.t[0]+(x-7-canvas.clientWidth/2)*scale,context.cam.t[1]-(y-60-canvas.clientHeight/2)*scale];
};
const anchor=stagePoint(155,190);
fire('pointerdown',4,120,180);fire('pointerdown',5,190,200);fire('pointermove',5,225,220);
const moved=stagePoint(172.5,200);
near(anchor[0],moved[0]);near(anchor[1],moved[1]);
fire('pointerup',5,225,220);fire('pointerup',4,120,180);
context.cam.dist=4;context.window.hopeSimulationView.zoom(1);near(context.cam.dist,3.28);
context.cam.dist=1.25;context.window.hopeSimulationView.zoom(1);near(context.cam.dist,1.25);
fire('dblclick',4,120,180);assert(!calls.some(c=>c[0]==='overview'));
context.document.body.classList.contains=()=>false;
context.cam.dist=4;context.window.hopeSimulationView.zoom(1);near(context.cam.dist,8);
near(vm.runInContext('hopeViewHalfTangent(46,390/510)',context),Math.tan(46*Math.PI/360));
console.log('PASS: phone stage-relative pan, off-centre pinch anchor, close-up zoom and saved desktop projection.');

// Use the same click handler for desktop and touch, with a simulated hit provider.
const openingCalls=[],touchPicks=[],selectedHits=[];
let hitOpening=true,scenePicks=0;
context.window.hopeSimulationOpenings={tap(x,y,touch){openingCalls.push([x,y]);touchPicks.push(touch);return hitOpening;}};
context.window.v50ShowSelected=hit=>selectedHits.push(hit.object);
context.pickAt=()=>{scenePicks++;return {object:'other-wall',pos:[3,2,1]};};
context.document.body.classList.contains=key=>key==='simInspectActive';
vm.runInContext("v50PointerMode='select';",context);
function tapAt(x,y,extra={}){
 fire('pointerdown',7,x,y,extra);
 fire('pointerup',7,x,y,extra);
 fire('click',7,x,y,extra);
}
tapAt(191,265,{pointerType:'mouse'});
assert.equal(touchPicks.at(-1),false,'mouse uses exact intersections');
assert.deepEqual(openingCalls,[[191,265]],'picker receives client coordinates before canvas-local scene selection');
assert.equal(scenePicks,0);
fire('click',7,191,265,{detail:1});
assert.equal(openingCalls.length,1,'a duplicate click without a new gesture cannot toggle again');
assert.equal(scenePicks,0,'duplicate click cannot select a building under the opening');
hitOpening=false;
tapAt(192,265,{detail:2});
fire('dblclick',7,192,265,{detail:2});
assert.equal(scenePicks,0,'double click on a swinging leaf does not fall through to a wall');
assert(!calls.some(c=>c[0]==='overview'),'desktop double click on opening does not reset view');
tapAt(290,200,{detail:1});
assert.deepEqual(selectedHits,['other-wall'],'ordinary missed tap retains Select');
context.document.body.classList.contains=key=>key==='simInspectActive'||key==='hopePhoneSim';
hitOpening=true;
tapAt(125,225,{pointerType:'touch'});
assert.equal(touchPicks.at(-1),true,'touch picking uses the initiating pointer type');
assert.deepEqual(openingCalls.at(-1),[125,225]);
const beforeTouchYaw=context.cam.yaw;
fire('pointerdown',7,125,225,{pointerType:'touch'});
fire('pointermove',7,130,227,{pointerType:'touch'});
fire('pointerup',7,130,227,{pointerType:'touch'});
fire('click',7,130,227,{pointerType:'touch'});
assert.deepEqual(openingCalls.at(-1),[130,227]);
assert.equal(context.cam.yaw,beforeTouchYaw,'finger jitter cannot move the camera underneath a tap');
const count=openingCalls.length;
fire('pointerdown',7,125,225);clock+=401;fire('pointerup',7,125,225);fire('click',7,125,225);
fire('pointerdown',7,125,225);fire('pointermove',7,135,225);fire('pointermove',7,125,225);fire('pointerup',7,125,225);fire('click',7,125,225);
fire('pointerdown',7,125,225);fire('pointerdown',8,155,225);fire('pointerup',8,155,225);fire('pointerup',7,125,225);fire('click',7,125,225);
for(const type of ['pointercancel','lostpointercapture']){
 fire('pointerdown',7,125,225);fire(type,7,125,225);fire('click',7,125,225);
}
tapAt(125,225,{button:2});
tapAt(125,225,{button:1});
tapAt(125,225,{isPrimary:false});
assert.equal(openingCalls.length,count,'hold, out-and-back drag, pinch, cancellation and secondary inputs do not pick');
assert.equal(scenePicks,1,'ignored simulation gestures never leak through to selection');
context.document.body.classList.contains=()=>false;
tapAt(125,225);
assert.equal(openingCalls.length,count,'ordinary campus interaction does not invoke the opening picker');
assert.equal(selectedHits.length,2,'ordinary campus selection still works');
console.log('PASS: desktop and touch opening taps, viewport coordinates, Select fallback, gestures, duplicate events and active-session boundaries.');
