/* Deterministic classroom-to-assembly study; illustrative, not an egress assessment. */
(function(root){
'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const roomColors=['#4c9fa0','#6a83a1','#bb9854','#6a9565','#8b89b6','#bb7f65','#5790b2','#a46e98','#8c9b4c'];
function rebalanceDoorAssignments(starts,doors){
 if(doors.length!==2)return starts;
 const [first,second]=doors;
 const flexible=starts.filter(q=>!q.a.teacher&&q.costs.length===2).map(entry=>({entry,penalty:entry.costs.find(q=>q.d===second).cost-entry.costs.find(q=>q.d===first).cost}));
 const secondCount=flexible.filter(q=>q.entry.door===second).length;
 // Retain original assignments when the cost is equal; this avoids gratuitous
 // route swaps and keeps deterministic tie behavior independent of sort engine.
 flexible.sort((u,v)=>u.penalty-v.penalty||(u.entry.door===second?-1:0)-(v.entry.door===second?-1:0)||u.entry.a.id-v.entry.a.id);
 flexible.forEach((q,i)=>q.entry.door=i<secondCount?second:first);
 return starts;
}
function build(data,options={}){
 const radius=Number(options.radius)||.18,count=Math.max(1,Math.min(options.illustrative?100:46,Math.round(Number(options.count)||46))),h=.08,agents=[],plans=[];
 for(let ri=0;ri<data.rooms.length;ri++){
  const r=data.rooms[ri],obstacles=[],seats=[];
  if(r.obstacles){obstacles.push(...r.obstacles);seats.push(...r.seats);}else {for(let row=0;row<data.rows.length;row++)for(let col=0;col<data.columns.length;col++){
   if(row===0&&col===2)continue; // Former spare placeholder removed from model.
   const x=r.x0+data.rows[row],z=r.y0+data.columns[col];obstacles.push([x,z,x+.25,z+1.10],[x+.30,z,x+.75,z+1.10]);
   for(const dz of [.275,.825])seats.push({x:x-.19,z:z+dz});
  }
  obstacles.push([r.x0+5.75,r.y0+6.60,r.x0+6.20,r.y0+7.70],[r.x0+6.25,r.y0+6.925,r.x0+6.65,r.y0+7.375],[r.x0,r.y0,r.x0+.39,r.y0+.65],[r.x1-.39,r.y1-.65,r.x1,r.y1]);}
  const doors=data.doors.filter(d=>d.room===ri+1&&(options.exits==='rear'?d.face==='rear':options.exits==='courtyard'?d.face==='courtyard':true));
  function free(p){
   if(p.x<r.x0+radius||p.x>r.x1-radius)return false;
   if(p.z<r.y0+radius||p.z>r.y1-radius){const d=doors.find(d=>p.x>=d.opening[0]+radius+.03&&p.x<=d.opening[1]-radius-.03&&(d.face==='rear'?p.z<=r.y0+radius:p.z>=r.y1-radius));if(!d||p.z<r.y0-.3||p.z>r.y1+.3)return false;}
   return !obstacles.some(([x0,z0,x1,z1])=>p.x>x0-radius&&p.x<x1+radius&&p.z>z0-radius&&p.z<z1+radius);
  }
  function clear(a,b){const steps=Math.ceil(distance(a,b)/.025);for(let k=0;k<=steps;k++){const t=steps?k/steps:0;if(!free({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}))return false;}return true;}
  const nx=Math.floor((r.x1-r.x0)/h)+1,nz=Math.floor((r.y1-r.y0+.6)/h)+1,N=nx*nz,points=Array.from({length:N},(_,i)=>({x:r.x0+(i%nx)*h,z:r.y0-.3+Math.floor(i/nx)*h})),valid=points.map(free),next=new Int32Array(N).fill(-1),exit=new Int16Array(N).fill(-1),queue=[];
  const goals=doors.map(d=>({x:(d.opening[0]+d.opening[1])/2,z:d.face==='rear'?r.y0-.25:r.y1+.25}));
  goals.forEach((goal,di)=>{for(let i=0;i<N;i++)if(valid[i]&&distance(points[i],goal)<.09&&clear(points[i],goal)){next[i]=i;exit[i]=di;queue.push(i);}});
  for(let q=0;q<queue.length;q++){const i=queue[q],x=i%nx,z=Math.floor(i/nx);for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,j=zz*nx+xx;if(xx<0||xx>=nx||zz<0||zz>=nz||!valid[j]||next[j]!==-1||!clear(points[i],points[j]))continue;next[j]=i;exit[j]=exit[i];queue.push(j);}}
  function reroute(agent,others){const avail=points.map((p,i)=>valid[i]&&!others.some(o=>!o.done&&distance(p,o)<2*radius-.015));const n=new Int32Array(N).fill(-1),ex=new Int16Array(N).fill(-1),q=[];goals.forEach((g,di)=>{for(let i=0;i<N;i++)if(avail[i]&&distance(points[i],g)<.09&&clear(points[i],g)){n[i]=i;ex[i]=di;q.push(i);}});for(let k=0;k<q.length;k++){const i=q[k],x=i%nx,z=Math.floor(i/nx);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,j=zz*nx+xx;if(xx<0||xx>=nx||zz<0||zz>=nz||!avail[j]||n[j]!==-1||!clear(points[i],points[j]))continue;n[j]=i;ex[j]=ex[i];q.push(j);}}let best=-1,bd=.17;for(let i=0;i<N;i++){const d=distance(agent,points[i]);if(n[i]>=0&&d<bd&&clear(agent,points[i])){best=i;bd=d;}}if(best<0)return null;const path=[{x:agent.x,z:agent.z}];for(let i=best,guard=0;guard<N;guard++){path.push(points[i]);if(n[i]===i){path.push(goals[ex[i]]);return path;}i=n[i];}return null;}
  // Animation-only starts are distributed over reachable points, not inferred seats.
  // More people than free, distinct positions may visually overlap; this is explicit in the UI.
  let spawn=seats.slice(0,count);if(options.illustrative){const usable=queue.slice().sort((a,b)=>((a*2654435761)>>>0)-((b*2654435761)>>>0)),chosen=new Set();spawn=[];for(const gap of [.34]){for(const i of usable){if(spawn.length>=count+1)break;if(chosen.has(i))continue;const pt=points[i];if(spawn.some(p=>distance(p,pt)<gap))continue;chosen.add(i);spawn.push({...pt});}}if(spawn.length)spawn[spawn.length-1].teacher=true;}
  const chosenSeats=[];const roomAgents=spawn.map((seat,si)=>{
   let best=-1,bd=Infinity,selected=seat;for(const candidate of seat.candidates||[seat]){if(!free(candidate)||(!options.illustrative&&chosenSeats.some(p=>distance(p,candidate)<2*radius-.001)))continue;for(let i=0;i<N;i++){const d=distance(candidate,points[i]);if(next[i]>=0&&d<bd&&d<.13&&clear(candidate,points[i])){bd=d;best=i;selected=candidate;}}if(best>=0)break;}seat=selected;chosenSeats.push(seat);
   const path=[{...seat}];if(best>=0){let i=best;for(let guard=0;guard<N;guard++){path.push(points[i]);if(next[i]===i){path.push(goals[exit[i]]);break;}i=next[i];}}
   return {id:ri*101+si,room:ri+1,x:seat.x,z:seat.z,teacher:!!seat.teacher,delay:options.illustrative?(si%101)*.12:0,path,index:1,blocked:best<0,reason:best<0?'Standing access or furniture route infeasible at assumed body width':'',done:false,waiting:false,waitSeconds:0};
  });agents.push(...roomAgents);plans.push({room:ri+1,bounds:r,obstacles,doors,free,clear,goals,reroute});
 }
 return {agents,plans,radius,count,time:0,illustrative:!!options.illustrative};
}
function takeAssemblySlot(a){
 const pool=a.slotPool;if(!pool?.length)return null;
 // Reserve the deepest available row at the moment a child leaves the building.
 // Within that row use the nearest column; no late arrival must cross a filled row.
 const depth=Math.abs(pool[0].z-24.5);let best=0,cost=Infinity;
 for(let i=0;i<pool.length&&Math.abs(Math.abs(pool[i].z-24.5)-depth)<.001;i++){
  const score=Math.abs(pool[i].x-a.x);if(score<cost){best=i;cost=score;}
 }
 const target=pool.splice(best,1)[0];
 if(a.assemblyGroup){a.assemblyRank=a.assemblyGroup.nextRank++;const t=a.assemblyGroup.teacherTarget;if(t)a.assemblyYaw=Math.atan2(t.x-target.x,t.z-target.z);}
 return target;
}
function segmentDistance(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
}
// Outside there are no reserved grid destinations or shared assembly gateways.
// Only the body swept through the current 50 ms move is reserved.
function outdoorMove(model,a,dt,near){
 const clear=model.clearOutside||model.outdoorClear;
 const nearby=near(a,1.1).filter(b=>b!==a);
 while(a.index<a.path.length-1&&clear(a,a.path[a.index+1])&&(distance(a,a.path[a.index])<.22||nearby.some(b=>distance(b,a.path[a.index])<.2199)||nearby.every(b=>segmentDistance(b,a,a.path[a.index+1])>=.2199)))a.index++;
 const goal=a.path[a.index];if(!goal)return null;
 const d=distance(a,goal),speed=Math.min(.8,d/dt),travel=speed*dt;
 if(d<1e-7){a.index++;return {x:a.x,z:a.z};}
 const ux=(goal.x-a.x)/d,uz=(goal.z-a.z)/d;
 const others=nearby.filter(b=>distance(a,b)<.95);
 const gap=.2149;
 const permitted=p=>clear(a,p)&&others.every(b=>segmentDistance(b,a,p)>=gap-1e-7);
 const direct={x:a.x+ux*travel,z:a.z+uz*travel};
 let best=null,bestScore=-Infinity;
 // Everybody keeps right when equally good passing directions are available.
 for(const angle of [0,.32,-.32,.64,-.64,1.02,-1.02,1.57,-1.57,2.12,-2.12,Math.PI]){
  const c=Math.cos(angle),sn=Math.sin(angle),dx=ux*c+uz*sn,dz=uz*c-ux*sn,p={x:a.x+dx*travel,z:a.z+dz*travel};
  if(!permitted(p))continue;
  let penalty=0;
  for(const b of others){
   const rx=a.x-b.x,rz=a.z-b.z,vx=dx*speed-(b.vx||0),vz=dz*speed-(b.vz||0),vv=vx*vx+vz*vz;
   const t=vv?Math.max(0,Math.min(.45,d/(speed||.8),-(rx*vx+rz*vz)/vv)):0;
   const separation=Math.hypot(rx+vx*t,rz+vz*t);
   penalty+=50*Math.max(0,.30-separation)**2;
  }
  const continuity=speed?((a.vx||0)*dx+(a.vz||0)*dz)/.8:0;
  const score=2*c-penalty+.06*continuity+.002*Math.sin(angle);
  if(score>bestScore){bestScore=score;best=p;}
  if(angle===0&&penalty===0)break;
 }
 // A short yielding step is still useful in a genuinely tight group.
 if(!best){for(const fraction of [.5,.2]){const p={x:a.x+(direct.x-a.x)*fraction,z:a.z+(direct.z-a.z)*fraction};if(permitted(p)){best=p;break;}}}
 if(best){a.outdoorWaitSeconds=0;return best;}
 a.outdoorWaitSeconds=(a.outdoorWaitSeconds||0)+dt;
 a.maxOutdoorWait=Math.max(a.maxOutdoorWait||0,a.outdoorWaitSeconds);
 if(a.outdoorWaitSeconds>.5&&model.openGround?.(a))a.maxOpenWait=Math.max(a.maxOpenWait||0,a.outdoorWaitSeconds);
 return null;
}
function step(model,seconds){
 const dt=.05,steps=Math.floor(Math.max(0,Math.min(seconds,10))/dt+1e-6);
 for(let k=0;k<steps;k++){
  if(model.agents.every(a=>a.done||a.blocked))break;
  model.time+=dt;
  // Numeric columns avoid allocating a string key for every nearby-cell lookup.
  // Keep the same X/Z and Set iteration order so movement remains deterministic.
  const cell=.4,bins=new Map();
  const add=a=>{const x=Math.floor(a.x/cell),z=Math.floor(a.z/cell);let column=bins.get(x);if(!column){column=new Map();bins.set(x,column);}let bucket=column.get(z);if(!bucket){bucket=new Set();column.set(z,bucket);}bucket.add(a);};
  for(const a of model.agents)add(a);
  const near=(p,r=.45)=>{
   const out=[];
   for(let x=Math.floor((p.x-r)/cell);x<=Math.floor((p.x+r)/cell);x++){const column=bins.get(x);if(!column)continue;for(let z=Math.floor((p.z-r)/cell);z<=Math.floor((p.z+r)/cell);z++)for(const a of column.get(z)||[])out.push(a);}
   return out;
  };
  const move=(a,p)=>{
   bins.get(Math.floor(a.x/cell))?.get(Math.floor(a.z/cell))?.delete(a);
   a.vx=(p.x-a.x)/dt;a.vz=(p.z-a.z)/dt;
   const travel=distance(a,p);a.x=p.x;a.z=p.z;if(travel>0)a.started=true;
   add(a);
   a.waitSeconds=0;a.remaining=Math.max(0,(a.remaining||0)-travel);
  };
  const order=model.agents.filter(a=>!a.done&&!a.blocked).sort((a,b)=>(a.remaining||0)-(b.remaining||0)||a.id-b.id);
  for(const a of order){
   a.waiting=false;
   if(model.time<(a.delay||0))continue;
   // One classroom teacher supervises the last pupil through either threshold.
   // This is intentional supervision, not a doorway congestion measurement.
   if(a.teacher&&a.classPupils){
    a.teacherHolding=a.classPupils.some(p=>!p.outdoors&&!model.isOutside?.(p));
    if(a.teacherHolding){a.vx=0;a.vz=0;continue;}
   }
   if(model.isOutside?.(a))a.outdoors=true;
   if(a.outdoors&&model.startOutdoor){
    if(!a.freeWalking)model.startOutdoor(a);
    if(a.freeWalking){
     const remaining=distance(a,a.assemblyTarget);
     if(!a.motionSample)a.motionSample={x:a.x,z:a.z,time:model.time,slow:0};if(model.time-a.motionSample.time>=1){const sample=a.motionSample;sample.slow=remaining>.5&&distance(a,sample)<.15?sample.slow+1:0;if(sample.slow>(a.maxOpenSlow||0)&&model.openGround?.(a)){a.maxOpenSlow=sample.slow;model.motionDiagnostic?.(a,near(a,1));}sample.x=a.x;sample.z=a.z;sample.time=model.time;}
     if(a.outdoorBest===undefined||remaining<a.outdoorBest-.2){a.outdoorBest=remaining;a.outdoorProgressAt=model.time;}
     const waypoint=a.path[a.index],blockedWaypoint=a.index<a.path.length-1&&waypoint&&near(waypoint,.25).some(b=>b!==a&&(b.done||(b.waitSeconds||0)>.3)&&distance(b,waypoint)<.2199);
     if(blockedWaypoint||((a.outdoorWaitSeconds>.25||a.motionSample.slow>=1||model.time-a.outdoorProgressAt>4)&&model.time>(a.repathAt||0))){
      a.repathAt=model.time+.8;model.repathOutdoor(a);a.outdoorProgressAt=model.time;
     }
     const p=outdoorMove(model,a,dt,near);
     if(!p){a.waiting=true;a.waitSeconds+=dt;a.vx=0;a.vz=0;continue;}
     move(a,p);
     const current=a.path[a.index];
     if(current&&distance(a,current)<1e-6)a.index++;
     if(a.index>=a.path.length){a.done=true;a.vx=0;a.vz=0;}
     continue;
    }
   }
   // Keep the existing bounded room/door behaviour until the body is outside.
   if(!a.progressAnchor){a.progressAnchor={x:a.x,z:a.z};a.progressAt=model.time;}
   if(distance(a,a.progressAnchor)>.6){a.progressAnchor={x:a.x,z:a.z};a.progressAt=model.time;}
   a.stallSeconds=model.time-a.progressAt;
   if(a.waitSeconds>1&&model.detour&&model.time>(a.detourAt||0)){a.detourAt=model.time+1.5;model.detour(a,near);}
   let goal=a.path[a.index];
   while(goal&&distance(a,goal)<1e-7){a.index++;a.edgeActive=false;goal=a.path[a.index];}
   if(!goal){
    if(a.slotPool){const target=takeAssemblySlot(a);a.slotPool=null;if(target){a.path.push(target);goal=target;}else{a.blocked=true;continue;}}
    else{a.done=true;a.vx=0;a.vz=0;continue;}
   }
   const d=distance(a,goal),travel=Math.min(.8*dt,d),p={x:a.x+(goal.x-a.x)*(d?travel/d:0),z:a.z+(goal.z-a.z)*(d?travel/d:0)};
   if(!a.edgeActive){
    if(near(goal).some(b=>b!==a&&(segmentDistance(b,a,goal)<.2149||(b.edgeActive&&b.path[b.index]&&distance(goal,b.path[b.index])<.2149)))){a.waiting=true;a.waitSeconds+=dt;a.vx=0;a.vz=0;continue;}
    a.edgeActive=true;
   }
   if((model.outdoorClear&&!model.outdoorClear(a,p))||near(p).some(b=>b!==a&&distance(p,b)<.2149)){
    a.waiting=true;a.waitSeconds+=dt;a.vx=0;a.vz=0;continue;
   }
   move(a,p);
   if(d<=travel+.00001){a.index++;a.edgeActive=false;if(a.index>=a.path.length&&!a.slotPool){a.done=true;a.vx=0;a.vz=0;}}
  }
  if(model.study)sampleStudy(model);
 }
 return model;
}
function buildCampus(data,existing,options={}){
 if(options.illustrative){const scope=options.scope||'all',count=Math.max(1,Math.min(100,Math.round(+options.count||48))),agents=[],plans=[];const rooms=[];if(scope==='proposal'||scope==='all')rooms.push(...data.rooms.map((r,i)=>({bounds:r,label:r.id,seats:r.seats,teacherSeats:r.teacherSeats,obstacles:r.obstacles,doors:data.doors.filter(d=>d.room===i+1).map(d=>({...d,axis:'z',side:d.face==='rear'?'min':'max'})).filter(d=>options.exits==='both'||!options.exits||d.face===options.exits)})));for(const r of existing.filter(r=>scope==='all'||scope==='existing'||scope===r.block))rooms.push({bounds:{x0:r.bounds[0],y0:r.bounds[1],x1:r.bounds[2],y1:r.bounds[3]},label:r.id,seats:r.spawnSeats,teacherSeats:r.teacherSeats,obstacles:r.obstacles,doors:r.doors.map(d=>({...d,axis:'x'})).filter(d=>options.exits==='both'||!options.exits||d.face===options.exits)});for(let i=0;i<rooms.length;i++){const b=rooms[i].bounds;plans.push({room:i+1,bounds:b,label:rooms[i].label,obstacles:rooms[i].obstacles||[],seats:rooms[i].seats||[],teacherSeats:rooms[i].teacherSeats||[],doors:rooms[i].doors||[],goals:[]});const roomCount=Math.max(1,Math.min(100,Math.round(Number(options.roomCounts?.[rooms[i].label])||count)));for(let j=0;j<=roomCount;j++)agents.push({id:i*101+j,room:i+1,x:(b.x0+b.x1)/2,z:(b.y0+b.y1)/2,teacher:j===roomCount,path:[],index:1,blocked:false,done:false,waiting:false,waitSeconds:0});}return {agents,plans,radius:.155,time:0,illustrative:true};}
 const scope=options.scope||'all',models=[];if(scope==='proposal'||scope==='all')models.push(build(data,options));
 for(const r of existing.filter(r=>scope==='all'||scope==='existing'||scope===r.block)){
  // Existing buildings run along Z. Swap coordinates for the same bounded route planner.
  const b=r.bounds,obstacles=r.obstacles.map(q=>[q[1],q[0],q[3],q[2]]),seats=[];
  for(const item of (r.block==='A'?r.seats.slice(0,16):r.seats)){const q=item.bounds,cx=(q[0]+q[2])/2,cz=(q[1]+q[3])/2;if(item.kind==='child-chair')seats.push({x:cz,z:cx});else {const alongZ=(q[3]-q[1])>=(q[2]-q[0]);for(const t of [.25,.75]){const x=alongZ?q[0]-.20:q[0]+(q[2]-q[0])*t,z=alongZ?q[1]+(q[3]-q[1])*t:q[1]-.20,x2=alongZ?q[2]+.20:x,z2=alongZ?z:q[3]+.20;seats.push({x:z,z:x,candidates:[{x:z,z:x},{x:z2,z:x2}]});}}}
  const room={id:r.id,x0:b[1],y0:b[0],x1:b[3],y1:b[2],obstacles,seats},doors=r.doors.map(d=>({room:1,face:d.side==='min'?'rear':'courtyard',opening:d.opening,originalFace:d.face})).filter(d=>options.exits==='both'||!options.exits||d.originalFace===options.exits);
  const m=build({rooms:[room],doors,rows:[],columns:[]},{...options,exits:'both'}),swap=p=>({x:p.z,z:p.x}),plan=m.plans[0],free=plan.free,clear=plan.clear,reroute=plan.reroute;
  const uid=models.reduce((n,x)=>n+x.plans.length,0)+1;for(const a of m.agents){[a.x,a.z]=[a.z,a.x];a.path=a.path.map(swap);a.room=uid;a.id=uid*1000+a.id;a.building=r.block;}
  plan.room=uid;plan.label=r.id;plan.bounds={x0:b[0],y0:b[1],x1:b[2],y1:b[3]};plan.obstacles=plan.obstacles.map(q=>[q[1],q[0],q[3],q[2]]);plan.goals=plan.goals.map(swap);plan.free=p=>free(swap(p));plan.clear=(a,b)=>clear(swap(a),swap(b));plan.reroute=(a,others)=>{const path=reroute(swap(a),others.map(o=>({...swap(o),done:o.done})));return path&&path.map(swap)};models.push(m);
 }
 let agents=[],plans=[];for(const m of models){agents.push(...m.agents);plans.push(...m.plans);}return {agents,plans,radius:Number(options.radius)||.18,time:0,illustrative:!!options.illustrative};
}
// Reuse only the static navigation grid. The signature includes the ordered
// coordinates of every solid obstacle, so door, tree and furniture changes
// rebuild it. Room fields, people and assembly slots are always recalculated.
let navigationGridCache=null;
// Whole-campus walk grid: all visible walls, door leaves, trees and furniture
// participate. Every edge has swept obstacle clearance, including door thresholds.
function* assemblyRouteWork(model,allData,existing,barriers=[],extras=[],fixedStarts=null){
 const h=.16,x0=-18,z0=-7,nx=540,nz=550,N=nx*nz,pad=.112;
 const px=i=>x0+(i%nx)*h,pz=i=>z0+Math.floor(i/nx)*h,point=i=>({x:px(i),z:pz(i)});
 const solid=barriers.filter(b=>Number.isFinite(b.x0)&&!b.assemblyOnly),gardens=barriers.filter(b=>b.assemblyOnly),tile=2;
 const cacheKey=solid.every(b=>[b.x0,b.z0,b.x1,b.z1].every(Number.isFinite))?JSON.stringify(solid.map(b=>[b.x0,b.z0,b.x1,b.z1])):null;
 const cached=cacheKey!==null&&navigationGridCache?.key===cacheKey?navigationGridCache:null;
 const bin=cached?.bin||new Map();
 if(!cached)for(let i=0;i<solid.length;i++){const b=solid[i];for(let z=Math.floor((b.z0-pad)/tile);z<=Math.floor((b.z1+pad)/tile);z++)for(let x=Math.floor((b.x0-pad)/tile);x<=Math.floor((b.x1+pad)/tile);x++){let column=bin.get(x);if(!column){column=new Map();bin.set(x,column);}let cell=column.get(z);if(!cell){cell=[];column.set(z,cell);}cell.push(i);}}
 const free=p=>!(bin.get(Math.floor(p.x/tile))?.get(Math.floor(p.z/tile))||[]).some(i=>{const b=solid[i];return p.x>b.x0-pad&&p.x<b.x1+pad&&p.z>b.z0-pad&&p.z<b.z1+pad;});
 const seen=new Uint32Array(solid.length);let seenStamp=0;
 const clear=(a,b)=>{if(++seenStamp===4294967295){seen.fill(0);seenStamp=1;}const dx=b.x-a.x,dz=b.z-a.z;for(let z=Math.floor(Math.min(a.z,b.z)/tile);z<=Math.floor(Math.max(a.z,b.z)/tile);z++)for(let x=Math.floor(Math.min(a.x,b.x)/tile);x<=Math.floor(Math.max(a.x,b.x)/tile);x++)for(const i of bin.get(x)?.get(z)||[]){if(seen[i]===seenStamp)continue;seen[i]=seenStamp;const o=solid[i];let lo=0,hi=1;for(const [v,d,l,r]of [[a.x,dx,o.x0-pad,o.x1+pad],[a.z,dz,o.z0-pad,o.z1+pad]]){if(Math.abs(d)<1e-10){if(v<=l+1e-8||v>=r-1e-8){lo=2;break;}}else{let p=(l-v)/d,q=(r-v)/d;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);}}if(lo<hi-1e-8&&hi>0&&lo<1)return false;}return true;};

 model.outdoorFree=free;model.outdoorClear=clear;
 const valid=cached?.valid||new Uint8Array(N),edges=cached?.edges||new Uint8Array(N),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]],offset=dirs.map(([x,z])=>z*nx+x);
 if(!cached)for(let i=0;i<N;i++){valid[i]=free(point(i));if(i%512===0)yield 'navigation';}
 const nearest=(p,max=.5)=>{let best=-1,bd=max;const xx=Math.round((p.x-x0)/h),zz=Math.round((p.z-z0)/h),r=Math.ceil(max/h);for(let z=Math.max(0,zz-r);z<=Math.min(nz-1,zz+r);z++)for(let x=Math.max(0,xx-r);x<=Math.min(nx-1,xx+r);x++){const i=z*nx+x,d=distance(p,point(i));if(valid[i]&&d<bd&&clear(p,point(i))){best=i;bd=d;}}return best;};
 if(!cached)for(let i=0;i<N;i++){if(i%128===0)yield 'navigation';if(!valid[i])continue;const x=i%nx,z=Math.floor(i/nx);for(let d=0;d<8;d++){const [dx,dz]=dirs[d],j=i+offset[d];if(x+dx<0||x+dx>=nx||z+dz<0||z+dz>=nz||!valid[j])continue;if(d>=4&&(!valid[i+dx]||!valid[i+dz*nx]))continue;if(clear(point(i),point(j)))edges[i]|=1<<d;}}
 if(!cached&&cacheKey!==null)navigationGridCache={key:cacheKey,bin,valid,edges};
 function* field(seeds,inside){const next=new Int32Array(N).fill(-1),depth=new Uint32Array(N),q=new Int32Array(N);let tail=0;for(const seed of seeds){const i=nearest(seed,.5);if(i>=0&&next[i]<0){next[i]=i;q[tail++]=i;}}for(let k=0;k<tail;k++){if(k%512===0)yield 'routes';const i=q[k];for(let d=0;d<8;d++){if(!(edges[i]&(1<<d)))continue;const j=i+offset[d];if(next[j]>=0||inside&&!inside(point(j)))continue;next[j]=i;depth[j]=depth[i]+1;q[tail++]=j;}}return {next,depth};}
 // Keep gathering positions on the courtyard paving, outside planted islands.
 const assemblyFree=p=>free(p)&&!gardens.some(b=>{if(p.x<b.x0-.25||p.x>b.x1+.25||p.z<b.z0-.25||p.z>b.z1+.25)return false;const poly=b.poly;if(!poly)return true;let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],c=poly[j],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(p.x-a[0]-t*dx,p.z-a[1]-t*dz)<.25)return true;if((a[1]>p.z)!==(c[1]>p.z)&&p.x<(c[0]-a[0])*(p.z-a[1])/(c[1]-a[1])+a[0])inside=!inside;}return inside;});
 model.assemblyFree=assemblyFree;model.assemblyGardens=gardens;
 // Each approach is a full five-person frontage, not one common waypoint.
 // Higher populations use a denser but still distinct formation.
 const pitch=model.agents.length+extras.reduce((n,g)=>n+g.count,0)>700?.60:.75;
 const lanes=[];for(const entryZ of [12.3,36.5])for(let x=25.3;x<(pitch<.7?49.4:48.2);x+=5*pitch){const slots=[],frontage=[-2,-1,0,1,2].map(dx=>({x:x+dx*pitch,z:entryZ})).filter(free),rows=Math.floor(10.5/pitch)+1;const zs=Array.from({length:rows},(_,i)=>entryZ<20?24-i*pitch:25+i*pitch);for(const z of zs)for(const dx of [-2,2,-1,1,0]){const p={x:x+dx*pitch,z};if(assemblyFree(p)&&frontage.some(e=>clear(e,p)))slots.push(p);}if(slots.length&&frontage.length)lanes.push({entry:{x,z:entryZ},frontage,slots,used:0,supportUsed:0,owners:0});}
 const assemblyCapacity=lanes.reduce((n,l)=>n+l.slots.length,0),reservedTeachers=[],reservedChildren=[];
 const centerFirst=(a,b)=>Math.abs(a.z-24.5)-Math.abs(b.z-24.5)||a.x-b.x;
 function classFormation(plan,people){
  const count=people.filter(a=>!a.teacher).length,b=plan.bounds,origin={x:(b.x0+b.x1)/2,z:(b.y0+b.y1)/2};
  // Reserve a compact class area, independent of which exit an individual uses.
  const ranked=lanes.map((lane,index)=>({lane,index,score:distance(origin,lane.entry)+lane.owners*80})).sort((a,b)=>a.score-b.score);
  const chosen=[];let capacity=0;
  for(const item of ranked){if(!item.lane.slots.length)continue;if(chosen.length&&Math.sign(item.lane.entry.z-24.5)!==Math.sign(chosen[0].lane.entry.z-24.5))continue;chosen.push(item);capacity+=item.lane.slots.length;if(capacity>=count)break;}
  if(capacity<count)for(const item of ranked){if(chosen.includes(item)||!item.lane.slots.length)continue;chosen.push(item);capacity+=item.lane.slots.length;if(capacity>=count)break;}
  if(capacity<count)return null;
  const slots=chosen.flatMap(q=>q.lane.slots).sort(centerFirst).slice(0,count),selected=new Set(slots);
  const side=chosen[0].lane.entry.z<24.5?-1:1,center={x:slots.reduce((n,p)=>n+p.x,0)/count,z:slots.reduce((n,p)=>n+p.z,0)/count};
  const edge=side<0?Math.min(...slots.map(p=>p.z)):Math.max(...slots.map(p=>p.z));
  const teacherCandidates=[];
  for(const extra of [.85,1.15,1.45])for(const dx of [0,-pitch,pitch,-2*pitch,2*pitch])teacherCandidates.push({x:center.x+dx,z:edge+side*extra});
  let teacherTarget=teacherCandidates.find(p=>assemblyFree(p)&&chosen.some(q=>q.lane.frontage.some(e=>clear(e,p)))&&[...slots,...reservedChildren,...reservedTeachers].every(q=>distance(p,q)>=.5));
  if(!teacherTarget){
   // Sparse planting can remove the centered spot; use a clear outer row place.
   const outer=chosen.flatMap(q=>q.lane.slots).filter(p=>!selected.has(p)&&side*(p.z-edge)>.4).sort((a,b)=>distance(a,center)-distance(b,center));
   teacherTarget=outer.find(p=>[...slots,...reservedChildren,...reservedTeachers].every(q=>distance(p,q)>=.5));
  }
  if(!teacherTarget)return null;
  for(const q of chosen){q.lane.slots=q.lane.slots.filter(p=>!selected.has(p));q.lane.owners++;}
  for(const lane of lanes)lane.slots=lane.slots.filter(p=>distance(p,teacherTarget)>=.5);
  reservedTeachers.push(teacherTarget);reservedChildren.push(...slots);
  const group={room:plan.room,slots:slots.slice(),allSlots:slots.slice(),teacherTarget,center,entrySide:side<0?'north':'south',laneIndices:chosen.map(q=>q.index),nextRank:0};
  for(const a of people){a.assemblyGroup=group;if(a.teacher){a.classPupils=people.filter(p=>!p.teacher);a.assemblyTarget=teacherTarget;a.assemblyYaw=Math.atan2(center.x-teacherTarget.x,center.z-teacherTarget.z);}}
  return group;
 }
 // Classrooms retain their own colour groups; support-area pupils use free places.
 const formations=new Map();for(const plan of model.plans)formations.set(plan.room,classFormation(plan,model.agents.filter(a=>a.room===plan.room)));
 const inRoom=p=>model.plans.some(r=>p.x>r.bounds.x0-.02&&p.x<r.bounds.x1+.02&&p.z>r.bounds.y0-.02&&p.z<r.bounds.y1+.02);
 const outside=p=>!inRoom(p);
 const outdoorFields=[],outdoorStarts=new Map();for(const lane of lanes)outdoorFields.push(yield* field(lane.frontage,outside));
 // Static outdoor navigation is shared; each child gets their own final place.
 const roomBounds=[...allData.rooms.map(r=>({x0:r.x0,z0:r.y0,x1:r.x1,z1:r.y1})),...existing.map(r=>({x0:r.bounds[0],z0:r.bounds[1],x1:r.bounds[2],z1:r.bounds[3]}))];
 model.isOutside=p=>!roomBounds.some(b=>p.x>b.x0-.22&&p.x<b.x1+.22&&p.z>b.z0-.22&&p.z<b.z1+.22);
 const crossesRoom=(a,b,r)=>{
  let lo=0,hi=1;
  for(const [v,d,l,u]of [[a.x,b.x-a.x,r.x0-.02,r.x1+.02],[a.z,b.z-a.z,r.z0-.02,r.z1+.02]]){
   if(Math.abs(d)<1e-10){if(v<=l||v>=u)return false;}
   else{let p=(l-v)/d,q=(u-v)/d;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);}
  }
  return lo<hi-1e-8&&hi>0&&lo<1;
 };
 model.clearOutside=(a,b)=>clear(a,b)&&!roomBounds.some(r=>crossesRoom(a,b,r));
 model.openGround=p=>{let clearRays=0;for(let i=0;i<16;i++){const angle=i*Math.PI/8;if(model.clearOutside(p,{x:p.x+.55*Math.cos(angle),z:p.z+.55*Math.sin(angle)}))clearRays++;}return clearRays>=12;};
 const outdoorValid=new Uint8Array(N);
 for(let i=0;i<N;i++){outdoorValid[i]=valid[i]&&!roomBounds.some(b=>px(i)>b.x0-.02&&px(i)<b.x1+.02&&pz(i)>b.z0-.02&&pz(i)<b.z1+.02);if(i%2048===0)yield 'outdoor routes';}
 const visited=new Uint32Array(N),costs=new Float64Array(N),parents=new Int32Array(N);let search=0;
 function outdoorPath(a,target,people=[],guides){
  const peopleClear=(u,v)=>people.every(b=>segmentDistance(b,u,v)>=Math.min(.22,distance(u,b))-1e-7);
  const visible=(u,v)=>model.clearOutside(u,v)&&peopleClear(u,v);
  if(visible(a,target))return [{x:a.x,z:a.z},{x:target.x,z:target.z}];
  // Reset already computed a clear route from this exit to the assembly area.
  // Reuse it instead of running another full-campus search per departing pupil.
  if(!people.length&&guides?.length){
   const raw=[{x:a.x,z:a.z},...guides,{x:target.x,z:target.z}],path=[raw[0]];let connected=true;
   for(let i=0;i<raw.length-1;){let j=Math.min(raw.length-1,i+60);while(j>i&&!visible(raw[i],raw[j]))j--;if(j===i){connected=false;break;}path.push(raw[j]);i=j;}
   if(connected)return path;
  }
  const occupiedBins=new Map(),personCell=.5;
  for(const b of people){const k=Math.floor(b.x/personCell)+','+Math.floor(b.z/personCell);if(!occupiedBins.has(k))occupiedBins.set(k,[]);occupiedBins.get(k).push(b);}
  const available=(p,from)=>{
   if(!people.length)return true;
   const x=Math.floor(p.x/personCell),z=Math.floor(p.z/personCell);
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const b of occupiedBins.get((x+dx)+','+(z+dz))||[])if(distance(p,b)<.22||(from&&segmentDistance(b,from,p)<.21999))return false;
   return true;
  };
  let end=-1,best=.4;
  const tx=Math.round((target.x-x0)/h),tz=Math.round((target.z-z0)/h);
  for(let z=Math.max(0,tz-3);z<=Math.min(nz-1,tz+3);z++)for(let x=Math.max(0,tx-3);x<=Math.min(nx-1,tx+3);x++){
   const i=z*nx+x,p=point(i),d=distance(target,p);
   if(outdoorValid[i]&&d<best&&available(p)&&visible(p,target)){end=i;best=d;}
  }
  if(end<0)return null;
  const stamp=++search,heap=[];
  function push(node){heap.push(node);let j=heap.length-1;while(j){const p=(j-1)>>1;if(heap[p].f<=node.f)break;heap[j]=heap[p];j=p;}heap[j]=node;}
  function pop(){const first=heap[0],last=heap.pop();if(heap.length){let j=0;while(j*2+1<heap.length){let c=j*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[j]=heap[c];j=c;}heap[j]=last;}return first;}
  const sx=Math.round((a.x-x0)/h),sz=Math.round((a.z-z0)/h);
  for(let z=Math.max(0,sz-3);z<=Math.min(nz-1,sz+3);z++)for(let x=Math.max(0,sx-3);x<=Math.min(nx-1,sx+3);x++){
   const i=z*nx+x,p=point(i),g=distance(a,p);
   if(g>.42||!outdoorValid[i]||!available(p)||!visible(a,p))continue;
   visited[i]=stamp;costs[i]=g;parents[i]=-1;push({i,g,f:g+distance(p,point(end))});
  }
  let found=false;
  for(let count=0;heap.length&&count<120000;count++){
   const node=pop(),i=node.i;if(node.g!==costs[i])continue;
   if(i===end){found=true;break;}
   for(let d=0;d<8;d++){
    if(!(edges[i]&(1<<d)))continue;const j=i+offset[d];
    if(!outdoorValid[j]||!available(point(j),point(i)))continue;
    const g=node.g+h*(d>=4?Math.SQRT2:1);
    if(visited[j]===stamp&&g>=costs[j])continue;
    visited[j]=stamp;costs[j]=g;parents[j]=i;push({i:j,g,f:g+distance(point(j),point(end))});
   }
  }
  if(!found)return null;
  const reverse=[];for(let i=end;i>=0;i=parents[i])reverse.push(point(i));
  const raw=[{x:a.x,z:a.z},...reverse.reverse(),{x:target.x,z:target.z}],path=[raw[0]];
  for(let i=0;i<raw.length-1;){let j=Math.min(raw.length-1,i+60);while(j>i+1&&!visible(raw[i],raw[j]))j--;path.push(raw[j]);i=j;}
  return path;
 }
 model.startOutdoor=a=>{
  const target=a.assemblyTarget||takeAssemblySlot(a);if(!target)return false;
  a.assemblyTarget=target;a.slotPool=null;if(a.assemblyAssignedAt===undefined)a.assemblyAssignedAt=model.time;
  const path=outdoorPath(a,target,[],outdoorStarts.get(a.id));
  if(!path)return false;
  a.path=path;a.index=1;a.dynamicPath=false;a.remaining=path.reduce((n,p,i)=>n+(i?distance(p,path[i-1]):0),0);a.freeWalking=true;a.edgeActive=false;
  a.outdoorProgressAt=model.time;a.outdoorBest=distance(a,target);return true;
 };
 model.repathOutdoor=a=>{
  const people=model.agents.filter(b=>b!==a&&(b.done||(b.waitSeconds||0)>.3));
  const path=outdoorPath(a,a.assemblyTarget,people);
  if(path){a.path=path;a.index=1;a.dynamicPath=true;a.edgeActive=false;}
 };

 // Registered seating first; overflow pupils stand in distributed clear floor space.
 const placed=[];
 const spare=p=>free(p)&&!placed.some(q=>distance(p,q)<.24);
 const halton=(n,b)=>{let f=1,r=0;while(n){f/=b;r+=f*(n%b);n=Math.floor(n/b);}return r;};
 const getStart=(preferred,bounds,reach,fixed=false)=>{for(const p of preferred){if(spare(p)){const i=nearest(p,.27);if(i>=0&&reach(i)&&placed.every(q=>distance(point(i),q)>=.22)){placed.push(p);return {p,i,seated:p.seated!==false};}}}if(fixed)return null;for(let k=1;k<=5000;k++){const p={x:bounds.x0+.18+halton(k,2)*(bounds.x1-bounds.x0-.36),z:bounds.y0+.18+halton(k,3)*(bounds.y1-bounds.y0-.36)};if(spare(p)){const i=nearest(p,.22);if(i>=0&&reach(i)&&placed.every(q=>distance(point(i),q)>=.22)){placed.push(p);return {p,i,seated:false};}}}return null;};
 function trace(f,start){const path=[point(start)];for(let i=start,n=0;n<N;n++){if(f.next[i]===i)return path;i=f.next[i];if(i<0)return null;path.push(point(i));}return null;}
 function finish(a,path,entryStart){
  const group=formations.get(a.room),indices=group?.laneIndices||lanes.map((_,i)=>i);
  const options=indices.map(c=>({c,d:outdoorFields[c].next[entryStart]>=0?outdoorFields[c].depth[entryStart]+(group?lanes[c].used:lanes[c].supportUsed)*2:Infinity})).filter(q=>group||lanes[q.c].supportUsed<lanes[q.c].slots.length).sort((a,b)=>a.d-b.d),pick=options[0];
  if(!pick||!Number.isFinite(pick.d)||(a.homeBounds&&!group)){a.blocked=true;a.reason='No clear route or class formation at assembly';return;}
  const lane=lanes[pick.c],tail=trace(outdoorFields[pick.c],entryStart);outdoorStarts.set(a.id,tail);if(!a.homeBounds)path.push(...tail);
  a.slotPool=group?group.slots:lane.slots;lane.used++;if(!group)lane.supportUsed++;a.path=path;a.index=1;a.assembly=true;a.delay=0;a.remaining=path.reduce((sum,p,i)=>sum+(i?distance(p,path[i-1]):0),0);
 }
 for(const plan of model.plans){const people=model.agents.filter(a=>a.room===plan.room),b=plan.bounds,within=p=>p.x>=b.x0-.45&&p.x<=b.x1+.45&&p.z>=b.y0-.45&&p.z<=b.y1+.45;
  const doors=[];for(const d of plan.doors||[]){const coord=(d.opening[0]+d.opening[1])/2,side=d.side==='min'?-1:1,p=d.axis==='x'?{x:(side<0?b.x0:b.x1)+side*.42,z:coord}:{x:coord,z:(side<0?b.y0:b.y1)+side*.42},i=nearest(p,.28),approach=i<0?Infinity:Math.min(...outdoorFields.map(f=>f.next[i]>=0?f.depth[i]:Infinity))*h*1.12;if(i>=0&&Number.isFinite(approach))doors.push({...d,p,i,approach,f:yield* field([point(i)],within),load:0});}
  let seatIndex=0;const starts=[];
  for(const a of people){yield 'classroom starts';a.homeBounds=b;const fixed=fixedStarts?.get(a.id);if(fixed){a.x=fixed.x;a.z=fixed.z;a.seatYaw=fixed.seatYaw;a.seated=fixed.seated;}const preferred=fixedStarts?[fixedStarts.get(a.id)].filter(Boolean):a.teacher?(plan.teacherSeats||[]):(plan.seats||[]).slice(seatIndex++);const start=getStart(preferred,b,i=>doors.some(d=>d.f.next[i]>=0),!!fixedStarts);if(!start){a.blocked=true;a.reason=fixedStarts?'Exact starting position has no clear route with these doors':'No clear occupied floor space';continue;}a.x=start.p.x;a.z=start.p.z;a.seatYaw=start.p.yaw;a.seated=start.seated&&!a.teacher;
   const costs=doors.filter(d=>d.f.next[start.i]>=0).map(d=>({d,cost:d.f.depth[start.i]*h*1.12+d.approach}));
   const choices=costs.map(q=>({...q,cost:q.cost+(a.teacher?0:q.d.load*.48)})).sort((a,b)=>a.cost-b.cost),door=choices[0]?.d;if(!door){a.blocked=true;continue;}if(!a.teacher)door.load++;
   starts.push({a,start,costs,door});
  }
  // Keep the established modest exit split, but give rear places to pupils
  // whose actual position makes that route least costly. Seat array order
  // should not make a front-adjacent child swap with a rear-adjacent child.
  rebalanceDoorAssignments(starts,doors);
  for(const {a,start,door} of starts){yield 'classroom routes';a.exit=door.face;const path=[start.p,...trace(door.f,start.i)];a.blocked=false;finish(a,path,door.i);}

 }
 for(const g of extras){const b={x0:g.x0,x1:g.x1,y0:g.z0,y1:g.z1};for(let n=0;n<g.count;n++){yield 'support starts';const id=10000+model.agents.length,preferred=fixedStarts?[fixedStarts.get(id)].filter(Boolean):g.starts||[];const start=getStart(preferred,b,i=>outdoorFields.some(f=>f.next[i]>=0),!!fixedStarts);if(!start){const fixed=fixedStarts?.get(id);if(fixed)model.agents.push({id,room:100+g.group,source:g.label,x:fixed.x,z:fixed.z,done:false,blocked:true,reason:'Exact starting position has no clear route with these doors',waitSeconds:0});else model.unplaced=(model.unplaced||0)+1;continue;}const a={id:10000+model.agents.length,room:100+g.group,source:g.label,x:start.p.x,z:start.p.z,done:false,blocked:false,waitSeconds:0};model.agents.push(a);finish(a,[start.p],start.i);}}
 model.detour=(a,nearby)=>{if(a.done||a.blocked)return;const start=nearest(a,.25);if(start<0)return;const wide=a.waitSeconds>5||a.stallSeconds>6,finishNearby=wide&&distance(a,a.path.at(-1))<14,others=model.agents.filter(b=>b!==a&&distance(a,b)<(finishNearby?17:wide?9:4)),seedOthers=others.filter(b=>distance(a,b)<.7),occupied=p=>(nearby?nearby(p):others).some(b=>b!==a&&distance(p,b)<.224),limit=finishNearby?a.path.length-1:Math.min(a.path.length-1,a.index+(wide?40:12));let goal=limit;while(goal>a.index&&occupied(a.path[goal]))goal--;if(goal<=a.index)return;const target=a.path[goal],end=nearest(target,.22);if(end<0)return;const came=new Map(),q=[];const sx=Math.round((a.x-x0)/h),sz=Math.round((a.z-z0)/h);for(let zz=sz-3;zz<=sz+3;zz++)for(let xx=sx-3;xx<=sx+3;xx++){const i=zz*nx+xx;if(i<0||i>=N||!valid[i])continue;const p=point(i);if(distance(a,p)>.42||occupied(p)||!clear(a,p))continue;const dx=p.x-a.x,dz=p.z-a.z,l=dx*dx+dz*dz;if(seedOthers.some(b=>{const t=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.z-a.z)*dz)/(l||1)));return Math.hypot(a.x+t*dx-b.x,a.z+t*dz-b.z)<.2149;}))continue;came.set(i,-1);q.push(i);}for(let k=0;k<q.length&&k<(finishNearby?30000:wide?18000:2000)&&!came.has(end);k++){const i=q[k];for(let d=0;d<8;d++){if(!(edges[i]&(1<<d)))continue;const j=i+offset[d],p=point(j);if(came.has(j)||distance(p,a)>(finishNearby?16:wide?7:2.8)||occupied(p))continue;const u=point(i),n=Math.ceil(distance(u,p)/.07);let ok=true;for(let v=1;v<=n;v++)if(occupied({x:u.x+(p.x-u.x)*v/n,z:u.z+(p.z-u.z)*v/n})){ok=false;break;}if(ok){came.set(j,i);q.push(j);}}}if(!came.has(end))return;const path=[];for(let j=end;j>=0;j=came.get(j))path.push(point(j));path.reverse();if(path.length&&clear(a,path[0])){a.path.splice(a.index,goal-a.index,...path);a.edgeActive=false;a.waitSeconds=0;}};
 model.capacity=assemblyCapacity;
 return model;
}
function routeToAssembly(...args){const work=assemblyRouteWork(...args);for(let item=work.next();!item.done;item=work.next()){}return args[0];
}
// Advance route preparation in short, cancellable tasks. Routing order stays identical
// to routeToAssembly; only the browser scheduling changes.
function prepareRoutes(work,options={}){
 const schedule=options.schedule||((fn)=>root.setTimeout(fn,0)),unschedule=options.unschedule||((id)=>root.clearTimeout(id)),clock=options.clock||(()=>root.performance?.now?.()||Date.now());
 let active=true,timer=null,phase='starting positions',error=null;
 const state=()=>({active,phase,error});
 function cancel(){if(!active)return;active=false;phase='cancelled';if(timer!==null)unschedule(timer);timer=null;work=null;}
 function tick(){
  timer=null;if(!active)return;const deadline=clock()+8;let advances=0;
  try{do{const item=work.next();if(item.done){active=false;phase='ready';work=null;options.onReady?.(item.value);return;}if(typeof item.value==='string')phase=item.value;advances++;}while(active&&advances<8&&clock()<deadline);
   options.onProgress?.(state());if(active)timer=schedule(tick);
  }catch(e){active=false;phase='failed';error=String(e?.message||'Could not prepare routes');work=null;options.onError?.(state());}
 }
 timer=schedule(tick);return {cancel,get:state};
}
// Measurement is separate from routing: turning it on cannot alter a path or priority.
function sanitizeSettings(value={},base={}){
 if(!value||typeof value!=='object'||Array.isArray(value))value={};
 const s={scope:'all',count:48,exits:'both',extras:true,speed:1,roomCounts:{},...base};
 if(['all','existing','proposal','A','B'].includes(value.scope))s.scope=value.scope;
 if(['both','rear','courtyard'].includes(value.exits))s.exits=value.exits;
 if(Number.isFinite(value.count))s.count=Math.max(1,Math.min(100,Math.round(value.count)));
 if(typeof value.extras==='boolean')s.extras=value.extras;
 if([1,2,4,8,16].includes(value.speed))s.speed=value.speed;
 if(value.roomCounts&&typeof value.roomCounts==='object'&&!Array.isArray(value.roomCounts)){
  s.roomCounts={};for(const [key,n] of Object.entries(value.roomCounts).slice(0,20))if(/^[a-zA-Z0-9 _-]{1,40}$/.test(key)&&!['__proto__','prototype','constructor'].includes(key)&&Number.isFinite(n))s.roomCounts[key]=Math.max(1,Math.min(100,Math.round(n)));
 }
 return {...s,roomCounts:{...s.roomCounts}};
}
function beginStudy(model,settings){
 const starts=model.agents.map(a=>[a.id,a.room,!!a.teacher,+a.x.toFixed(4),+a.z.toFixed(4)]);
 // Matching means the exact same people at the same starting positions, not just equal totals.
 const matchKey=JSON.stringify({starts,unplaced:model.unplaced||0,rooms:model.plans.map(p=>[p.label,p.bounds,p.obstacles])});
 model.study={settings:sanitizeSettings(settings),matchKey,starts:model.agents.map(a=>({id:a.id,x:a.x,z:a.z,seated:a.seated,seatYaw:a.seatYaw})),arrivals:new Set(),crossed:new Set(),time95:null,lastArrival:null,peakIndoorWaiting:0,peakDoorWaiting:0,lastSampleTime:0,doorUse:{courtyard:0,rear:0},total:model.agents.length,rooms:model.plans.map(p=>({room:p.room,label:p.label||'Room '+p.room,total:model.agents.filter(a=>a.room===p.room).length,clearedAt:null,peakIndoorWaiting:0,peakDoorWaiting:0,waitingPersonSeconds:0,doorQueuePeaks:{courtyard:0,rear:0},doorUse:{courtyard:0,rear:0}}))};
 return model.study;
}
function sampleStudy(model){
 const s=model.study;if(!s)return;
 let waiting=0,doorWaiting=0;const dt=Math.max(0,model.time-s.lastSampleTime),roomCounts=new Map(s.rooms.map(r=>[r.room,{waiting:0,courtyard:0,rear:0}]));
 for(const a of model.agents){
  if(a.done&&!s.arrivals.has(a.id)){s.arrivals.add(a.id);s.lastArrival=model.time;}
  if(a.homeBounds&&!a.done&&!a.blocked&&!a.outdoors&&a.waiting){waiting++;const tally=roomCounts.get(a.room);if(tally){tally.waiting++;const plan=model.plans.find(p=>p.room===a.room),door=plan?.doors?.find(d=>d.face===a.exit);if(door){const b=plan.bounds,coord=(door.opening[0]+door.opening[1])/2,p=door.axis==='x'?{x:door.side==='min'?b.x0:b.x1,z:coord}:{x:coord,z:door.side==='min'||door.face==='rear'?b.y0:b.y1};if(distance(a,p)<=1.5){tally[a.exit]++;doorWaiting++;}}}}
  if(a.exit&&a.outdoors&&!s.crossed.has(a.id)){s.crossed.add(a.id);if(Object.hasOwn(s.doorUse,a.exit)){s.doorUse[a.exit]++;const room=s.rooms.find(r=>r.room===a.room);if(room)room.doorUse[a.exit]++;}}
 }
 s.peakIndoorWaiting=Math.max(s.peakIndoorWaiting,waiting);s.peakDoorWaiting=Math.max(s.peakDoorWaiting,doorWaiting);s.lastSampleTime=model.time;
 for(const room of s.rooms){const tally=roomCounts.get(room.room);room.peakIndoorWaiting=Math.max(room.peakIndoorWaiting,tally.waiting);room.peakDoorWaiting=Math.max(room.peakDoorWaiting,tally.courtyard+tally.rear);room.waitingPersonSeconds+=tally.waiting*dt;for(const face of ['courtyard','rear'])room.doorQueuePeaks[face]=Math.max(room.doorQueuePeaks[face],tally[face]);if(room.clearedAt===null&&model.agents.filter(a=>a.room===room.room).every(a=>a.outdoors||a.done))room.clearedAt=model.time;}
 if(s.time95===null&&s.total>0&&s.arrivals.size>=Math.ceil(s.total*.95))s.time95=model.time;
}
// Classroom threshold clearance and assembly are distinct observed milestones.
// Support-area occupants count towards assembly, never classroom clearance.
function evacuationMilestones(model){
 const study=model?.study,rooms=study?.rooms||[],cleared=rooms.filter(r=>r.total>0&&Number.isFinite(r.clearedAt)),unplaced=model?.unplaced||0;
 const classroomsCleared=!unplaced&&rooms.length>0&&cleared.length===rooms.length?Math.max(...cleared.map(r=>r.clearedAt)):null;
 const allAssembled=!unplaced&&model?.agents?.length>0&&model.agents.every(a=>a.done)&&Number.isFinite(study?.lastArrival)?study.lastArrival:null;
 return {classroomsCleared,allAssembled,clearedRooms:cleared.length,totalRooms:rooms.length};
}
function studyResult(model,{allowIncomplete=false}={}){
 const s=model.study,complete=!model.unplaced&&model.agents.length>0&&model.agents.every(a=>a.done);if(!s||!allowIncomplete&&!complete)return null;
 return {complete,classroomsCleared:evacuationMilestones(model).classroomsCleared,remaining:model.agents.filter(a=>!a.done).length,blocked:model.agents.filter(a=>a.blocked).length,unplaced:model.unplaced||0,elapsed:model.time,rooms:s.rooms.map(r=>({...r,doorQueuePeaks:{...r.doorQueuePeaks},doorUse:{...r.doorUse}})),peakDoorWaiting:s.peakDoorWaiting,settings:sanitizeSettings(s.settings),matchKey:s.matchKey,total:s.total,children:model.agents.filter(a=>!a.teacher).length,teachers:model.agents.filter(a=>a.teacher).length,time95:s.time95,lastArrival:s.lastArrival,peakIndoorWaiting:s.peakIndoorWaiting,doorUse:{...s.doorUse}};
}
function compareDoorChoices(prepare,options={}){
 const schedule=options.schedule||((fn)=>root.setTimeout(fn,0)),unschedule=options.unschedule||((id)=>root.clearTimeout(id)),clock=options.clock||(()=>root.performance?.now?.()||Date.now()),maxSeconds=Math.max(.05,Math.min(900,Number(options.maxSeconds)||900)),choices=['both','courtyard','rear'];
 let active=true,timer=null,index=0,work=null,candidate=null,phase='preparing',results=[],error=null;
 const state=()=>({active,phase,choice:choices[Math.min(index,2)],completed:results.length,total:3,time:candidate?.time||0,error,results:results.map(r=>({...r}))});
 function stop(reason='Cancelled'){if(!active)return;active=false;phase='cancelled';if(timer!==null)unschedule(timer);timer=null;work=null;candidate=null;options.onFinish?.({...state(),reason});}
 function tick(){
  timer=null;if(!active)return;const deadline=clock()+8;let count=0;
  try{do{
   if(!work&&!candidate){phase='preparing';work=prepare(choices[index]);if(!work||typeof work.next!=='function')throw Error('Comparison route preparation is unavailable.');}
   if(work){const item=work.next();if(item.done){candidate=item.value;work=null;if(!candidate?.study)throw Error('Comparison has no starting-position record.');phase='running';}}
   else if(candidate){step(candidate,.05);if(candidate.agents.every(a=>a.done||a.blocked)||candidate.time>=maxSeconds){const result=studyResult(candidate,{allowIncomplete:true});if(!result)throw Error('Comparison result is unavailable.');results.push(result);options.onResult?.(result);candidate=null;index++;if(index>=choices.length){active=false;phase='complete';options.onProgress?.(state());options.onFinish?.(state());return;}}}
   count++;
  }while(active&&count<16&&clock()<deadline);
  options.onProgress?.(state());if(active)timer=schedule(tick);
  }catch(e){active=false;phase='failed';error=String(e?.message||'Comparison failed');work=null;candidate=null;options.onFinish?.(state());}
 }
 timer=schedule(tick);return {cancel:stop,get:state};
}
// Compact results use the same stored measurements as the detailed cards.
function comparisonSummary(runs,currentKey){
 const choices=['both','courtyard','rear'],labels={both:'Both doors',courtyard:'Courtyard only',rear:'Rear only'},matching=(runs||[]).filter(r=>r.matchKey===currentKey),latest=new Map();
 for(const run of matching)if(choices.includes(run.settings?.exits))latest.set(run.settings.exits,run);
 const complete=[...latest.values()].filter(r=>r.complete!==false&&Number.isFinite(r.lastArrival)),best=complete.length>1?Math.min(...complete.map(r=>r.lastArrival)):null;
 const rows=choices.map(choice=>{const run=latest.get(choice);if(!run)return {choice,label:labels[choice],status:'not-run',time:null,delta:null,fastest:false,text:'Not run'};
  if(run.complete===false||!Number.isFinite(run.lastArrival))return {choice,label:labels[choice],status:'incomplete',time:null,delta:null,fastest:false,text:'Incomplete'+(Number.isFinite(run.remaining)?' · '+run.remaining+' remaining':'')};
  const delta=best===null?null:Math.max(0,run.lastArrival-best),fastest=delta!==null&&delta<.025;
  return {choice,label:labels[choice],status:'complete',time:run.lastArrival,delta,fastest,text:run.lastArrival.toFixed(1)+' s'+(delta===null?'':fastest?' · quickest':' · +'+delta.toFixed(1)+' s')};
 });
 return {rows,bestTime:best,matchingCount:matching.length,comparable:complete.length>1,hasPrevious:(runs||[]).length>matching.length};
}
root.HopeEvacuationMath={rebalanceDoorAssignments,build,buildCampus,step,routeToAssembly,assemblyRouteWork,prepareRoutes,compareDoorChoices,roomColors,sanitizeSettings,beginStudy,sampleStudy,studyResult,comparisonSummary,evacuationMilestones};
if(!root.document||!root.hopeEvacuationScene)return;
const doc=root.document,scene=root.hopeEvacuationScene,el=id=>doc.getElementById(id);let model=null,playing=false,raf=0,last=null,carry=0,lastPaintTime=0,expectedDoors=[],roomCounts={},runs=[],runId=0,comparison=null,setup=null,setupPhase='idle',setupScope=null;
const previewDoors=new Map();let previewInterruptedSetup=false;
const style=doc.createElement('style');style.textContent=`#hopeEvacPanel header::before{content:"";position:absolute;left:-14px;right:-14px;top:-16px;bottom:0;background:#f9fcf8;z-index:-1}#hopeEvacPanel header{position:sticky;top:0;z-index:2;background:#f9fcf8;padding:5px 0}#hopeEvacPanel{position:fixed;z-index:125;right:14px;top:70px;width:min(350px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:70px;background:#f9fcf8;border:1px solid #acc8bc;border-radius:14px;padding:14px;box-sizing:border-box;color:#173a32;font:12px/1.4 system-ui}#hopeEvacPanel[hidden]{display:none!important}#hopeEvacPanel h2{font-size:15px;margin:0}#hopeEvacPanel header,#hopeEvacPanel .evacRow{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px}#hopeEvacPanel button,#hopeEvacPanel select,#hopeEvacPanel input{font:12px system-ui;min-height:38px;border:1px solid #aac0b3;border-radius:7px;background:white;color:#174c3d;padding:6px;max-width:150px}#hopeEvacPanel p{font-size:11px;margin:8px 0}#hopeEvacPanel canvas{width:100%;height:auto;background:#fff}#hopeEvacPanel summary{cursor:pointer}#hopeEvacPanel .evacMilestones{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:7px 0;padding:9px;background:#edf5f0;border:1px solid #c4d8cc;border-radius:10px}#hopeEvacPanel .evacMilestones>div{min-width:0}#hopeEvacPanel .evacMilestones span{display:block;font-size:11px;line-height:1.3}#hopeEvacPanel .evacMilestones strong{display:block;font-size:16px;line-height:1.4;font-variant-numeric:tabular-nums}#hopeEvacPanel .evacCompare{border-top:1px solid #d5e2d9;margin-top:12px;padding-top:12px}#hopeEvacPanel .evacCompare h3{font-size:13px;margin:0}#hopeEvacPanel .evacRun{padding:10px;background:#edf5f0;border:1px solid #c4d8cc;border-radius:10px;margin:8px 0}#hopeEvacPanel .evacRun.unmatched{background:#faf6ed;border-color:#d9cfb7}#hopeEvacPanel .evacRun dl{display:grid;grid-template-columns:1fr auto;gap:3px;margin:7px 0}#hopeEvacPanel .evacRun dt,#hopeEvacPanel .evacRun dd{margin:0}#hopeEvacPanel .evacRun dd{font-weight:600}#hopeEvacPanel .evacRun small{display:block;line-height:1.5}#hopeEvacPanel .evacRun button{min-height:30px;padding:4px 8px}#hopeEvacPanel #hopeEvacRoomCounts input{width:64px}#hopeEvacPanel .evacCompareNote{color:#63786b}#hopeEvacPanel .evacAutoCompare{display:block;margin:9px 0;padding:8px;background:#edf5f0;border-radius:10px}#hopeEvacPanel .evacAutoCompare button{width:100%;max-width:none;min-height:44px}#hopeEvacPanel .evacAutoCompare p{font-size:10px;margin:6px 0 0}#hopeEvacPanel .evacRun table{width:100%;border-collapse:collapse;font-size:10px}#hopeEvacPanel .evacRun td,#hopeEvacPanel .evacRun th{text-align:left;border-bottom:1px solid #d8e4d9;padding:4px 2px}#hopeEvacPanel .evacCompactResults{display:block;margin:9px 0;padding:9px;background:#f0f6ee;border:1px solid #c9ddca;border-radius:10px}#hopeEvacPanel .evacCompactResults[hidden]{display:none!important}#hopeEvacPanel .evacCompactResults h3{font-size:12px;margin:0 0 5px}#hopeEvacPanel .evacCompactResults table{width:100%;border-collapse:collapse;font-size:11px}#hopeEvacPanel .evacCompactResults th,#hopeEvacPanel .evacCompactResults td{text-align:left;padding:7px 3px;border-bottom:1px solid #d7e4d4}#hopeEvacPanel .evacCompactResults td{text-align:right;font-variant-numeric:tabular-nums}#hopeEvacPanel .evacCompactResults tr[data-fastest=true]{color:#17614b;font-weight:750}#hopeEvacPanel .evacCompactResults button{width:100%;max-width:none;min-height:44px;margin-top:7px}#hopeEvacPanel .evacCompactResults p{font-size:10px;line-height:1.4;margin:5px 0}#hopeEvacStart{width:100%;font-size:12px;text-align:left;min-height:40px} #hopeEvacPanel #hopeEvacClose{min-width:40px;flex-shrink:0;font-size:18px}@media(max-width:700px){#hopeEvacPanel button,#hopeEvacPanel select,#hopeEvacPanel input[type=number]{min-height:44px}#hopeEvacPanel #hopeEvacClose{min-width:44px}#hopeEvacPanel{top:auto;bottom:8px;max-height:65dvh}}`;doc.head.appendChild(style);
const entry=doc.createElement('div');entry.className='constructionEntry';entry.innerHTML='<button id="hopeEvacStart" type="button" aria-expanded="false">Evacuation →</button>';el('hopeSunPanel').appendChild(entry);
const panel=doc.createElement('section');panel.id='hopeEvacPanel';panel.hidden=true;panel.setAttribute('aria-label','Evacuation');panel.innerHTML=`<header><h2>Evacuation</h2><button id="hopeEvacClose" aria-label="Close evacuation">×</button></header><p>Classrooms → doors → assembly · free movement outdoors</p><output id="hopeEvacDoorPreviewStatus" role="status" aria-live="polite" aria-atomic="true"></output><div class="evacViews" aria-label="Evacuation camera views"><button data-evac-view="campus">Campus</button><button data-evac-view="classroom">Classroom</button><button data-evac-view="assembly">Assembly</button></div><label class="evacRow">Population preset<select id="hopeEvacPreset"><option value="custom">Custom · selected rooms</option><option value="current">Current school · ~150 children</option><option value="school">Expanded campus · 300 children</option><option value="event">Event scenario · 450 children</option></select></label><p id="hopeEvacScenarioNote">Custom model population. Use Current school for an illustrative ~150-child setup in the existing blocks.</p><label class="evacRow">Buildings<select id="hopeEvacScope"><option value="existing">Existing Blocks A + B</option><option value="proposal">2027 classrooms</option><option value="A">Block A</option><option value="B">Block B</option><option value="all" selected>Whole campus</option></select></label><label class="evacRow">Pupils / room<input id="hopeEvacCount" type="number" min="1" max="100" value="48"></label><details><summary>Individual classroom counts</summary><div id="hopeEvacRoomCounts"></div><p>Changing pupils / room above applies to every selected classroom. Each includes one teacher.</p></details><label class="evacRow">Exit preset<select id="hopeEvacExits"><option value="both">Both</option><option value="courtyard">Courtyard only · rear unavailable</option><option value="rear">Rear only · courtyard unavailable</option></select></label><div class="evacRow"><button id="hopeEvacPlay">Play</button><button id="hopeEvacReset">Reset</button><select id="hopeEvacSpeed" aria-label="Playback speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option><option value="16">16×</option></select></div><label><input type="checkbox" id="hopeEvacExtras" checked> Include toilets, kitchens, storage & forest (39)</label><p id="hopeEvacStatus" role="status"></p><div class="simEvacStats"><div><strong id="hopeEvacArrived">0</strong><span>At assembly</span></div><div><strong id="hopeEvacWaiting">0</strong><span>Waiting</span></div><div><strong id="hopeEvacElapsed">0 s</strong><span>Elapsed</span></div></div><div class="simMobileQuick evacMilestones" aria-label="Evacuation milestones"><div title="Time when everyone in the selected classrooms has crossed a classroom exit"><span>Classrooms cleared</span><strong id="hopeEvacClassroomsCleared">—</strong></div><div title="Time when every modelled person, including support areas, has reached assembly"><span>All assembled</span><strong id="hopeEvacAllAssembled">—</strong></div></div><div id="hopeEvacMovement" class="evacMovement" aria-live="off"></div><details class="evacRoomDetails"><summary>Rooms &amp; door usage</summary><div id="hopeEvacRooms"></div><p id="hopeEvacDoorTotals"></p></details><div class="simMobileQuick evacAutoCompare"><button id="hopeEvacCompareAll" type="button">Compare all 3 door choices</button><p id="hopeEvacCompareProgress">Same people and starts · both / courtyard / rear</p></div><section id="hopeEvacCompactResults" class="simMobileQuick evacCompactResults" aria-label="Door comparison summary" hidden><h3>Door comparison</h3><p id="hopeEvacCompactNote"></p><table aria-label="Same-start evacuation results"><thead><tr><th scope="col">Doors</th><th scope="col">Last at assembly</th></tr></thead><tbody id="hopeEvacCompactRows"></tbody></table><button type="button" id="hopeEvacViewResults">View details</button></section><section class="evacCompare" aria-label="Compare completed evacuations"><div class="evacRow"><h3>Compare door choices</h3><button id="hopeEvacClearRuns" type="button">Clear runs</button></div><p id="hopeEvacCompareNote" class="evacCompareNote">Completed runs are saved here for this session. Run the same population with another door choice to compare.</p><div id="hopeEvacRuns"></div><p>95% arrival and last arrival use simulation time; playback speed does not change results. Peak waiting counts people waiting inside, not only at doorways.</p></section><canvas id="hopeEvacPlan" width="640" height="480" aria-label="Campus route plan: room colours moving, amber waiting, green assembled, red blocked"></canvas><p>Moving: room colours · waiting: amber · assembled: green · blocked: red. One taller, purple teacher per classroom leaves last and stands in front of the class.</p><details><summary>Assumptions & routes</summary><p>Each classroom has its selected number of pupils and one teacher. The default is 48 pupils per room; individual counts can be adjusted up to 100. The Current school preset represents about 150 children across existing Blocks A and B and the support areas: 111 in classrooms plus 39 elsewhere, with six illustrative classroom teachers. This is a reference scenario, not an observed distribution. Expanded campus uses 261 in classrooms plus 39 elsewhere and nine teachers; Event uses 411 plus 39 and nine teachers. Expanded and event scenarios include the proposed classrooms. Neither teacher counts nor individual room distributions are attendance records. These are illustrative planning choices, not enrollment records. Optional groups: one pupil in each of five T01 and five T02 cubicles; former kitchen 7; storage 7; current kitchen 10; forest 5. Starting positions use modelled seats first. Extra pupils beyond available seats stand at distributed clear floor positions; increasing the count does not add furniture. People keep separate positions; timing and behaviour remain illustrative. The chosen doors are open; outdoor routes and the assembly point are unverified.</p><p>Illustrative simulation, not a safety assessment. Modelled obstacle clearance, a 0.16 m route-planning grid and 0.8 m/s illustrative speed. Door choice estimates the full indoor and outdoor walk with a small illustrative queue allowance. Within that split, pupils are matched to the door requiring the least extra walking. The first pupils to leave take the centre-facing rows of their class group; later pupils fill the outer rows, keeping their walk shorter. Each teacher waits for every pupil in their classroom to exit, then follows and stands in front of their class. Teachers are shown taller and in purple. Outdoor movement uses separate destinations with immediate body avoidance. Gathering positions avoid planted islands. Intermediate outdoor route points are pass-through guides; they are not reserved stopping places. Support-building positions are approximate. Routes avoid modelled furniture and the major building footprints, but the position of furniture and doors is approximate. Starting positions and timing are illustrative; the real occupied layout, exits and assembly area require professional review. To compare an unavailable exit, select Courtyard only or Rear only and repeat the same population. Compare the complete route as well as door waiting. Before interpreting times, check clear door widths, furniture and exit access against the real school and compare with an observed drill. No smoke, reaction or accessibility model.</p></details>`;doc.body.appendChild(panel);
function runFinished(){return !!model&&model.time>0&&(model.time>=900||model.agents.every(a=>a.done||a.blocked));}
function syncPlayback(){const button=el('hopeEvacPlay'),preparing=setupPhase==='preparing';button.textContent=preparing?'Preparing…':playing?'Pause':runFinished()?'Replay':model?.time>0?'Resume':'Play';button.disabled=preparing||!model?.study||previewDoors.size>0||!!comparison?.get().active;button.setAttribute('aria-pressed',String(playing));el('hopeEvacCompareAll').disabled=preparing||!model?.study||previewDoors.size>0;}
function pause(){playing=false;if(raf)root.cancelAnimationFrame(raf);raf=0;last=null;carry=0;syncPlayback();}
const roomRows=new Map();
function roomSummary(){const host=el('hopeEvacRooms');host.replaceChildren();roomRows.clear();for(const plan of model.plans){const row=doc.createElement('div');row.className='evacRoomRow';const dot=doc.createElement('i');dot.style.background=roomColors[(plan.room-1)%roomColors.length];const label=doc.createElement('span');label.textContent=plan.label||('Room '+plan.room);const value=doc.createElement('strong');row.append(dot,label,value);host.appendChild(row);roomRows.set(plan.room,value);}}
function scenarioNote(){const name=el('hopeEvacPreset').value,note=el('hopeEvacScenarioNote');if(!note)return;note.textContent=name==='current'?'Current-school reference · ~150 children in existing Blocks A/B and support areas; six illustrative classroom teachers. Room distribution is assumed.':name==='school'?'Expansion scenario · 300 children and nine illustrative classroom teachers; includes the proposed classrooms.':name==='event'?'Event scenario · 450 children and nine illustrative classroom teachers; includes the proposed classrooms.':'Custom model population · '+(el('hopeEvacScope').value==='proposal'?'proposed classrooms':el('hopeEvacScope').value==='existing'?'existing Blocks A + B':'selected buildings')+'. Counts and distribution are illustrative.';}
function render(){
 if(!model)return;scenarioNote();syncPlayback();
 lastPaintTime=model.time;
 const a=model.agents,done=a.filter(p=>p.done).length,blocked=a.filter(p=>p.blocked).length,waiting=a.filter(p=>p.waiting).length,outdoorYield=a.filter(p=>p.outdoors&&p.waiting).length,stalled=a.filter(p=>!p.done&&!p.blocked&&p.waitSeconds>=5).length;
 el('hopeEvacStatus').textContent=`${model.time.toFixed(1)} s · ${done}/${a.length} at assembly point · ${blocked} blocked${model.unplaced?' · '+model.unplaced+' unplaced':''} · ${waiting-outdoorYield} waiting inside · ${outdoorYield} yielding outside${stalled?' · '+stalled+' waiting 5+ s':''}`;
 const stat=(id,value)=>{const node=el(id);if(node)node.textContent=value;};stat('hopeEvacArrived',done+' / '+a.length);stat('hopeEvacWaiting',String(waiting));stat('hopeEvacElapsed',Math.round(model.time)+' s');
 const milestones=evacuationMilestones(model),milestoneText=time=>time===null?'—':time.toFixed(1)+' s';stat('hopeEvacClassroomsCleared',milestoneText(milestones.classroomsCleared));stat('hopeEvacAllAssembled',milestoneText(milestones.allAssembled));
 const inside=a.filter(p=>!p.done&&p.homeBounds&&p.x>p.homeBounds.x0&&p.x<p.homeBounds.x1&&p.z>p.homeBounds.y0&&p.z<p.homeBounds.y1).length;el('hopeEvacMovement').textContent=inside+' in classrooms · '+(a.length-done-inside)+' on campus · '+done+' assembled';for(const [room,node]of roomRows){const members=a.filter(p=>p.room===room);node.textContent=members.filter(p=>p.done).length+' / '+members.length;}el('hopeEvacDoorTotals').textContent='Assigned classroom exits: '+a.filter(p=>p.exit==='courtyard').length+' courtyard · '+a.filter(p=>p.exit==='rear').length+' rear. Coloured groups match the 3D figures.';
 const ctx=el('hopeEvacPlan').getContext('2d');if(ctx){
  const label=text=>root.hopeLanguage?.translate(text) ?? text;
  const W=640,H=480,x0=-15,z0=-4,x1=64,z1=78,s=5.05,ox=(W-(x1-x0)*s)/2,oz=30;
  const x=v=>ox+(v-x0)*s,z=v=>oz+(v-z0)*s;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#f6f8f2';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#e4eadf';ctx.lineWidth=1;ctx.setLineDash([2,5]);
  for(let n=-10;n<=60;n+=10){ctx.beginPath();ctx.moveTo(x(n),z(z0));ctx.lineTo(x(n),z(z1));ctx.stroke();}
  for(let n=0;n<=70;n+=10){ctx.beginPath();ctx.moveTo(x(x0),z(n));ctx.lineTo(x(x1),z(n));ctx.stroke();}ctx.setLineDash([]);
  ctx.fillStyle='#e1efdf';ctx.fillRect(x(27),z(14),20*s,21*s);ctx.strokeStyle='#8aae8c';ctx.setLineDash([5,4]);ctx.strokeRect(x(27),z(14),20*s,21*s);ctx.setLineDash([]);
  ctx.font='12px system-ui';ctx.fillStyle='#5d8360';ctx.textAlign='center';ctx.fillText(label('Assembly rows'),x(37),z(12),125);ctx.textAlign='left';
  for(const p of model.plans){
   ctx.fillStyle='#e9e2d5';ctx.fillRect(x(p.bounds.x0),z(p.bounds.y0),(p.bounds.x1-p.bounds.x0)*s,(p.bounds.y1-p.bounds.y0)*s);
   ctx.strokeStyle='#aa9f8d';ctx.lineWidth=1.3;ctx.strokeRect(x(p.bounds.x0),z(p.bounds.y0),(p.bounds.x1-p.bounds.x0)*s,(p.bounds.y1-p.bounds.y0)*s);
   ctx.font='11px system-ui';ctx.fillStyle='#746b59';ctx.fillText(label(p.label||('Room '+p.room)),x(p.bounds.x0)+3,z(p.bounds.y0)-5,Math.max(34,(p.bounds.x1-p.bounds.x0)*s-3));
   ctx.strokeStyle='#4b9b8a44';ctx.lineWidth=1.4;
   for(const person of model.agents.filter(a=>a.room===p.room&&!a.blocked).slice(0,3)){ctx.beginPath();person.path.forEach((g,i)=>{if(i)ctx.lineTo(x(g.x),z(g.z));else ctx.moveTo(x(g.x),z(g.z));});ctx.stroke();}
   ctx.fillStyle='#b5a48e';for(const [a,b,c,d]of p.obstacles)ctx.fillRect(x(a),z(b),(c-a)*s,(d-b)*s);
  }
  for(const person of model.agents){if(person.done&&!person.assembly)continue;ctx.fillStyle=person.blocked?'#ca583e':person.waiting?'#cb9638':person.teacher?'#8b6785':roomColors[(person.room-1)%roomColors.length];ctx.beginPath();ctx.arc(x(person.x),z(person.z),person.teacher?2.6:1.9,0,Math.PI*2);ctx.fill();if(person.teacher){ctx.strokeStyle='#fff';ctx.lineWidth=.8;ctx.stroke();}}
  ctx.font='11px system-ui';ctx.fillStyle='#83917e';ctx.fillText(label('Schematic routes · markers enlarged'),14,H-12,W-28);
 }

 scene.paint(a);
}
function getSettings(){return sanitizeSettings({scope:el('hopeEvacScope').value,count:Number(el('hopeEvacCount').value),exits:el('hopeEvacExits').value,extras:el('hopeEvacExtras').checked,speed:Number(el('hopeEvacSpeed').value),roomCounts});}
function renderRoomCounts(){const host=el('hopeEvacRoomCounts');host.replaceChildren();for(const p of model.plans){const row=doc.createElement('label');row.className='evacRow';const name=doc.createElement('span');name.textContent=p.label||('Room '+p.room);const input=doc.createElement('input');input.type='number';input.min='1';input.max='100';input.value=String(model.agents.filter(a=>a.room===p.room&&!a.teacher).length);input.setAttribute('aria-label',(p.label||('Room '+p.room))+' pupils');input.addEventListener('change',()=>{roomCounts[p.label]=Math.max(1,Math.min(100,Math.round(Number(input.value)||48)));el('hopeEvacPreset').value='custom';reset();});row.append(name,input);host.appendChild(row);}}
const doorLabels={both:'Both doors',courtyard:'Courtyard doors only',rear:'Rear doors only'};
function renderCompactResults(){
 const card=el('hopeEvacCompactResults'),rows=el('hopeEvacCompactRows'),summary=comparisonSummary(runs,model?.study?.matchKey);card.hidden=!runs.length;rows.replaceChildren();
 for(const item of summary.rows){const row=doc.createElement('tr');row.dataset.choice=item.choice;row.dataset.status=item.status;row.dataset.fastest=String(item.fastest);const label=doc.createElement('th'),value=doc.createElement('td');label.scope='row';label.textContent=item.label;value.textContent=item.text;row.append(label,value);rows.appendChild(row);}
 el('hopeEvacCompactNote').textContent=summary.matchingCount?'Same people and starts · illustrative model time.':summary.hasPrevious?'No result for these starts. Previous results are in details.':'Run the comparison to see all three door choices.';return summary;
}
function viewResults(){
 // Use the existing sheet toggle so its label and accessibility state stay synchronized.
 if(panel.classList.contains('simMobileCollapsed')){const toggle=panel.querySelector('.simMobileToggle');if(toggle?.click)toggle.click();else panel.classList.remove('simMobileCollapsed');}
 panel.querySelector('.evacCompare')?.scrollIntoView?.({block:'nearest'});
}
function renderRuns(){
 const summary=renderCompactResults(),host=el('hopeEvacRuns');host.replaceChildren();el('hopeEvacClearRuns').disabled=!runs.length;
 const currentKey=model?.study?.matchKey,matching=runs.filter(r=>r.matchKey===currentKey&&r.complete!==false),choices=new Set(matching.map(r=>r.settings.exits));
 const note=el('hopeEvacCompareNote');note.textContent=!runs.length?'Completed runs are saved here for this session. Run the same population with another door choice to compare.':choices.size<2?'Choose another door option and press Play. Only runs with matching occupants and starts are directly comparable.':'Matching runs use the same occupants and starting positions. Times are illustrative; a lower time is not a safety recommendation.';
 const best=summary.bestTime;
 for(const r of runs.slice().reverse()){
  const match=r.matchKey===currentKey,card=doc.createElement('article');card.className='evacRun'+(match?'':' unmatched');
  const top=doc.createElement('div');top.className='evacRow';const title=doc.createElement('strong');title.textContent=doorLabels[r.settings.exits];const remove=doc.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+doorLabels[r.settings.exits]+' result');remove.addEventListener('click',()=>{runs=runs.filter(x=>x.id!==r.id);renderRuns();});top.append(title,remove);card.appendChild(top);
  const info=doc.createElement('small');info.textContent=r.children+' children · '+r.teachers+' teachers · '+(match?'Matching occupants and starts':'Different occupants, starts or layout')+(r.complete===false?' · incomplete: '+r.remaining+' remaining, '+r.blocked+' blocked, '+r.unplaced+' unplaced':'');card.appendChild(info);
  const list=doc.createElement('dl');for(const [name,value] of [['Classrooms cleared',Number.isFinite(r.classroomsCleared)?r.classroomsCleared.toFixed(1)+' s':'Not cleared'],['95% at assembly',r.time95===null?'—':r.time95.toFixed(1)+' s'],['Last at assembly',r.complete===false?'Incomplete':r.lastArrival.toFixed(1)+' s'],['Peak indoor waiting',String(r.peakIndoorWaiting)],['Peak waiting near doors',String(r.peakDoorWaiting||0)],['Exited to courtyard / rear',r.doorUse.courtyard+' / '+r.doorUse.rear]]){const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent=name;dd.textContent=value;list.append(dt,dd);}card.appendChild(list);
  if(r.rooms?.length){const details=doc.createElement('details'),summary=doc.createElement('summary');summary.textContent='Room clearance & queues';details.appendChild(summary);const table=doc.createElement('table'),head=doc.createElement('tr');for(const text of ['Room','Clear of class','Peak door queue','Courtyard / rear']){const cell=doc.createElement('th');cell.textContent=text;head.appendChild(cell);}table.appendChild(head);for(const room of r.rooms){const row=doc.createElement('tr');for(const text of [room.label,room.clearedAt===null?'Not cleared':room.clearedAt.toFixed(1)+' s',String(room.peakDoorWaiting),room.doorUse.courtyard+' / '+room.doorUse.rear]){const cell=doc.createElement('td');cell.textContent=text;row.appendChild(cell);}table.appendChild(row);}details.appendChild(table);const explanation=doc.createElement('small');explanation.textContent='Door queue: waiting within 1.5 m of an assigned exit. Clear of class: everyone crossed its threshold; assembly follows separately.';details.appendChild(explanation);card.appendChild(details);}
  if(match&&r.complete!==false&&best!==null){const delta=doc.createElement('small');delta.textContent=Math.abs(r.lastArrival-best)<.025?'Lowest last-arrival time in matching runs':(r.lastArrival-best).toFixed(1)+' s longer than the quickest matching run';card.appendChild(delta);}host.appendChild(card);
 }
}
function storeRun(result){runs=runs.filter(r=>!(r.matchKey===result.matchKey&&r.settings.exits===result.settings.exits));runs.push({...result,id:++runId});if(runs.length>9)runs.shift();renderRuns();}
function cancelComparison(message='Comparison cancelled'){if(comparison?.get().active){comparison.cancel(message);comparison=null;}el('hopeEvacCompareAll').textContent='Compare all 3 door choices';syncPlayback();}
function startComparison(){
 if(comparison?.get().active){cancelComparison();return;}
 if(previewDoors.size||!model?.study||!scene.get().open)return;pause();
 const settings=getSettings(),starts=new Map(model.study.starts.map(p=>[p.id,{...p}])),data=scene.data(),existing=scene.existingData(),extras=settings.extras?scene.extraGroups():[];
 const initialDoors=JSON.stringify(root.hopeDoorControls?.getState?.()||{}),expectedKey=model.study.matchKey,button=el('hopeEvacCompareAll'),status=el('hopeEvacCompareProgress');button.textContent='Cancel comparison';el('hopeEvacPlay').disabled=true;
 function* prepare(exits){
  yield 'snapshot';const prior=root.hopeDoorControls?.getState?.();let barriers;
  try{scene.setExits(exits,settings.scope);barriers=scene.outdoorObstacles();}finally{if(prior)root.hopeDoorControls.setStates(prior);}
  const candidate=buildCampus(data,existing,{...settings,exits,radius:.155,illustrative:true});
  yield* assemblyRouteWork(candidate,data,existing,barriers,extras,starts);beginStudy(candidate,{...settings,exits});return candidate;
 }
 comparison=compareDoorChoices(prepare,{
  onProgress(state){if(JSON.stringify(root.hopeDoorControls?.getState?.()||{})!==initialDoors){comparison?.cancel('Door state changed · comparison cancelled');return;}status.textContent=(state.phase==='preparing'?'Preparing ':'Comparing ')+doorLabels[state.choice]+' · '+state.completed+' / 3 complete'+(state.phase==='running'?' · '+Math.floor(state.time)+' s model time':'');},
  onResult(result){storeRun(result);},
  onFinish(state){button.textContent='Compare all 3 door choices';el('hopeEvacPlay').disabled=false;if(state.phase==='complete'){const complete=state.results.filter(r=>r.complete),matching=state.results.every(r=>r.matchKey===expectedKey);status.textContent='Compared 3 choices · '+complete.length+' complete'+(matching?' · identical people and starts':' · a route was unavailable from an exact starting position')+'. Summary below; View details for room queues.';}else status.textContent=state.error||state.reason||'Comparison cancelled';}
 });
}
function saveCompletedRun(){const result=studyResult(model);if(!result||model.study.saved)return;model.study.saved=true;storeRun(result);}
function cancelSetup(message){
 setup?.cancel();setup=null;
 if(setupPhase==='preparing'){setupPhase='cancelled';panel.setAttribute('aria-busy','false');syncPlayback();if(message)el('hopeEvacStatus').textContent=message;}
}
function showDoorPreview(message){
 el('hopeEvacDoorPreviewStatus').textContent=message;
}
function clearDoorPreview(restore){
 if(restore&&previewDoors.size)root.hopeDoorControls.setStates(Object.fromEntries(previewDoors));
 previewDoors.clear();
 previewInterruptedSetup=false;
 showDoorPreview('');
}
function toggleDoor(key){
 const doors=root.hopeDoorControls;
 if(!scene.get().open||!doors||typeof key!=='string'||!Object.hasOwn(doors.getState(),key))return {handled:false};
 if(setupPhase==='preparing'){previewInterruptedSetup=true;cancelSetup();}
 cancelComparison('Door changed · comparison cancelled');
 pause();
 const old=doors.isOpen(key),open=!old;
 if(!previewDoors.has(key))previewDoors.set(key,old);
 doors.setStates({[key]:open});
 if(previewDoors.get(key)===open)previewDoors.delete(key);
 let message='Door '+(open?'opened.':'closed.');
 if(previewDoors.size){
  message+=' Manual preview pauses playback. Tap the edited doors again or use Reset to restore the exit preset.';
 }else if(previewInterruptedSetup){
  reset();message+=' Preparing the selected exits.';
 }else{
  message+=model?.study?' Exit preset restored. Press '+(runFinished()?'Replay':model.time>0?'Resume':'Play')+' to continue.':' Press Reset to prepare the run.';
 }
 showDoorPreview(message);syncPlayback();
 return {handled:true,open,message};
}
function reset({focus=false,autoplay=false}={}){
 clearDoorPreview(true);
 cancelSetup();cancelComparison('Settings changed · comparison cancelled');pause();
 const previousScope=setupScope,settings=getSettings();el('hopeEvacCount').value=String(settings.count);const {scope,exits}=settings;setupScope=scope;
 scene.setExits(exits,scope);if(focus||previousScope!==scope)scene.focusScope(scope);
 expectedDoors=[];model=null;setupPhase='preparing';panel.setAttribute('aria-busy','true');syncPlayback();scenarioNote();scene.paint([]);
 el('hopeEvacStatus').textContent='Preparing routes · you can move the camera or change settings';
 for(const id of ['hopeEvacArrived','hopeEvacWaiting','hopeEvacElapsed','hopeEvacClassroomsCleared','hopeEvacAllAssembled'])if(el(id))el(id).textContent='—';
 el('hopeEvacMovement').textContent='Preparing the selected population';el('hopeEvacDoorTotals').textContent='';el('hopeEvacRooms').replaceChildren();el('hopeEvacRoomCounts').replaceChildren();renderRuns();
 function* prepare(){
  yield 'starting positions';const data=scene.data(),existing=scene.existingData();
  if(scope==='all'||scope==='proposal')data.doors.forEach((d,i)=>expectedDoors.push(['proposal-'+i,exits==='both'||exits===d.face]));
  for(const room of existing.filter(r=>scope==='all'||scope==='existing'||scope===r.block))for(const d of room.doors)expectedDoors.push([d.key,exits==='both'||exits===d.face]);
  const candidate=buildCampus(data,existing,{...settings,radius:.155,illustrative:true});
  yield* assemblyRouteWork(candidate,data,existing,scene.outdoorObstacles(),settings.extras?scene.extraGroups():[]);
  beginStudy(candidate,settings);return candidate;
 }
 setup=prepareRoutes(prepare(),{
  onProgress(state){el('hopeEvacStatus').textContent='Preparing '+state.phase+' · camera controls remain available';},
  onReady(candidate){setup=null;setupPhase='ready';panel.setAttribute('aria-busy','false');if(!scene.get().open)return;model=candidate;roomSummary();renderRoomCounts();renderRuns();render();
   if(!doorsMatch()){el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(autoplay)play();},
  onError(){setup=null;setupPhase='failed';panel.setAttribute('aria-busy','false');syncPlayback();el('hopeEvacStatus').textContent='Routes could not be prepared. Press Reset to try again.';}
 });
}

function applySettings(value){const s=sanitizeSettings(value,getSettings());el('hopeEvacScope').value=s.scope;el('hopeEvacCount').value=String(s.count);el('hopeEvacExits').value=s.exits;el('hopeEvacExtras').checked=s.extras;el('hopeEvacSpeed').value=String(s.speed);el('hopeEvacPreset').value='custom';roomCounts=s.roomCounts;if(scene.get().open)reset();return getSettings();}
function applyPreset(name){if(!['current','school','event'].includes(name))return;const data=scene.data(),existing=scene.existingData(),labels=[...data.rooms.map(r=>r.id),...existing.map(r=>r.id)];const settings={scope:name==='current'?'existing':'all',count:name==='current'?18:name==='school'?29:45,extras:true,roomCounts:{}};if(name==='current')existing.slice(0,3).forEach(r=>settings.roomCounts[r.id]=19);if(name==='event')labels.slice(0,6).forEach(label=>settings.roomCounts[label]=46);applySettings(settings);el('hopeEvacPreset').value=name;scenarioNote();}

function close(focus=false){clearDoorPreview(false);cancelSetup();cancelComparison('Comparison cancelled');pause();if(scene.get().open)scene.close();panel.hidden=true;el('hopeEvacStart').setAttribute('aria-expanded','false');if(focus)el('hopeSimulationsButton')?.focus?.();}
function open(){root.hopeSimulationSessions?.activate('evacuation');root.hopeConstructionControls?.close();root.hopeSunSimulation?.close();root.hopeSimulationToolbar?.close();scene.open(getSettings().scope);panel.hidden=false;el('hopeEvacStart').setAttribute('aria-expanded','true');reset({focus:true});el('hopeEvacClose')?.focus?.();}
function frame(t){
 if(!playing)return;
 if(!doorsMatch()){pause();el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}
 if(last!==null)carry=Math.min(8,carry+Math.min(.5,(t-last)/1000)*(Number(el('hopeEvacSpeed').value)||1));
 last=t;
 // Keep the screen and Pause button responsive even at 16× on a slower device.
 const deadline=root.performance.now()+10;let advanced=0;
 while(carry>=.05&&advanced<12){
  step(model,.05);carry-=.05;advanced++;
  if(model.agents.every(a=>a.done||a.blocked)||root.performance.now()>=deadline)break;
 }
 const finished=model.agents.every(a=>a.done||a.blocked)||model.time>=900;
 // Preserve the CPU renderer's coarser display cadence. Rebuilding the entire
 // campus after every 50 ms physics tick would starve the next movement tick.
 if(advanced&&(finished||model.time-lastPaintTime>=(scene.get().gpu?.1:.4)))render();
 if(finished){pause();saveCompletedRun();if(model.time>=900)el('hopeEvacStatus').textContent+=' · unresolved queue';return;}
 raf=root.requestAnimationFrame(frame);
}
el('hopeEvacCompareAll').addEventListener('click',startComparison);
el('hopeEvacSpeed').addEventListener('change',()=>{carry=0;last=null;});
panel.addEventListener('click',e=>{const button=e.target.closest?.('[data-evac-view]');if(button)scene.focusView?.(button.dataset.evacView,el('hopeEvacScope').value);});
el('hopeEvacViewResults').addEventListener('click',viewResults);el('hopeEvacStart').addEventListener('click',open);el('hopeEvacClose').addEventListener('click',()=>close(true));el('hopeEvacReset').addEventListener('click',reset);el('hopeEvacCount').addEventListener('change',()=>{roomCounts={};el('hopeEvacPreset').value='custom';reset();});for(const id of ['hopeEvacExits','hopeEvacScope','hopeEvacExtras'])el(id).addEventListener('change',()=>{if(id!=='hopeEvacExits')el('hopeEvacPreset').value='custom';reset();});el('hopeEvacPreset').addEventListener('change',()=>applyPreset(el('hopeEvacPreset').value));el('hopeEvacClearRuns').addEventListener('click',()=>{cancelComparison();runs=[];renderRuns();});
// Check only the door switches during playback, not rebuilt furniture inventories.
function doorsMatch(){return expectedDoors.every(([key,open])=>root.hopeDoorControls.isOpen(key)===open);}
function play(){if(previewDoors.size||setupPhase==='preparing'||!model?.study||comparison?.get().active)return;if(runFinished()){reset({autoplay:true});return;}if(!doorsMatch()){pause();el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(playing){pause();return;}playing=true;syncPlayback();raf=root.requestAnimationFrame(frame);}
el('hopeEvacPlay').addEventListener('click',()=>{if(!previewDoors.size)showDoorPreview('');play();});
for(const type of ['keydown','keyup'])panel.addEventListener(type,e=>e.stopPropagation());root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close(true);}},true);
function leave(event,photo){if(panel.hidden)return;const priorPhoto=scene.get().priorPhotoOpen;close();if(priorPhoto){if(photo){event.preventDefault();event.stopImmediatePropagation();}else el('closeCompare')?.click();}}
for(const id of ['hopeSimulationsButton','hopeRainButton','hopeLightButton','learnPhotos','hopeConstructionStart'])el(id)?.addEventListener('click',e=>leave(e,false),true);
for(const id of ['compareTool','v8Photos'])el(id)?.addEventListener('click',e=>leave(e,true),true);
for(const b of doc.querySelectorAll('[data-workspace]'))b.addEventListener('click',e=>leave(e,b.dataset.workspace==='compare'),true);
doc.addEventListener('visibilitychange',()=>{if(doc.hidden){cancelSetup('Setup paused while tab was hidden · press Reset to prepare routes');cancelComparison('Tab hidden · comparison cancelled');pause();}});root.addEventListener('pagehide',()=>{cancelSetup();cancelComparison();pause();});
root.hopeEvacuation={open,close,pause,reset,toggleDoor,getSettings,applySettings,compare:startComparison,cancelComparison,getComparison:()=>comparison?.get()||{active:false,phase:'idle',completed:0,total:3},getRuns:()=>runs.map(({matchKey,...r})=>({...r,settings:sanitizeSettings(r.settings),doorUse:{...r.doorUse},rooms:r.rooms?.map(room=>({...room,doorUse:{...room.doorUse},doorQueuePeaks:{...room.doorQueuePeaks}})),matchesCurrent:matchKey===model?.study?.matchKey})),get:()=>({open:scene.get().open,playing,preparing:setupPhase==='preparing',setupPhase,time:model?.time||0,agents:model?.agents.map(({classPupils,assemblyGroup,...a})=>({...a,assemblyGroup:assemblyGroup?{room:assemblyGroup.room,center:{...assemblyGroup.center},teacherTarget:{...assemblyGroup.teacherTarget},entrySide:assemblyGroup.entrySide}:undefined})),plans:model?.plans})};
root.hopeLanguage?.subscribe(()=>{if(!panel.hidden)render();});
root.hopeSimulationSessions?.register('evacuation',{isOpen:()=>scene.get().open,close:()=>close(false)});
})(typeof window!=='undefined'?window:globalThis);
