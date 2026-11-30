// Exercise real generated geometry, physical navigation and photo-context
// restoration. The main script is located by content after externalization.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes','window.__audit={buildWalkBarriers,v9FacadeRegistration,meshes').replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,doors=context.hopeDoorControls,plain=x=>JSON.parse(JSON.stringify(x));
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<o.raw.length;j+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[j+k]);b[k+3]=Math.max(b[k+3],o.raw[j+k]);}return b;};
const near=(x,y)=>assert(Math.abs(x-y)<3e-6,x+' near '+y);
const part=ending=>a.meshes.find(o=>o.id==='EX-A-V21-FRONT-DOOR-2-WALL-'+ending);
const all=a.meshes.map(o=>({o,raw:o.raw,copy:new Float32Array(o.raw)})),opened=['OPEN-BLUE-LEAF','OPEN-UPPER-GLAZING','OPEN-HANDLE'].map(part),saved=plain(a.v15Store.exportObject()).views;
assert(opened.every(Boolean));assert.equal(doors.getAngle('A-front-2'),88);
near(a.v9FacadeRegistration.doors[2][0],15.939577663331102);near(a.v9FacadeRegistration.doors[2][2],16.958500565391235);
const closed=bounds(part('CLOSED-BLUE-LEAF'));near(closed[0],52.46070903264467);near(closed[3],52.51570903264467); // 1 mm asymmetric grille-face mirror; body/glass footprint retained.near(closed[2],15.974577663331102);near(closed[5],16.918500565391235);
const glass=bounds(part('OPEN-UPPER-GLAZING'));assert(glass[2]>16.85&&glass[5]<16.93,'default pane occupies the independently supported high-Z side');
assert(!doors.setAngle('B-front-0',40));assert(!doors.setAngle('A-front-2',Infinity));assert(!doors.setAngle('A-front-2',0));
a.state.photo=true;a.state.furniture=false;doors.setStates({'A-front-2':true});
load('hope-cpu-visibility.js');load('hope-sun-shadow-fallback.js');
const shadowMatrix=new Float64Array(16);shadowMatrix[0]=1.5;shadowMatrix[5]=.7;shadowMatrix[10]=.3;shadowMatrix[12]=-79.2;shadowMatrix[13]=-.84;shadowMatrix[14]=-4.95;shadowMatrix[15]=1;const shadowArgs={meshes:[part('OPEN-BLUE-LEAF')],matrix:shadowMatrix,size:128,key:'same-angle-cache-key'};const shadow88=context.HopeSunShadowFallback.build(shadowArgs);assert(shadow88.fragments>0);
const visMatrix=new Float64Array(16);visMatrix[8]=1;visMatrix[12]=-15.5;visMatrix[15]=1;const vis=context.HopeCpuVisibility.frame(visMatrix,1200,800);assert(!vis.intersects(part('OPEN-UPPER-GLAZING')),'88 pane outside narrow test frustum');
const oldBars=a.buildWalkBarriers();const initial=opened.map(o=>Array.from(o.raw));
assert(doors.setAngle('A-front-2',40));const newBars=a.buildWalkBarriers();const shadow40=context.HopeSunShadowFallback.build(shadowArgs);assert.notEqual(shadow40,shadow88,'software shadow cache refreshed after same-buffer angle');assert(shadow40.depth.some((n,i)=>n!==shadow88.depth[i]),'software shadow depth follows rotated leaf');assert(vis.intersects(part('OPEN-UPPER-GLAZING')),'CPU visibility follows same raw buffer after angle rotation');assert.notEqual(oldBars,newBars,'angle invalidates physical collision cache');
const pane40=bounds(part('OPEN-UPPER-GLAZING'));assert(pane40[2]<16.4&&pane40[5]>16.85,'same pane rotates inward from high hinge to its photographed oblique plane');
for(const o of opened){assert.equal(o.raw,all.find(r=>r.o===o).raw,'mesh/raw identity retained');for(let j=0;j<o.raw.length;j+=6){assert(Number.isFinite(o.raw[j]+o.raw[j+1]+o.raw[j+2]));const n=Math.hypot(o.raw[j+3],o.raw[j+4],o.raw[j+5]);assert(Math.abs(n-1)<1e-5,'rotated normals remain unit length');}}
// Walking collision follows the changed physical leaf, then restores.
const r=a.v9FacadeRegistration.doors[2],hx=52.48870903264467,hz=r[2]-.040,w=r[2]-r[0]-.075;
const leaf40=[hx+Math.sin(40*Math.PI/180)*w*.5,hz-Math.cos(40*Math.PI/180)*w*.5];
assert(a.walkBlocked(...leaf40,.025),'partial-open leaf remains a physical barrier');
doors.setAngle('A-front-2',88);opened.forEach((o,i)=>assert.deepEqual(Array.from(o.raw),initial[i],'88 reset restores exact generated triangles'));
doors.setStates({'A-front-2':false});assert(a.walkBlocked(52.6,(r[0]+r[2])/2,.025),'closed opening remains blocked');
for(const q of all)if(!opened.includes(q.o))assert.deepEqual(Array.from(q.o.raw),Array.from(q.copy),'unrelated/closed/source mesh unchanged '+q.o.id);
for(const f of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js','hope-photo-door-angles.js'])load(f);
const baseline=plain(doors.getState());
for(const key of ['nursery74','nursery76','oct26_a_baby']){a.openCompare(key);assert.equal(doors.getAngle('A-front-2'),88,key+' keeps default angle');a.closeCompare();}
a.openCompare('nursery78');assert.equal(doors.getAngle('A-front-2'),40);assert(doors.isOpen('A-front-2'));a.openCompare('oct26_a_baby');assert.equal(doors.getAngle('A-front-2'),88);a.closeCompare();assert.deepEqual(plain(doors.getState()),baseline);
doors.setAngle('A-front-2',65);a.openCompare('nursery78');assert.equal(doors.getAngle('A-front-2'),40);a.closeCompare();assert.equal(doors.getAngle('A-front-2'),65,'visitor prior angle restored');
a.openCompare('nursery78');doors.setAngle('A-front-2',60);a.closeCompare();assert.equal(doors.getAngle('A-front-2'),60,'manual angle choice respected');doors.setAngle('A-front-2',88);
doors.setAll(true);const relief=a.meshes.filter(o=>/^EX-A-V23-DOOR-LOWER-front-/.test(o.id));assert(relief.length>0&&relief.every(o=>!o.hidden),'88 all-open relief normally visible');a.openCompare('nursery78');assert(relief.every(o=>o.hidden),'88 cosmetic relief hidden for partial angle');a.closeCompare();assert(relief.every(o=>!o.hidden),'88 relief restored after photo');doors.setAll(false);
assert.deepEqual(plain(a.v15Store.exportObject()).views,saved,'source/saved cameras never mutated');
console.log(JSON.stringify({pass:true,hinge:[hx,hz],defaultAngle:88,photoAngle:40,closedFootprint:closed,collisionRefresh:true,rawIdentity:true,photoExitRestoration:true}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);
