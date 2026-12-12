// Inspect the source clusters, new geometry, layer controls and walk grid.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8')
 .split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const root=new Function('require','__dirname','process',harness+'\nreturn context;')(require,__dirname,process);
const scene=root.hopePhotoCorrectionScene,api=root.__audit;
const source=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-a-court-planting.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
assert.equal((html.match(/<script defer src="assets\/hope-a-court-planting\.js\?rev=353"><\/script>/g)||[]).length,1);
const original=scene.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden}));
const camera=JSON.stringify(root.hopeViewBridge.capture());
function walkGrid(){
 const before=api.nav.eye[1],cells=[];
 api.nav.eye[1]=1.55;
 try{
  for(let x=46;x<=54;x+=.25)for(let z=15;z<=36;z+=.25)cells.push(api.walkBlocked(x,z));
 }finally{api.nav.eye[1]=before;}
 return cells;
}
const walk=walkGrid();
assert(walk.some(Boolean)&&walk.some(v=>!v));
const load=()=>vm.runInContext(source,root);
load();
const report=root.hopeACourtPlanting;
assert(report&&report.estimated);
const additions=scene.meshes.filter(o=>o.hopeACourtPlant);
const grass=scene.meshes.find(o=>o.id==='site-P_GRASS').raw;
const tris=[];
for(let i=0;i<grass.length;i+=18){
 const [a,b,c]=[0,6,12].map(j=>[grass[i+j],grass[i+j+2]]);
 const cross=([x,z],[u,v],s,t)=>(u-x)*(t-z)-(v-z)*(s-x);
 if(Math.abs(cross(a,b,...c))<1e-6)continue;
 tris.push((x,z)=>{
  const sides=[cross(a,b,x,z),cross(b,c,x,z),cross(c,a,x,z)];
  return Math.min(...sides)>=-1e-6||Math.max(...sides)<=1e-6;
 });
}
assert.equal(report.anchors.length,3);
assert.equal(report.meshes.length,additions.length);
assert.equal(additions.length,6);
const height=[0,0,0],roots=new Set();
let triangles=0;
for(const mesh of additions){
 assert(mesh.v9Planting&&mesh.cat==='details');
 const {raw}=mesh;
 assert.equal(raw.length%18,0);
 triangles+=raw.length/18;
 for(let i=0;i<raw.length;i+=6){
  const [x,y,z,nx,ny,nz]=raw.subarray(i,i+6);
  assert(Number.isFinite(x+y+z+nx+ny+nz));
  assert(Math.abs(Math.hypot(nx,ny,nz)-1)<.0002);
  assert(y>=grass[1]-.002&&y<grass[1]+1.65);
  assert(tris.some(inside=>inside(x,z)),'outside the surveyed beds '+[x,y,z]);
  const k=z>28?0:z>25?1:2;
  const [ax,,az]=report.anchors[k];
  assert(Math.hypot(x-ax,z-az)<.67);
  if(y<=grass[1]+.002)roots.add(k);
  height[k]=Math.max(height[k],y-grass[1]);
 }
}
assert.equal(roots.size,3);
assert(height.every(h=>h>1.0));
assert.equal(triangles,2002);
assert.deepEqual(walkGrid(),walk,'courtyard obstacles changed');
assert.equal(JSON.stringify(root.hopeViewBridge.capture()),camera);
assert(original.every(({o,raw,hidden})=>o.raw===raw&&o.hidden===hidden));
const count=scene.meshes.length;
load();assert.equal(scene.meshes.length,count);
api.state.existing=false;
assert(additions.every(o=>!api.canRender(o)));
api.state.existing=true;api.state.xray=true;
assert(additions.every(o=>!api.canRender(o)));
api.state.xray=false;
assert(additions.every(o=>api.canRender(o)));
api.state.cad=true;assert(additions.every(o=>!api.canRender(o)));
api.state.cad=false;api.section.enabled=true;
assert(additions.every(o=>!api.canRender(o)));
console.log({anchors:report.anchors,triangles,height});
