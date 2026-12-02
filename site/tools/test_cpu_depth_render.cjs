// Cross-check the actual Canvas depth module against independent world-space ray hits.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('i===4?scripts[i]',"scripts[i].includes('function drawCpu()')?scripts[i]");
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,perf=require('node:perf_hooks').performance;
const depthContext={};vm.createContext(depthContext);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-cpu-depth-v124.js'),'utf8'),depthContext);
const renderer=depthContext.HopeCpuDepth;assert(renderer?.render,'depth renderer loads'); context.HopeCpuDepth={render:()=>({}),line(){}};ctx2d.getImageData=()=>({data:new Uint8ClampedArray(870*652*4)});ctx2d.putImageData=()=>{};
const width=870,height=652,canvas=ids.get('view');canvas.clientWidth=width;canvas.clientHeight=height;
const sub=(x,y)=>x.map((v,i)=>v-y[i]),dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
function rayHit(eye,tri,dir){const e1=sub(tri[1],tri[0]),e2=sub(tri[2],tri[0]),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)return Infinity;const t=sub(eye,tri[0]),u=dot(t,h)/det;if(u<0||u>1)return Infinity;const q=cross(t,e1),v=dot(dir,q)/det;if(v<0||u+v>1)return Infinity;const d=dot(e2,q)/det;return d>.15?d:Infinity;}
function direction(pose,u,v){const sy=Math.sin(pose.yaw),cy=Math.cos(pose.yaw),se=Math.sin(pose.el),ce=Math.cos(pose.el),angle=pose.rollDeg*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle),right=[cy,0,-sy],up=[-sy*se,ce,-cy*se],forward=[-sy*ce,-se,-cy*ce],tan=Math.tan(pose.fovDeg*Math.PI/360),x=-(u-.5)*2*tan*(width/height),y=(.5-v)*2*tan;return forward.map((n,j)=>n+(right[j]*c-up[j]*sn)*x+(up[j]*c+right[j]*sn)*y);}
function nearest(pose,u,v){const dir=direction(pose,u,v);let distance=Infinity,id=null;for(const o of a.meshes){if(!a.canRender(o)||!o.raw||a.surfaceAlpha(o,true)<.999)continue;const r=o.raw;for(let i=0;i+17<r.length;i+=18){const d=rayHit(pose.eye,[0,6,12].map(j=>[r[i+j],r[i+j+1],r[i+j+2]]),dir);if(d<distance){distance=d;id=o.id;}}}return {id,distance};}
const idsByMesh=new Map(),meshById=new Map();a.meshes.forEach((o,i)=>{idsByMesh.set(o,i+1);meshById.set(i+1,o.id)});
const image={data:new Uint8ClampedArray(width*height*4)},ctx={getImageData(){image.data.fill(0);return image},putImageData(){}};
const alpha=o=>a.surfaceAlpha(o,true),color=o=>{let i=idsByMesh.get(o);return 'rgb('+(i&255)+','+((i>>8)&255)+','+((i>>16)&255)+')'};

// Synthetic intersections deliberately exercise partially transparent faces and
// viewport-crossing lines independently of the scene and camera conventions.
{
 const W=12,H=12,buff={data:new Uint8ClampedArray(W*H*4)}, c={getImageData:()=>buff,putImageData(){}}, color=o=>o.color, alpha=o=>o.alpha;
 const tri=(o,d)=>[d,0,0,12,0,0,12,o,0,0,1,0,0,0,0,d,d,d], pixel=(x,y)=>Array.from(buff.data.slice((y*W+x)*4,(y*W+x)*4+3));
 const blue={alpha:1,color:'rgb(0,0,255)'},red={alpha:.5,color:'rgb(255,0,0)'};
 renderer.render(c,W,H,W,H,[tri(red,4),tri(blue,2)],alpha,color);assert.deepEqual(pixel(2,2),[0,0,255],'opaque surface occludes translucent face behind');
 renderer.render(c,W,H,W,H,[tri(blue,2),tri(red,1)],alpha,color);assert.deepEqual(pixel(2,2),[128,0,128],'translucent face blends in front of opaque');
 const lines={depth:new Float32Array(W*H).fill(.5),w:W,h:H,sx:1,sy:1},lineImage={data:new Uint8ClampedArray(W*H*4)};
 renderer.line(lines,lineImage,{x:-10000,y:5,z:1},{x:10000,y:5,z:1},[255,0,0],1);
 assert.equal(lineImage.data[(5*W+5)*4],255,'long segment crossing viewport is clipped, not discarded');
 renderer.line(lines,lineImage,{x:-5,y:6,z:3},{x:16,y:6,z:3},[255,0,0],1);
 assert.equal(lineImage.data[(6*W+5)*4],0,'line behind opaque depth is hidden');
 renderer.line(lines,lineImage,{x:-5,y:7,z:1},{x:16,y:7,z:1},[0,255,0],1);
 assert.equal(lineImage.data[(7*W+5)*4+1],255,'line in front of opaque depth remains visible');
 const blank=()=>({data:new Uint8ClampedArray(W*H*4)});
 const quarter=blank(),mirror=blank(),half=blank();
 const start={x:3.25,y:3.25,z:1},end={x:8.25,y:3.25,z:1};
 renderer.line(lines,quarter,start,end,[255,0,0],1);
 renderer.line(lines,mirror,end,start,[255,0,0],1);
 assert.deepEqual(quarter.data,mirror.data,'line coverage is independent of endpoint order');
 const alphaAt=(img,x,y)=>img.data[(y*W+x)*4+3];
 assert.equal(alphaAt(quarter,5,3),191);
 assert.equal(alphaAt(quarter,5,4),64,'a quarter-pixel pan transfers coverage to the adjacent row');
 renderer.line(lines,half,{x:5.5,y:1,z:1},{x:5.5,y:9,z:1},[255,0,0],.5);
 assert.equal(alphaAt(half,5,5),64);assert.equal(alphaAt(half,6,5),64,'subpixel vertical lines maintain their actual width');
 const diagonal=blank();for(let i=0;i<W*H;i++)diagonal.data.set([20,20,20,255],i*4);
 lines.depth[3*W+4]=2;
 renderer.line(lines,diagonal,{x:1,y:2,z:1},{x:9,y:6,z:1},[255,0,0],1);
 assert.equal(diagonal.data[(3*W+4)*4],20,'foreground geometry hides the adjacent edge sample');
 assert.equal(diagonal.data[(4*W+4)*4],151,'sloped edge retains partial coverage on the visible side');
 const reuse=renderer.render(c,W,H,W,H,[tri(blue,2)],alpha,color,{reuseDepth:true});
 const snapshot=renderer.render(c,W,H,W,H,[tri(blue,2)],alpha,color);
 assert.notEqual(reuse.depth,snapshot.depth);
 const next=renderer.render(c,W,H,W,H,[],alpha,color,{reuseDepth:true});
 assert.equal(reuse.depth,next.depth);assert.equal(next.depth[2*W+2],0,'reused raster depth clears between frames');
 assert.equal(snapshot.depth[2*W+2],.5,'general caller snapshots keep their own depth array');
 console.log('SYNTHETIC PASS alpha occlusion/blending, clipped lines, line depth');
}
const views=['oct26_a_baby','oct26_a_middle','oct26_b_p1','oct26_b_p2','oct26_a_corner','oct26_kitchen'];let tested=0,failures=[];
const probes=[[.22,.18],[.48,.16],[.72,.22],[.25,.43],[.5,.4],[.75,.42],[.25,.69],[.5,.73],[.74,.76],[.45,.9]];
for(const key of views){a.openCompare(key);const drawStart=perf.now();a.drawCpu();const drawMs=perf.now()-drawStart;const pose=context.hopeCameraFitBridge.state().pose,faces=context.__cpuFacesAudit;assert(faces?.length,'faces were captured');const renderStart=perf.now(),depthState=renderer.render(ctx,width,height,width,height,faces,alpha,color),renderMs=perf.now()-renderStart;const coverage=[];
 for(const [u,v] of probes){const x=Math.floor(u*width),y=Math.floor(v*height),expected=nearest(pose,(x+.5)/width,(y+.5)/height);if(!expected.id)continue;const j=(y*width+x)*4,id=image.data[j]+image.data[j+1]*256+image.data[j+2]*65536,actual=meshById.get(id)||'(background)';if(actual!==expected.id&&Math.abs(1/depthState.depth[y*width+x]-expected.distance)>1e-4)failures.push({key,u,v,expected:expected.id,distance:expected.distance,actual,actualDepth:1/depthState.depth[y*width+x],pose});else{tested++;coverage.push(expected.id);}}
 console.log('VIEW',key,'faces',faces.length,'drawMs',Math.round(drawMs),'depthMs',Math.round(renderMs),'verified',coverage.length,JSON.stringify(coverage));a.closeCompare();}
console.log('RESULT',JSON.stringify({tested,failures}));assert(tested>=20,'meaningful physically checked samples');assert.equal(failures.length,0,'depth pixel matches nearest opaque world triangle');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
