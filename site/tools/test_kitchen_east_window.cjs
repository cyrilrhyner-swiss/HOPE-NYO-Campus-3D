// The actual viewer and mesh data run in the shared lightweight DOM harness.
// Covers wall/opening geometry, controls and walking; browser QA verifies appearance.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit;
a.state.existing=true;a.state.proposed=false;a.state.trees=false;a.state.furniture=false;
const ctl=context.hopeDoorControls,active=()=>a.meshes.filter(o=>a.canRender(o)&&o.raw?.length);
const saved=JSON.stringify(a.v15Store.exportObject().views);
const digest=raw=>raw?crypto.createHash('sha256').update(Buffer.from(raw.buffer,raw.byteOffset,raw.byteLength)).digest('hex'):null;
const source=a.meshes.map(o=>({o,raw:o.raw,hash:digest(o.raw),col:o.col&&JSON.stringify(o.col)}));
for(const name of ['hope-photo-building-details.js','hope-photo-kitchen-repair.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+name),'utf8'),context);
assert(!Object.hasOwn(ctl.getState(),'kitchen-east'),'removed side doorway has no door control');
assert(!a.meshes.some(o=>!o.hidden&&/KITCHEN-EAST-DOOR-(?:LEAF|JAMB|HEAD)/.test(o.id)),'no remaining east door leaf, alternate leaf or jamb/head');
const glasses=a.meshes.filter(o=>/^HOPE-PHOTO-KITCHEN-EAST-WINDOW-[12]-GLASS$/.test(o.id));
assert.equal(glasses.length,2,'two photo-visible side window panes are present');
for(const glass of glasses)assert(a.canRender(glass),'both side window panes render');
function bounds(o){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k=0;k<o.raw.length;k+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[k+j]);hi[j]=Math.max(hi[j],o.raw[k+j]);}return {lo,hi};}
const x=(bounds(glasses[0]).lo[0]+bounds(glasses[0]).hi[0])/2;
for(const [i,glass]of glasses.entries()){const gb=bounds(glass),z0=[48.60,51.55][i];assert(Math.abs(gb.lo[1]-1.06)<1e-5&&Math.abs(gb.hi[1]-1.90)<1e-5,'window glazing height preserved');assert(Math.abs(gb.lo[2]-(z0+.04))<1e-5&&Math.abs(gb.hi[2]-(z0+1.21))<1e-5,'two-window glazing set-out follows reviewed photo estimate');}
assert(a.meshes.find(o=>o.id==='V60-KITCHEN-SIDE-WINDOW-GLASS').hidden,'obsolete single-pane source is retired');
const bars=a.meshes.filter(o=>/^R28-HOPE-PHOTO-KITCHEN-EAST-WINDOW-[12]-BAR-/.test(o.id));
assert.equal(bars.length,14,'seven blue bars in each side window');
for(const o of bars)assert(a.canRender(o),'bar stays visible '+o.id);
for(const i of [1,2])for(const tag of ['MINT-LEFT','MINT-RIGHT','MINT-SILL','MINT-HEAD','BLUE-LEFT','BLUE-RIGHT','BLUE-SILL','BLUE-HEAD'])assert(active().some(o=>o.id==='R28-HOPE-PHOTO-KITCHEN-EAST-WINDOW-'+i+'-'+tag),'window frame retained '+tag);
// Intersect east-facing box faces along X. Furniture, frames, glazing and roof
// cannot substitute for masonry when checking the old doorway and true window.
function eastHits(y,z,filter){const ids=new Set();for(const o of active()){if(!filter(o))continue;const p=o.raw;for(let k=0;k+17<p.length;k+=18){
 if([0,6,12].some(j=>Math.abs(p[k+j]-x)>.18)||Math.abs(p[k+3])<.9)continue;
 const ay=p[k+1],az=p[k+2],by=p[k+7],bz=p[k+8],cy=p[k+13],cz=p[k+14],d=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);if(Math.abs(d)<1e-10)continue;
 const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/d,v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/d,w=1-u-v;if(u>=-1e-6&&v>=-1e-6&&w>=-1e-6)ids.add(o.id);
 }}return [...ids];}
const masonry=o=>/^R28-/.test(o.id)&&o.v8Material===17&&/KITCHEN/.test(o.id);
let wallProbes=0;for(const z of [47.43,47.65,47.88,48.12,48.32])for(const y of [.17,.6,1.2,1.8,2.12]){assert(eastHits(y,z,masonry).length,'continuous masonry closes former doorway at '+y+','+z);wallProbes++;}
let plinthProbes=0;for(const z of [47.42,47.7,48.0,48.33]){assert(eastHits(.065,z,o=>/KITCHEN-EAST-PLINTH/.test(o.id)).length,'black plinth continues across removed doorway at '+z);plinthProbes++;}
let apertureProbes=0;for(const z0 of [48.60,51.55])for(const z of [z0+.1,z0+.6,z0+1.15])for(const y of [1.12,1.45,1.85]){assert.equal(eastHits(y,z,masonry).length,0,'each window is a real masonry opening at '+y+','+z);apertureProbes++;}
for(const [y,z]of [[.5,49.1],[2.3,49.1],[1.4,48.4],[1.4,50.4],[.5,52.1],[2.3,52.1],[1.4,53.1]])assert(eastHits(y,z,masonry).length,'masonry around windows remains');
const correction=context.hopePhotoKitchenRepair;assert(correction);assert.equal(correction.cornerPosts.length,2,'both veranda end posts meet the building corner projections');
for(const p of correction.cornerPosts){const o=a.meshes.find(o=>o.id===p.id),b=bounds(o);assert(Math.abs((b.lo[0]+b.hi[0])/2-p.cornerX)<1e-5);assert(Math.abs((b.lo[2]+b.hi[2])/2-43.98)<1e-5);assert(a.meshes.find(o=>o.id===p.source).hidden,'inset end-post source retired');}
const middle=correction.middlePost;
assert.equal(middle.source,'R28-KITCHEN-VERANDA-POST--6.6');
const support=a.meshes.find(o=>o.id===middle.id),oldSupport=a.meshes.find(o=>o.id===middle.source);
assert(oldSupport.hidden&&!a.canRender(oldSupport),'the original support stays retired at its former station');
assert(a.canRender(support),'the aligned intermediate veranda support is visible');
const post=bounds(support),canopy=bounds(a.meshes.find(o=>o.id==='R28-KITCHEN-VERANDA-ROOF'));
assert(Math.abs((post.lo[0]+post.hi[0])/2+7.68)<1e-5&&Math.abs((post.lo[2]+post.hi[2])/2-43.98)<1e-5,
 'the support is centred under the canopy at the reviewed front pier');
assert(Math.abs(post.lo[1])<1e-5&&Math.abs(post.hi[1]-canopy.lo[1])<1e-5,
 'the visible middle post runs from the slab to the veranda soffit');
const brackets=a.meshes.filter(o=>/^HOPE-PHOTO-KITCHEN-VERANDA-BRACKET-/.test(o.id));assert.equal(brackets.length,6,'two photographed triangular corner brackets have top, diagonal and wall members');assert(brackets.every(o=>o.roof&&a.canRender(o)),'brackets follow roof visibility');
const keys=['kitchen-double-L','kitchen-double-R','kitchen-west'];
for(const key of keys)assert(Object.hasOwn(ctl.getState(),key),'other kitchen door control retained '+key);
let blockedProbes=0;for(const on of [false,true,false]){
 ctl.setAll(on);
 for(const key of keys){assert.equal(ctl.isOpen(key),on,'door control still works '+key);const leaves=active().filter(o=>o.hopeDoorKey===key);assert(leaves.length,'other kitchen door has a rendered leaf '+key);assert(leaves.every(o=>o.v11DoorLeafState===(on?'open':'closed')),'only requested door state renders '+key);}
 for(const z of [47.65,47.9,48.15]){assert(a.walkBlocked(x,z),'removed east exit is a solid walking barrier with all doors '+on);blockedProbes++;}
 assert(!active().some(o=>o.hopeDoorKey==='kitchen-east'),'all-doors toggle cannot restore east doorway');
}
for(const m of source){assert.equal(m.o.raw,m.raw,'controls do not replace source buffers');assert.equal(digest(m.o.raw),m.hash,'controls do not alter geometry');assert.equal(m.o.col&&JSON.stringify(m.o.col),m.col,'controls do not recolour source materials');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'kitchen control checks preserve saved camera views');
console.log(JSON.stringify({pass:true,closedWallProbes:wallProbes,continuousPlinthProbes:plinthProbes,windowApertureProbes:apertureProbes,walkingBarrierProbes:blockedProbes,windowBars:bars.length,retainedKitchenDoors:keys,sourceGeometryAndCamerasUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
