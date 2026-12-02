/* Camera-only landmark fitting. Uses the campus cameraMatrix conventions.
   The solver returns a candidate; it never writes photo, model or saved-view state. */
(function(root){'use strict';
const rad=Math.PI/180,copy=x=>JSON.parse(JSON.stringify(x));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function checkPose(p){if(!p||!Array.isArray(p.eye)||p.eye.length!==3||!p.eye.every(Number.isFinite)||!['yaw','el','fovDeg','rollDeg'].every(k=>Number.isFinite(p[k]))||p.fovDeg<=0||p.fovDeg>=175||Math.abs(p.el)>=Math.PI/2)throw Error('A finite eye, yaw, elevation, FOV and roll are required.');}
function project(world,pose,aspect=4/3,standard=true){
 checkPose(pose);if(!Array.isArray(world)||world.length!==3||!world.every(Number.isFinite)||!Number.isFinite(aspect)||aspect<=0)throw Error('Finite world point and positive aspect required.');
 const sy=Math.sin(pose.yaw),cy=Math.cos(pose.yaw),se=Math.sin(pose.el),ce=Math.cos(pose.el),r=pose.rollDeg*rad,c=Math.cos(r),s=Math.sin(r),d=world.map((v,i)=>v-pose.eye[i]);
 const right=[cy,0,-sy],up=[-sy*se,ce,-cy*se],forward=[-sy*ce,-se,-cy*ce],dot=v=>d.reduce((n,x,i)=>n+x*v[i],0),z=dot(forward);
 if(z<=.05)return null;const x=dot(right)*c-dot(up)*s,y=dot(up)*c+dot(right)*s,t=Math.tan(pose.fovDeg*rad/2);
 return {u:.5+(standard?1:-1)*x/(2*z*t*aspect),v:.5-y/(2*z*t),depth:z};
}
function checkedPoints(points){if(!Array.isArray(points)||points.length<6)throw Error('At least six corner pairs are required.');return points.map(p=>{if(!Array.isArray(p.world)||p.world.length!==3||!p.world.every(Number.isFinite)||!Array.isArray(p.photo)||p.photo.length!==2||!p.photo.every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error('Corner pairs require finite world coordinates and normalized image points.');return {world:p.world.slice(),photo:p.photo.slice(),weight:Number.isFinite(p.weight)?clamp(p.weight,.05,10):1};});}
function score(pose,points,aspect=4/3,standard=true){let sum=0,max=0,total=0;const residuals=points.map(p=>{const q=project(p.world,pose,aspect,standard);const error=q?Math.hypot((q.u-p.photo[0])*aspect,q.v-p.photo[1]):Infinity;sum+=error*error;max=Math.max(max,error);total+=error;return {error,projected:q&&[q.u,q.v]};});return {rms:Math.sqrt(sum/points.length),mean:total/points.length,max,residuals};}
function geometryWarnings(points){
 let spread=0,area=0,volume=0;const a=points[0].world,sub=(x,y)=>x.map((v,i)=>v-y[i]),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
 for(const p of points)spread=Math.max(spread,Math.hypot(...sub(p.world,a)));
 for(const b of points)for(const c of points){const n=cross(sub(b.world,a),sub(c.world,a));area=Math.max(area,Math.hypot(...n));for(const d of points)volume=Math.max(volume,Math.abs(dot(n,sub(d.world,a))));}
 if(spread<.1||area<spread*spread*.005)throw Error('World landmarks are too close together or nearly collinear.');
 let imageArea=0;const q=points[0].photo;for(const b of points)for(const c of points)imageArea=Math.max(imageArea,Math.abs((b.photo[0]-q[0])*(c.photo[1]-q[1])-(b.photo[1]-q[1])*(c.photo[0]-q[0])));
 if(imageArea<.002)throw Error('Image landmarks must span the photograph in both directions.');
 return volume<spread*spread*spread*.001?['Landmarks are nearly coplanar; depth and focal length may be ambiguous.']:[];
}
function linear(A,b){const n=b.length,m=A.map((row,i)=>[...row,b[i]]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(m[r][c])>Math.abs(m[p][c]))p=r;if(Math.abs(m[p][c])<1e-16)return null;[m[p],m[c]]=[m[c],m[p]];const d=m[c][c];for(let j=c;j<=n;j++)m[c][j]/=d;for(let r=0;r<n;r++)if(r!==c){const f=m[r][c];for(let j=c;j<=n;j++)m[r][j]-=f*m[c][j];}}return m.map(row=>row[n]);}
function fit(input){
 const seed=copy(input.pose);checkPose(seed);const points=checkedPoints(input.points),aspect=input.aspect===undefined?4/3:Number(input.aspect),standard=input.standard!==false,options=input.options||{},warnings=geometryWarnings(points);
 const fitFov=options.fitFov===true,fitRoll=options.fitRoll!==false,keys=['x','y','z','yaw','el',...(fitFov?['fovDeg']:[]),...(fitRoll?['rollDeg']:[])],scales={x:1,y:1,z:1,yaw:.05,el:.05,fovDeg:3,rollDeg:1};
 const maxMove=Number(options.maxMove)||12,maxYaw=(Number(options.maxYawDeg)||35)*rad,maxTilt=(Number(options.maxTiltDeg)||25)*rad,maxRoll=Number(options.maxRollDeg)||12,huber=Number(options.huber)||.015;
 if(!Number.isFinite(aspect)||aspect<=0)throw Error('Positive photo aspect required.');
 if(fitFov&&warnings.length)warnings.push('FOV fitting is enabled despite the planar-landmark ambiguity; review another viewing direction.');
 const base={x:seed.eye[0],y:seed.eye[1],z:seed.eye[2],yaw:seed.yaw,el:seed.el,fovDeg:seed.fovDeg,rollDeg:seed.rollDeg};
 const poseAt=x=>{const p=copy(seed),v={...base};keys.forEach((k,i)=>v[k]=base[k]+x[i]*scales[k]);p.eye=[v.x,v.y,v.z];p.yaw=v.yaw;p.el=v.el;p.fovDeg=v.fovDeg;p.rollDeg=v.rollDeg;return p;};
 const bounded=x=>{const y=x.slice();keys.forEach((k,i)=>{let lo,hi;if(['x','y','z'].includes(k)){lo=-maxMove;hi=maxMove;}else if(k==='yaw'){lo=-maxYaw;hi=maxYaw;}else if(k==='el'){lo=Math.max(-maxTilt,-1.45-seed.el);hi=Math.min(maxTilt,1.45-seed.el);}else if(k==='fovDeg'){lo=Math.max(20,seed.fovDeg-35)-seed.fovDeg;hi=Math.min(120,seed.fovDeg+35)-seed.fovDeg;}else{lo=-maxRoll;hi=maxRoll;}y[i]=clamp(y[i],lo/scales[k],hi/scales[k]);});const move=Math.hypot(...y.slice(0,3));if(move>maxMove)for(let i=0;i<3;i++)y[i]*=maxMove/move;return y;};
 const residual=x=>points.map(p=>{const q=project(p.world,poseAt(x),aspect,standard);return q?[(q.u-p.photo[0])*aspect,q.v-p.photo[1]]:[10,10];});
 const loss=r=>r.reduce((sum,v,i)=>{const e=Math.hypot(...v);return sum+points[i].weight*(e<=huber?.5*e*e:huber*(e-.5*huber));},0);
 let x=keys.map(()=>0),r=residual(x),cost=loss(r),lambda=.001,iterations=0;
 for(;iterations<100;iterations++){
  const J=keys.map((k,j)=>{const h=1e-4,plus=x.slice(),minus=x.slice();plus[j]+=h;minus[j]-=h;const a=residual(plus),b=residual(minus);return a.map((v,i)=>v.map((n,k)=>(n-b[i][k])/(2*h)));});
  const H=keys.map(()=>keys.map(()=>0)),g=keys.map(()=>0);
  for(let i=0;i<points.length;i++){const e=Math.hypot(...r[i]),w=points[i].weight*(e>huber?huber/e:1);for(let j=0;j<keys.length;j++){g[j]+=w*(J[j][i][0]*r[i][0]+J[j][i][1]*r[i][1]);for(let k=0;k<keys.length;k++)H[j][k]+=w*(J[j][i][0]*J[k][i][0]+J[j][i][1]*J[k][i][1]);}}
  for(let j=0;j<keys.length;j++)H[j][j]+=lambda*(H[j][j]+1e-8);const delta=linear(H,g.map(v=>-v));if(!delta)break;
  const trial=bounded(x.map((v,i)=>v+delta[i])),rr=residual(trial),cc=loss(rr);
  if(cc<cost){const change=Math.hypot(...trial.map((v,i)=>v-x[i]));x=trial;r=rr;const improvement=cost-cc;cost=cc;lambda=Math.max(1e-9,lambda*.3);if(change<1e-7||improvement<1e-14)break;}else{lambda=Math.min(1e12,lambda*10);if(lambda>=1e12)break;}
 }
 const candidate=poseAt(x),before=score(seed,points,aspect,standard),after=score(candidate,points,aspect,standard),outliers=after.residuals.map((r,i)=>r.error>huber*3?i:null).filter(i=>i!==null),improvement=1-after.rms/before.rms;
 const valid=Number.isFinite(after.rms)&&after.residuals.every(r=>r.projected);if(!valid)warnings.push('Candidate leaves one or more landmarks behind the camera; do not apply.');
 if(outliers.length)warnings.push('Some landmarks still disagree with this camera. Inspect the residuals before applying.');
 return {pose:candidate,valid,before,after,improvement,robustLoss:cost,iterations,fitFov,fitRoll,outliers,warnings,improved:Number.isFinite(after.rms)&&after.rms<before.rms*.95,method:'Bounded camera-only robust landmark fit; a low residual is not survey accuracy.'};
}
const api={project,score,fit};root.HopePhotoCameraFit=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
