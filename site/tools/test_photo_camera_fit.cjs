const assert=require('node:assert/strict');const M=require('../dist/assets/hope-photo-camera-fit.js');
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)};
// Independent source lookAt basis, including its image reflection and roll.
function sourceProject(world,p,aspect,standard){const e=p.eye,t=e.map((v,i)=>v-[Math.sin(p.yaw)*Math.cos(p.el),Math.sin(p.el),Math.cos(p.yaw)*Math.cos(p.el)][i]*(p.dist||10));let f=unit(sub(t,e)),s=unit(cross(f,[0,1,0])),u=cross(s,f);if(p.rollDeg){const a=p.rollDeg*Math.PI/180;u=u.map((v,i)=>v*Math.cos(a)+s[i]*Math.sin(a));s=unit(cross(f,u));u=cross(s,f);}const d=sub(world,e),z=dot(f,d),factor=1/Math.tan(p.fovDeg*Math.PI/360);return [.5+(standard?1:-1)*factor*dot(s,d)/(2*aspect*z),.5-factor*dot(u,d)/(2*z)];}
const truth={eye:[3,2,13],yaw:.12,el:.04,dist:10,fovDeg:70,rollDeg:2};
const worlds=[[-3,0,0],[0,0,0],[3,0,0],[-3,3,0],[0,3,0],[3,3,0],[-2,0,3],[2,0,3],[-2,3,3],[2,3,3],[-3,1,-2],[3,2,-2]];
for(const standard of [true,false])for(const world of worlds){const q=M.project(world,truth,4/3,standard),v=sourceProject(world,truth,4/3,standard);assert(Math.hypot(q.u-v[0],q.v-v[1])<1e-12);}
for(const standard of [true,false]){
 const points=worlds.map(world=>{const q=M.project(world,truth,4/3,standard);return {world,photo:[q.u,q.v]};});
 const seed={...truth,eye:[3.6,2.4,13.7],yaw:.16,el:.065,fovDeg:75,rollDeg:3};const input={pose:seed,points,aspect:4/3,standard,options:{fitFov:true}};const before=JSON.stringify(input),result=M.fit(input);assert.equal(JSON.stringify(input),before,'solver does not mutate inputs');assert(result.valid&&result.improved);assert(result.after.rms<1e-6,JSON.stringify(result));assert(Math.abs(result.pose.fovDeg-truth.fovDeg)<.01);assert(result.pose.eye.every((v,i)=>Math.abs(v-truth.eye[i])<.01));
 const fixed=M.fit({...input,pose:{...seed,fovDeg:truth.fovDeg},options:{fitFov:false}});assert.equal(fixed.pose.fovDeg,truth.fovDeg);assert(fixed.after.rms<1e-6);
 const bad=points.map(p=>({world:p.world.slice(),photo:p.photo.slice()}));bad[0].photo=[.1,.9];const robust=M.fit({...input,points:bad,options:{fitFov:false}});assert(robust.outliers.includes(0));assert(robust.after.residuals.slice(1).reduce((sum,p)=>sum+p.error,0)/11<.02);
}
assert.throws(()=>M.fit({pose:truth,points:worlds.slice(0,3).map(world=>({world,photo:[.5,.5]}))}));
assert.throws(()=>M.fit({pose:truth,points:Array.from({length:6},(_,i)=>({world:[i,0,0],photo:[i/10,i/10]}))}));
assert.equal(M.project([3,2,20],truth),null,'behind-camera points are rejected');
console.log('PASS: source projection conventions, reflected/standard fits, fixed FOV, robust outlier handling, finite camera visibility, input preservation and insufficient/collinear rejection.');
