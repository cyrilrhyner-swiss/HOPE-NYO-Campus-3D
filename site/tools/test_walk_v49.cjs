// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
const ctx2d=new Proxy({measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:(()=>{})});
const ids=new Map(),els=[];let document;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={getPropertyValue:()=>'',setProperty(){},removeProperty(){}};this.attrs={};this.dataset={};this.children=[];this.listeners={};this.hidden=false;this.value='';this.textContent='';this.checked=false;this.width=1200;this.height=800;this.clientWidth=1200;this.clientHeight=800;this.scrollTop=0;this.className='';this.classList={add(){},remove(){},toggle(){},contains:()=>false};els.push(this);}
 set id(v){this.attrs.id=v;ids.set(v,this)}get id(){return this.attrs.id||''}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='value')this.value=v;if(k==='class')this.className=v;if(k==='hidden')this.hidden=true;if(k==='checked')this.checked=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v)}
 getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}
 set innerHTML(h){this._html=h;parse(h,this)}get innerHTML(){return this._html||''}
 get options(){return this.children.filter(e=>e.tagName==='OPTION')}get selectedOptions(){return this.options.filter(e=>e.value===this.value)}
 get lastChild(){return this.children.at(-1)}get firstChild(){return this.children[0]}
 get outerHTML(){return this._html||''}
 insertAdjacentHTML(where,h){parse(h,this)}
 appendChild(e){this.children.push(e);e.parentNode=this;e.parentElement=this;return e}append(...a){a.forEach(e=>typeof e==='object'&&this.appendChild(e))}prepend(e){return this.appendChild(e)}insertBefore(e){return this.appendChild(e)}replaceChildren(...a){this.children=[];this.append(...a)}
 querySelector(q){return query(q)[0]||new El('span')}querySelectorAll(q){return query(q)}
 addEventListener(t,f){(this.listeners[t]||=[]).push(f)}removeEventListener(){}dispatchEvent(){return true}
 before(){}after(){}insertAdjacentElement(where,e){return this.appendChild(e)}
 closest(){return this.parentElement||new El('label')}remove(){}focus(){}click(){}blur(){}scrollIntoView(){}setPointerCapture(){}releasePointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,right:1200,bottom:800,width:1200,height:800}}
 getContext(t){return t==='2d'?ctx2d:null}toDataURL(){return 'data:image/png;base64,'}
}
function parse(h,parent){for(const m of h.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){let e=new El(m[1]);for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g))e.setAttribute(a[1],a[2]||a[3]||'');if(parent)parent.appendChild(e)}for(const m of h.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)){if(ids.has(m[1]))ids.get(m[1]).textContent=m[2]}}
function query(q){if(q.includes(' '))q=q.split(/\s+/).at(-1);if(q.startsWith('#'))return ids.has(q.slice(1))?[ids.get(q.slice(1))]:[];if(q.startsWith('[')){let m=q.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return els.filter(e=>m[2]===undefined?Object.hasOwn(e.attrs,m[1]):e.attrs[m[1]]===m[2]);}if(q.startsWith('.'))return els.filter(e=>e.className.split(' ').includes(q.slice(1)));return []}
document={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),querySelector:q=>query(q)[0]||null,querySelectorAll:query,addEventListener(){},removeEventListener(){},dispatchEvent(){},baseURI:'https://example.test/',body:new El('body'),head:new El('head'),documentElement:new El('html'),readyState:'complete',fullscreenElement:null};parse(html,document.body);document.documentElement._html=html;
const winEvents={};const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,JSON,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(t,f){(winEvents[t]||=[]).push(f)},removeEventListener(){},dispatchEvent(){},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function moveNavigationEye(')?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={nav,walkBlocked,getCam:()=>cam,setNavigationMode,updateFreeMovement,moveNavigationEye,updateWalkJump,doWalkJump,state,navForward,navRight,applyNavSpeed,setProjection:f=>{v21UsesStandardPhotoProjection=f;}};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}

const assert=require('node:assert/strict'),a=context.__audit;
a.setNavigationMode('fly');assert.equal(a.nav.speed,3.5,'Fly begins Faster');
a.applyNavSpeed(2);a.setNavigationMode('walk');assert.equal(a.nav.speed,3.5,'walk begins Faster');
assert.equal(document.getElementById('navSpeed').value,'3.5');
// Visually left/right must agree with the renderer-specific camera-right vector.
for(const standard of [false,true]){
 a.setProjection(()=>standard);
 for(const [key,sign] of [['q',-1],['e',1]]){
  a.nav.keys.clear();a.nav.velocity=[0,0,0];const before=a.navForward(true),right=a.navRight();a.nav.keys.add(key);
  assert(a.updateFreeMovement(.05),'turn requests repaint while standing');const after=a.navForward(true);
  const moved=(after[0]-before[0])*right[0]+(after[2]-before[2])*right[2];assert(moved*sign>0,`${key} turns visually ${sign<0?'left':'right'} (${standard})`);
 }
}
a.nav.keys.clear();a.applyNavSpeed(.6);a.setNavigationMode('fly');assert.equal(a.nav.speed,2,'flight speed restored');
const y=a.nav.eye[1];a.nav.keys.add(' ');a.updateFreeMovement(.05);assert(a.nav.eye[1]>y,'Space moves up in fly mode');a.nav.keys.clear();a.nav.velocity=[0,0,0];const downY=a.nav.eye[1];a.nav.keys.add('x');a.updateFreeMovement(.05);assert(a.nav.eye[1]<downY,'X moves down in fly mode');a.nav.keys.clear();a.setNavigationMode('walk');assert.equal(a.nav.speed,.6,'walking re-entry retains user-selected speed');
const keydown=winEvents.keydown.find(fn=>fn.toString().includes('const motion='));assert(keydown,'navigation key listener located');let prevented=false;
keydown({key:'q',target:{tagName:'INPUT'},preventDefault(){prevented=true}});assert(!a.nav.keys.has('q')&&!prevented,'typing remains unaffected');
keydown({key:'q',target:{tagName:'CANVAS'},preventDefault(){prevented=true}});assert(a.nav.keys.has('q')&&prevented,'navigation keys accepted');
console.log('PASS: Faster walking default; independent fly speed; Q/E screen-direction turning for both projections; Space/X fly elevation and text inputs preserved.');

const feet=()=>a.nav.eye[1]-1.72;
const atHeight=(y,detail)=>assert(Math.abs(feet()-y)<.001,detail+' expected '+y+' but reached '+feet());
a.nav.keys.clear();
a.state.existing=true;
a.nav.eye=[13.9,1.72,9.0];
for(let i=0;i<5;i++)a.updateWalkJump(.05);
atHeight(-.11,'settle onto the lower apron');
for(const [dx,y] of [[.42,-.028333333],[.33,.053333333],[.29,.135],[.04,.135]]){
 a.moveNavigationEye(dx,0,0);
 atHeight(y,'step up Block B’s office entry');
}
a.moveNavigationEye(-1.08,0,0);
atHeight(-.11,'walk back down the steps to the apron');
a.nav.eye=[12.2,1.72,10.9];
a.setNavigationMode('fly');
a.setNavigationMode('walk');
atHeight(-.11+(12.2-11.9)*.245/3,'begin walking on the actual ramp plane');
a.moveNavigationEye(1.2,0,0);
const landingY=-.11+(13.4-11.9)*.245/3;
atHeight(landingY,'follow the ramp slope');
a.doWalkJump();
a.updateWalkJump(.05);
assert(feet()>landingY,'jump rises away from the concrete');
for(let i=0;i<30;i++)a.updateWalkJump(.05);
atHeight(landingY,'land on the same modeled ramp');
a.state.existing=false;
a.updateWalkJump(.05);
atHeight(0,'hidden entrance uses ordinary walk height');
console.log('PASS: modeled apron, three stair rises, ramp slope, jump landing and visibility govern walking at Block B.');

a.state.existing=true;
a.nav.eye=[50.073709+1.23,1.72,35];
a.updateWalkJump(.05); // Prime the navigation cache before deferred geometry is ready.
for(const file of ['hope-photo-passage-ground.js','hope-photo-b-veranda.js','hope-photo-final-block-a.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
assert(context.hopePhotoFinalBlockA?.apron.walkJoin,'the production Block A path is loaded');
a.updateWalkJump(.05);
atHeight(.085,'load the actual apron after the first Walk update');
a.moveNavigationEye(1.27,0,0);
atHeight(.135,'step from the graded apron onto the Block A office porch');
a.moveNavigationEye(-1.27,0,0);
atHeight(.085,'walk down the apron from the porch');

const [walkStart,walkEnd]=context.hopePhotoFinalBlockA.apron.walkJoin.x;
a.setNavigationMode('fly');
a.nav.eye=[walkStart+.003,2,38];
a.setNavigationMode('walk');
atHeight(-.002,'use the slab beside the garden wall');
a.moveNavigationEye(walkEnd-.02-a.nav.eye[0],0,0);
atHeight(-.015,'follow the connection to the rear walk');
assert(Math.abs(a.nav.eye[0]-(walkEnd-.02))<.001,'the garden walk remains clear');
a.moveNavigationEye(0,0,-.75);
assert(Math.abs(a.nav.eye[2]-37.25)<.001,'the side walk joins the rear path');
atHeight(-.015,'the garden connection continues onto the rear walk');
console.log('PASS: Block A Walk follows the deferred office apron, porch and garden-side walk levels.');

const doors=context.hopeDoorControls;
const rearWalkX=walkEnd-.10;
for(const [i,[start,end]] of context.hopePhotoFinalBlockA.doorGaps.entries()){
 const z=(start+end)/2;
 const key='A-rear-'+i;
 doors.setStates({[key]:false});
 a.setNavigationMode('fly');
 a.nav.eye=[rearWalkX,2,z];
 a.setNavigationMode('walk');
 atHeight(-.015,'follow the rear path at nursery door '+i);
 a.moveNavigationEye(58.48-rearWalkX,0,0);
 assert(a.nav.eye[0]>58.93,'closed rear door '+i+' stops the walker');

 doors.setStates({[key]:true});
 a.moveNavigationEye(59.17-a.nav.eye[0],0,0);
 atHeight(.085,'stand on the nursery tread '+i);
 a.moveNavigationEye(58.84-a.nav.eye[0],0,0);
 atHeight(.13,'stand on the nursery sill '+i);
 a.moveNavigationEye(57.65-a.nav.eye[0],0,0);
 assert(Math.abs(a.nav.eye[0]-57.65)<.001,'open rear door '+i+' leads inside');
 atHeight(i===2?.1325:.08,'reach the modeled nursery floor '+i);
 a.moveNavigationEye(rearWalkX-a.nav.eye[0],0,0);
 assert(Math.abs(a.nav.eye[0]-rearWalkX)<.001,'return through open rear door '+i);
 atHeight(-.015,'step back down to the rear path '+i);
 doors.setStates({[key]:false});
}
console.log('PASS: all three Block A rear entries follow walk, tread, sill and nursery floor heights and respect closed doors.');

vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-kitchen-apron.js'),'utf8'),context);
assert(context.hopePhotoKitchenApron?.rearWalk,'the kitchen apron and rear walk are loaded');
a.state.trees=false;
for(const {keys,from,to,approachY} of [
 {keys:['kitchen-double-L','kitchen-double-R'],from:[-5.84,44.55],to:[-5.84,45.27],approachY:.02},
 {keys:['kitchen-west'],from:[-12.09,53.075],to:[-11.21,53.075],approachY:.018}
]){
 const setDoors=open=>doors.setStates(Object.fromEntries(keys.map(key=>[key,open])));
 const stepTo=([x,z])=>a.moveNavigationEye(x-a.nav.eye[0],0,z-a.nav.eye[2]);
 setDoors(false);
 a.setNavigationMode('fly');
 a.nav.eye=[from[0],2,from[1]];
 a.setNavigationMode('walk');
 atHeight(approachY,'walk on the concrete at '+keys[0]);
 stepTo(to);
 assert(Math.hypot(a.nav.eye[0]-to[0],a.nav.eye[2]-to[1])>.22,'closed kitchen door blocks traversal');
 setDoors(true);
 stepTo(to);
 assert(Math.hypot(a.nav.eye[0]-to[0],a.nav.eye[2]-to[1])<.001,'open kitchen door permits traversal');
 atHeight(.015,'reach the kitchen floor from '+keys[0]);
 stepTo(from);
 atHeight(approachY,'return onto the concrete from '+keys[0]);
 setDoors(false);
}
a.moveNavigationEye(0,0,1.3);
atHeight(.02,'follow the fence-side walk around to the rear corner');
console.log('PASS: both kitchen approaches and the rear corner follow the modeled concrete, and both doors respect closed state.');

vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-final-kitchen.js'),'utf8'),context);
const storage=context.hopePhotoFinalKitchen?.repairs.storeApproach;
assert(storage,'the modeled storage ramp and right-hand tread are available');
function startWalk(x,z){
 a.setNavigationMode('fly');
 a.nav.eye=[x,2,z];
 a.setNavigationMode('walk');
}
startWalk(56.15,.95);
const rampY=z=>storage.grade+.008+(storage.threshold-storage.grade-.008)*(z-storage.toe)/(storage.landing-storage.toe);
atHeight(rampY(.95),'follow the front storage ramp');
a.moveNavigationEye(0,0,.5);
atHeight(rampY(1.45),'climb the storage ramp at its modeled slope');
startWalk(56.15,storage.toe+.10);
atHeight(rampY(storage.toe+.10),'the extended foot of the ramp takes its height from the slope');
startWalk(storage.lowerRight-.04,storage.lowerNosing+.06);
atHeight(storage.stepLevel,'the wider outer corner of the tread supports the walker');
startWalk(57.50,.9);
atHeight(storage.stepLevel,'stand on the lower side tread');
a.moveNavigationEye(0,0,.44);
atHeight(.02,'step up from the side tread onto the extended porch');
a.moveNavigationEye(0,0,.6);
atHeight(.02,'the extended porch joins the existing level slab');

for(const [key,x,from,to,approachY] of [
 ['storage-front',56.15,2.33,3.22,.13],
 ['storage-rear-0',55.12,7.46,6.36,-.002],
 ['storage-rear-1',58.68,7.46,6.36,-.002]
]){
 doors.setStates({[key]:false});
 startWalk(x,from);
 atHeight(approachY,'follow the approach to '+key);
 a.moveNavigationEye(0,0,to-from);
 assert(Math.abs(a.nav.eye[2]-to)>.22,'closed '+key+' stops the walker');
 doors.setStates({[key]:true});
 a.moveNavigationEye(0,0,to-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-to)<.001,'open '+key+' leads inside');
 atHeight(.02,'stand on the storage floor');
 a.moveNavigationEye(0,0,from-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-from)<.001,'return through '+key);
 atHeight(approachY,'return to the modeled approach');
 doors.setStates({[key]:false});
}
assert(a.walkBlocked(53.10,2.70),'storage front pier stays solid');
assert(a.walkBlocked(54.30,2.70),'storage wall below the window stays solid');
const [supportX,supportZ]=context.hopePhotoPassageGround.supportPad.axis;
a.state.tanks=true;
assert(a.walkBlocked(supportX,supportZ),'visible RT02 pipe support stays solid');
startWalk(51.30,7.53);
atHeight(-.002,'stand on the raised passage beside RT02');
a.moveNavigationEye(4.9,0,0);
assert(Math.abs(a.nav.eye[0]-56.20)<.001,'the model leaves the passage clear beside RT02');
atHeight(-.002,'follow the passage past RT02');
console.log('PASS: storage ramp, step, three doors and passage near RT02 follow actual surfaces and collision geometry.');

startWalk(48.94,72.50);
atHeight(.005,'walk on the garden path before the photo details load');
for(const file of ['hope-photo-final-toilets.js','hope-photo-t02-exterior.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
assert(context.hopePhotoT02Exterior?.porchEntry,'the photographed porch approach is loaded');
doors.setStates({'t02-end':false});
const t02DoorZ=73.415;
a.moveNavigationEye(0,0,t02DoorZ-72.50);
assert(Math.abs(a.nav.eye[2]-t02DoorZ)<.001,'the garden path connects to the short-end ramp');
const t02RampY=x=>.035+(x-48.16)*(.147-.035)/1.52;
atHeight(t02RampY(48.94),'climb from the garden path onto the actual concrete ramp');
a.moveNavigationEye(.34,0,0);
atHeight(t02RampY(49.28),'follow the slope towards the short-end door');
a.moveNavigationEye(1.22,0,0);
assert(a.nav.eye[0]<49.53,'closed short-end door stops the walker');
doors.setStates({'t02-end':true});
a.moveNavigationEye(49.78-a.nav.eye[0],0,0);
assert(Math.abs(a.nav.eye[0]-49.78)<.001,'the open short-end door reaches the new sill');
atHeight(.17,'the concrete sill joins the ramp to the inside floor');
a.moveNavigationEye(.72,0,0);
assert(Math.abs(a.nav.eye[0]-50.50)<.001,'continue inside through the open short-end door');
atHeight(.17,'stand on the modeled T02 floor');
a.moveNavigationEye(48.94-a.nav.eye[0],0,0);
assert(Math.abs(a.nav.eye[0]-48.94)<.001,'return down the ramp through the same door');
atHeight(t02RampY(48.94),'reach the ramp on the way back');
a.moveNavigationEye(0,0,72.50-a.nav.eye[2]);
atHeight(.005,'return to the garden path');
doors.setStates({'t02-end':false});

const porchZ=context.hopePhotoT02Exterior.porchEntry.opening.reduce((a,b)=>a+b)/2;
startWalk(48.65,porchZ);
a.moveNavigationEye(.712,0,0);
atHeight(.097,'stand on the loose stone at the side porch');
a.moveNavigationEye(1.04,0,0);
assert(Math.abs(a.nav.eye[0]-50.402)<.001,'the loose stone leads onto the open side porch');
atHeight(.17,'stand on the raised porch floor');
assert(a.walkBlocked(50.40,75.37),'the masonry screen stays solid');
a.moveNavigationEye(49.362-a.nav.eye[0],0,0);
assert(Math.abs(a.nav.eye[0]-49.362)<.001,'return through the same porch opening');
atHeight(.097,'step back down onto the loose stone');
console.log('PASS: the T02 garden path, ramp, sill, controlled door and open side porch follow the modeled surfaces.');

const t01 = context.hopePhotoFinalToilets.t01;
assert(t01.earthApproach,'the T01 soil connects to the concrete slab');
startWalk(42.05,35.60);
atHeight(-.17,'the T01 approach starts at the surrounding soil level');
a.moveNavigationEye(0,0,.55);
assert(feet()>-.14&&feet()<-.07,'the T01 earth rises gradually towards the entrance');
for(const [key,x,from,edge,to] of [
 ['t01-wide',42.05,36.50,36.86,37.42],
 ['t01-rear',39.628,42.53,42.02,41.47]
]){
 doors.setStates({[key]:false});
 startWalk(x,from);
 const ground = feet();
 assert(ground<t01.concreteEdge.thresholdLevel,'the approach is below the concrete edge');
 a.moveNavigationEye(0,0,to-from);
 assert(Math.abs(a.nav.eye[2]-to)>.22,'the closed '+key+' door blocks traversal');
 doors.setStates({[key]:true});
 a.moveNavigationEye(0,0,edge-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-edge)<.001,'the open '+key+' door reaches the slab edge');
 atHeight(t01.concreteEdge.thresholdLevel,'stand on the concrete threshold at '+key);
 a.moveNavigationEye(0,0,to-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-to)<.001,'walk through '+key+' to the modeled floor');
 atHeight(.02,'stand on the modeled T01 floor');
 a.moveNavigationEye(0,0,from-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-from)<.001,'return through '+key+' to the earth');
 atHeight(ground,'step back down to the earth at '+key);
 doors.setStates({[key]:false});
}
const porchEntryX=40.50,porchZ01=37.56;
startWalk(porchEntryX,36.54);
assert(a.walkBlocked(38.5,36.98553),'the T01 privacy screen remains solid');
a.moveNavigationEye(0,0,porchZ01-a.nav.eye[2]);
assert(Math.abs(a.nav.eye[2]-porchZ01)<.001,'the gap beside the T01 privacy screen reaches the covered passage');
atHeight(.02,'the covered passage uses the concrete floor');
for(const [key,x] of [['t01-D80',34.94],['t01-D83',36.59],['t01-D86',38.24]]){
 doors.setStates({[key]:false});
 a.moveNavigationEye(x-a.nav.eye[0],0,0);
 assert(Math.abs(a.nav.eye[0]-x)<.001,'the covered passage reaches '+key);
 a.moveNavigationEye(0,0,38.90-a.nav.eye[2]);
 assert(a.nav.eye[2]<38.32,'the closed '+key+' leaf stops the walker');
 doors.setStates({[key]:true});
 a.moveNavigationEye(0,0,38.90-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-38.90)<.001,'walk through the open '+key+' doorway');
 a.moveNavigationEye(0,0,porchZ01-a.nav.eye[2]);
 assert(Math.abs(a.nav.eye[2]-porchZ01)<.001,'return from '+key+' to the covered passage');
 doors.setStates({[key]:false});
}
console.log('PASS: T01 path grades, short thresholds, privacy screen and all five modeled doors in both directions.');

startWalk(47.6,36.98);
atHeight(-.17,'the garden route starts on the courtyard ground');
for(const file of ['hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js',
 'hope-photo-garden-path.js','hope-photo-final-landscape.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
const gardenRoute=context.hopePhotoFinalLandscape;
assert(gardenRoute?.shoulders.sections.at(-1)[0]>69,'the garden margin continues to the T02 lawn');
function goToGround(x,z){
 a.moveNavigationEye(x-a.nav.eye[0],0,z-a.nav.eye[2]);
 assert(Math.hypot(a.nav.eye[0]-x,a.nav.eye[2]-z)<.001,'Walk reaches '+x+', '+z);
}
const courtJoin=gardenRoute.courtyardJoin;
goToGround(47.6,37.55);
const fraction=(37.55-courtJoin.start)/(courtJoin.entry-courtJoin.start);
atHeight(courtJoin.base+fraction*(gardenRoute.level-courtJoin.base),'walk up the soil transition from the courtyard');
const gardenWaypoints=[[47.6,38.11],[48.05,39.8],[48.8,42.0],[48.94,43.63],[49.5,45.8]];
for(const [z,left,right] of gardenRoute.pathSections.slice(1)){
 gardenWaypoints.push([(left+right)/2,z]);
}
gardenWaypoints.push([48.94,66],[48.94,68.8],[48.94,70.2],[48.94,72.55]);
for(const [x,z] of gardenWaypoints){
 goToGround(x,z);
 atHeight(gardenRoute.level,'stay on the modeled garden track at '+z);
}
goToGround(48.94,73.2);
atHeight(t02RampY(48.94),'the garden track reaches the concrete ramp at T02');
for(const [x,z] of gardenWaypoints.slice().reverse()){
 goToGround(x,z);
 atHeight(gardenRoute.level,'follow the modeled track back towards the courtyard at '+z);
}
goToGround(47.60,36.98);
atHeight(-.17,'the path rejoins the courtyard ground');
startWalk(48.94,66);
goToGround(48.1,66);
assert(feet()<gardenRoute.level-.02&&feet()>gardenRoute.shoulders.ground+.015,'the far track shoulder grades down to the garden');
goToGround(47.64,66);
atHeight(gardenRoute.shoulders.ground,'step off the path onto the actual garden floor');
goToGround(48.94,66);
atHeight(gardenRoute.level,'return from the garden onto the track');
console.log('PASS: Walk follows the courtyard join, blue-post opening, broad bend, far graded shoulder and T02 concrete in both directions.');
