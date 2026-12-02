// Targeted CPU fallback regression for the classroom finish repair.
// Executes the actual viewer scripts through the shared lightweight DOM harness.
// This is geometry/draw-order coverage; final appearance still needs browser QA.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('depthPlane:hopeCpuA1DepthPlane,','depthPlane:hopeCpuA1DepthPlane,cullRoof:hopeCpuCullClassroomRoof,');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
assert.equal(typeof a.cullRoof,'function','CPU roof visibility helper is exposed');
const byId=id=>{const o=a.meshes.find(m=>m.id===id&&!m.hidden&&m.raw?.length);assert(o,'missing mesh '+id);return o;};
const untouched=a.meshes.map(o=>({o,raw:o.raw,values:o.raw?.slice(),col:o.col&&[...o.col]}));
let pairedVertices=0;
function pair(topId,underId){const top=byId(topId),under=byId(underId);assert.equal(top.raw.length,under.raw.length,'roof cutouts have corresponding triangle counts');for(let i=0;i<top.raw.length;i+=6){assert(Math.abs(top.raw[i]-under.raw[i])<1e-5&&Math.abs(top.raw[i+2]-under.raw[i+2])<1e-5,'top/underside cutouts and footprints correspond exactly');assert(Math.abs((top.raw[i+1]-under.raw[i+1])-.095)<1e-5,'gray sheet is exactly95mm below blue outer sheet');pairedVertices++;}return {top,under};}
const A=pair('EX-A-PULT-MAIN','EX-A-ROOF-SOFFIT'),B=pair('EX-B-PULT-MAIN','EX-B-ROOF-SOFFIT');
pair('EX-A-V18-NURSERY-TRANSLUCENT-SHEET-TOP','EX-A-V18-NURSERY-TRANSLUCENT-SHEET-UNDERSIDE');
pair('EX-A-V36-ROOF-DAYLIGHT-TOP-0','EX-A-V36-ROOF-DAYLIGHT-UNDERSIDE-1');
const innerA=[[55,1.5,12],[55,1.5,22],[55,1.5,30]],innerB=[[18,1.5,15],[18,1.5,24],[18,1.5,33]];
for(const eye of innerA){assert(a.cullRoof(A.top,eye),'blue A outer sheet is hidden below gray soffit');assert(!a.cullRoof(A.under,eye),'gray A underside stays visible');}
for(const eye of innerB){assert(a.cullRoof(B.top,eye),'blue B outer sheet is hidden below gray soffit');assert(!a.cullRoof(B.under,eye),'gray B underside stays visible');}
for(const eye of [[55,5,12],[55,1.5,8],[51,1.5,12],[60,1.5,12],[55,-.1,12],[18,5,24],[14,1.5,24],[23,1.5,24],[18,1.5,40]]){assert(!a.cullRoof(A.top,eye),'A exterior/above/below-floor view retains original outer roof');assert(!a.cullRoof(B.top,eye),'B exterior/above/below-floor view retains original outer roof');}
for(const id of ['EX-A-ROOF-EDGES','EX-B-ROOF-EDGES','EX-A-V36-ROOF-DAYLIGHT-TOP-0','EX-A-V36-ROOF-DAYLIGHT-UNDERSIDE-1','EX-A-V37-CLASSROOM-ROOF-STEEL','EX-B-V37-CLASSROOM-ROOF-STEEL'])for(const eye of [...innerA,...innerB])assert(!a.cullRoof(byId(id),eye),'light strips, steel and perimeter fascia remain visible');
const oldTop=byId('EX-A-V18-NURSERY-TRANSLUCENT-SHEET-TOP');assert(a.cullRoof(oldTop,[55,1.5,30]),'restored opaque oldA3 sheet uses gray underside');
a.openCompare('oct26_a_baby');const canvas=ids.get('view');canvas.clientWidth=870;canvas.clientHeight=652;a.drawCpu();
function lastOpaque(x,y){let hit=null;for(const f of context.__cpuFacesAudit){if(a.surfaceAlpha(f[7],true)<.999)continue;const ax=f[1],ay=f[2],bx=f[3],by=f[4],cx=f[5],cy=f[6],d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-9)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,w=1-u-v;if(u>=-1e-9&&v>=-1e-9&&w>=-1e-9)hit=f[7].id;}return hit;}
let grayRoofProbes=0;for(let v=.05;v<=.25;v+=.025)for(let u=.25;u<=.7;u+=.025){const id=lastOpaque(u*870,v*652);assert(id!=='EX-A-PULT-MAIN'&&id!=='EX-A-V18-NURSERY-TRANSLUCENT-SHEET-TOP','Baby roof interior never paints opaque blue outer sheet');if(id==='EX-A-ROOF-SOFFIT')grayRoofProbes++;}
assert(grayRoofProbes>80,'roof-grid probes cover broad gray underside');
const eye=context.hopeCameraFitBridge.state().pose.eye,sub=(x,y)=>x.map((v,i)=>v-y[i]),dot=(x,y)=>x.reduce((sum,v,i)=>sum+v*y[i],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
function rayHit(tri,dir){const e1=sub(tri[1],tri[0]),e2=sub(tri[2],tri[0]),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)return Infinity;const t=sub(eye,tri[0]),u=dot(t,h)/det;if(u<0||u>1)return Infinity;const q=cross(t,e1),v=dot(dir,q)/det;if(v<0||u+v>1)return Infinity;const distance=dot(e2,q)/det;return distance>1e-6?distance:Infinity;}
const opaque=a.meshes.filter(o=>a.canRender(o)&&o.raw&&a.surfaceAlpha(o,true)>=.999);
function nearestOpaque(target){const dir=sub(target,eye);let nearest=Infinity,id=null;for(const o of opaque)for(let i=0;i+17<o.raw.length;i+=18){const d=rayHit([0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+1],o.raw[i+j+2]]),dir);if(d<nearest){nearest=d;id=o.id;}}return id;}
let foregroundSteelProbes=0;const steel=byId('EX-A-V37-CLASSROOM-ROOF-STEEL');
for(let i=0;i+17<steel.raw.length&&foregroundSteelProbes<24;i+=18*7){const target=[0,1,2].map(j=>(steel.raw[i+j]+steel.raw[i+6+j]+steel.raw[i+12+j])/3),p=a.screenPoint(target);if(!p||p.x<0||p.x>870||p.y<0||p.y>652)continue;const expected=nearestOpaque(target);if(expected!==steel.id)continue;assert.equal(lastOpaque(p.x,p.y),steel.id,'opaque gray underside stays behind physically nearer steel member');foregroundSteelProbes++;}
assert(foregroundSteelProbes>=12,'foreground probes cover multiple visible steel members');
assert.equal(lastOpaque(.2*870,.8*652),'EX-Afloor','reported foreground quadrilateral is replaced by the continuous gray floor');
assert(!a.meshes.some(o=>!o.hidden&&a.canRender(o)&&/floor-mat/.test(o.id)),'speculative nursery mats do not render');
const endPaint=a.meshes.filter(o=>!o.hidden&&/^V56-[AB]-END-INTERIOR-/.test(o.id));assert.equal(endPaint.length,4,'all A/B upper end infills checked');
for(const o of endPaint)for(const [j,value]of [138,181,142].entries())assert(Math.abs(o.col[j]-value/255)<1e-6,'upper end infill matches main classroom green');
for(const m of untouched){assert.equal(m.o.raw,m.raw,'CPU visibility never replaces source buffers');assert.deepEqual(m.o.raw,m.values,'CPU visibility never changes geometry');assert.deepEqual(m.o.col&&[...m.o.col],m.col,'CPU visibility never recolours source material');}
console.log(JSON.stringify({pass:true,pairedRoofVertices:pairedVertices,grayRoofProbes,foregroundSteelProbes,reportedFloorQuadrilateralRemoved:true,uniformUpperEndPaint:true,interiorAViews:innerA.length,interiorBViews:innerB.length,outerRoofCutoutsPreserved:true,sourceBuffersAndMaterialsUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
