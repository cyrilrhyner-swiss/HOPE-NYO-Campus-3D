// GPU-buffer lifetime across cold start, photo repairs, drawing and later edits.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8')
 .split("const assert=require('node:assert/strict')")[0]
 .replace("getContext(t){return t==='2d'?ctx2d:null}","getContext(t){return t==='2d'?ctx2d:t.includes('webgl')?gpu:null}")
 .replace('window.__audit={drawCpu,','window.__audit={quality:window.hopeRenderQuality,matrix:()=>vp,draw,geometry,wire,lines,pushRuntimeMesh,pushRuntimeLine,replace:v17PipeReplaceRaw,drawCpu,');
let current,draws=0;
const pointers=new Map(),enabled=new Set(),cameraDraws=new Set(),shadowDraws=new Set();
let framebuffer=null;
const methods={
 createBuffer(){return {};},
 bindFramebuffer(_,target){framebuffer=target;},
 bindBuffer(_,buffer){current=buffer;},
 bufferData(_,data){assert(current,'upload with a bound buffer');current.data=data;},
 vertexAttribPointer(loc,size,type,normalized,stride,offset){
  assert(current?.data,'attribute has uploaded vertices');
  pointers.set(loc,{buffer:current,size,stride:stride||size*4,offset});
 },
 enableVertexAttribArray(loc){enabled.add(loc);},disableVertexAttribArray(loc){enabled.delete(loc);},
 drawArrays(mode,first,count){
  for(const loc of enabled){
   const p=pointers.get(loc);
   assert(p&&(!count||p.offset+(first+count-1)*p.stride+p.size*4<=p.buffer.data.byteLength),'draw within vertex buffer');
  }
  if(mode==='TRIANGLES')(framebuffer?shadowDraws:cameraDraws).add(pointers.get(0)?.buffer);
  draws++;
 },
 getAttribLocation:(_,name)=>name==='aNorm'?1:name==='aPhotoCoord'?2:0,
 getShaderPrecisionFormat:()=>({precision:23}),getShaderParameter:()=>true,getProgramParameter:()=>true,
 getUniformLocation:(_,name)=>name,getExtension:()=>null,getParameter:()=>4096,
 FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>1
};
const gpu=new Proxy(methods,{get(target,key){
 if(key in target)return target[key];
 if(key.startsWith('create'))return ()=>({});
 if(/^[A-Z_0-9]+$/.test(key))return key;
 return ()=>{};
}});
const context=new Function('require','__dirname','process','gpu',harness+'\nreturn context;')(require,__dirname,process,gpu);
const a=context.__audit;
assert(!a.meshes.some(o=>o.buf),'scene construction does not upload mesh buffers');
a.draw();
assert(draws>0&&a.meshes.some(o=>o.buf)&&a.meshes.some(o=>!o.buf),'first draw uploads only selected geometry');
const mesh=a.pushRuntimeMesh('TEST-HIDDEN-DOOR','existing','#6699bb',1,Array(18).fill(1));
a.replace(mesh,Array(36).fill(2));
assert.equal(mesh.buf,null);
a.geometry(mesh);
assert.equal(mesh.buf.data.length,36);assert.equal(mesh.buf.data[0],2);
a.replace(mesh,Array(18).fill(3));
assert.equal(mesh.buf.data.length,18);assert.equal(mesh.buf.data[0],3);
const line=a.pushRuntimeLine('TEST-LINE','details','#6699bb',1,[0,0,0,1,1,1]);
assert.equal(line.buf,null);a.wire(line);assert.equal(line.buf.data[4],1);
a.openCompare('oct26_b_p2');a.draw();
a.quality('high');a.draw();a.quality('low');a.draw();
// Use the production draw function for both measurements. The mock counts actual
// WebGL submissions, not device FPS. An independent homogeneous clip-space test
// proves that every rejected static mesh is outside one common clip plane.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-cpu-visibility-v126.js'),'utf8'),context);
const culling=context.HopeCpuVisibility;
function definitelyOutside(mesh,m){
 const stride=mesh.kind==='line'?3:6;
 let mask=63;
 for(let i=0;i<mesh.raw.length&&mask;i+=stride){
  const x=mesh.raw[i],y=mesh.raw[i+1],z=mesh.raw[i+2];
  const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13];
  const Z=m[2]*x+m[6]*y+m[10]*z+m[14],W=m[3]*x+m[7]*y+m[11]*z+m[15];
  mask&=(X< -W?1:0)|(X>W?2:0)|(Y< -W?4:0)|(Y>W?8:0)|(Z< -W?16:0)|(Z>W?32:0);
 }
 return mask!==0;
}
const projection=[1,0,0,0,0,1,0,0,0,0,-1.000667,-1,0,0,-.24008,0];
const closeLine={kind:'line',raw:new Float32Array([0,0,-.13,.01,0,-.13])};
assert(culling.frame(projection,800,600,'webgl').intersects(closeLine),'keep geometry between WebGL near plane and the distinct Canvas clip');
for(const [view,tier] of [['oct26_a_baby','low'],['oct26_b_p2','high'],['oct26_kitchen','low']]){
 a.openCompare(view);a.quality(tier);context.HopeCpuVisibility=null;
 a.draw();let before=draws;a.draw();const unculled=draws-before;
 context.HopeCpuVisibility=culling;
 for(let i=0;i<5;i++)a.draw();
 before=draws;a.draw();const culled=draws-before;
 assert(culled<unculled*.75,view+': fewer WebGL submissions');
 const m=a.matrix(),frame=culling.frame(m,1200,800,'webgl');
 let rejected=0;
 for(const o of a.meshes.filter(a.canRender)){
  if(frame.intersects(o))continue;
  rejected++;assert(definitelyOutside(o,m),view+' culled on-screen geometry '+o.id);
 }
 assert(rejected>0);assert(context.hopeRenderStats.offscreenMeshes>0);
 console.log(JSON.stringify({view,tier,drawCallsBefore:unculled,drawCallsAfter:culled,verifiedOffscreenMeshes:rejected}));
}
a.openCompare('oct26_b_p2');a.quality('high');
shadowDraws.clear();cameraDraws.clear();a.draw();
assert([...shadowDraws].some(buffer=>!cameraDraws.has(buffer)),'off-screen meshes can cast shadows into the camera view');
console.log('PASS deferred mesh and line uploads, edits before and after first draw, and direct interior navigation.');
