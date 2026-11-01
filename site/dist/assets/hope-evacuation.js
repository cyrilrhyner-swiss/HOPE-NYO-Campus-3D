/* Deterministic room-to-threshold study, not an egress or crowd model. */
(function(root){
'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function build(data,options={}){
 const radius=Number(options.radius)||.18,count=Math.max(1,Math.min(options.illustrative?100:46,Math.round(Number(options.count)||46))),h=.08,agents=[],plans=[];
 for(let ri=0;ri<data.rooms.length;ri++){
  const r=data.rooms[ri],obstacles=[],seats=[];
  if(r.obstacles){obstacles.push(...r.obstacles);seats.push(...r.seats);}else {for(let row=0;row<data.rows.length;row++)for(let col=0;col<data.columns.length;col++){
   const x=r.x0+data.rows[row],z=r.y0+data.columns[col];obstacles.push([x,z,x+.25,z+1.10],[x+.30,z,x+.75,z+1.10]);
   if(!(row===0&&col===2))for(const dz of [.275,.825])seats.push({x:x-.19,z:z+dz});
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
function step(model,seconds){const dt=.05,steps=Math.floor(Math.max(0,Math.min(seconds,10))/dt+1e-6);for(let k=0;k<steps;k++){
 model.time+=dt;const cell=.4,bins=new Map(),key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
 for(const a of model.agents){const q=key(a.x,a.z);if(!bins.has(q))bins.set(q,new Set());bins.get(q).add(a);}
 const near=p=>{const out=[];for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const q=(Math.floor(p.x/cell)+dx)+','+(Math.floor(p.z/cell)+dz);for(const a of bins.get(q)||[])out.push(a);}return out;};
 const order=model.agents.slice().sort((a,b)=>(a.remaining||0)-(b.remaining||0)||a.id-b.id);
 for(const a of order){a.waiting=false;if(a.blocked||a.done||model.time<(a.delay||0))continue;let goal=a.path[a.index];if(!goal){if(a.slotPool){const target=a.slotPool.shift();a.slotPool=null;if(target){const prev=a.path.at(-1),n=Math.ceil(distance(prev,target)/.2);for(let j=1;j<=n;j++)a.path.push({x:prev.x+(target.x-prev.x)*j/n,z:prev.z+(target.z-prev.z)*j/n});goal=a.path[a.index];}else {a.blocked=true;continue;}}else {a.done=true;continue;}}const d=distance(a,goal),travel=Math.min(.8*dt,d),p={x:a.x+(goal.x-a.x)*(d?travel/d:0),z:a.z+(goal.z-a.z)*(d?travel/d:0)};
 const gap=(a,b)=>.215;
 const occupied=p=>near(p).some(b=>b!==a&&distance(p,b)<gap(a,b)-.0001);
 if(!a.edgeActive){const segmentDistance=(p,u,v)=>{const dx=v.x-u.x,dz=v.z-u.z,t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.z-u.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-u.x-t*dx,p.z-u.z-t*dz);};const end=goal;if(near(end).some(b=>b!==a&&(segmentDistance(b,a,end)<gap(a,b)-.0001||(b.edgeActive&&distance(end,b.path[b.index])<gap(a,b)-.0001)))){a.waiting=true;a.waitSeconds+=dt;continue;}a.edgeActive=true;}
 if(occupied(p)){a.waiting=true;a.waitSeconds+=dt;continue;}
 bins.get(key(a.x,a.z))?.delete(a);a.x=p.x;a.z=p.z;const q=key(a.x,a.z);if(!bins.has(q))bins.set(q,new Set());bins.get(q).add(a);a.waitSeconds=0;a.remaining=Math.max(0,(a.remaining||0)-travel);if(d<=travel+.00001){a.index++;a.edgeActive=false;if(a.index>=a.path.length&&!a.slotPool)a.done=true;}
 }
 }return model;
}
function buildCampus(data,existing,options={}){
 if(options.illustrative){const scope=options.scope||'all',count=Math.max(1,Math.min(100,Math.round(+options.count||48))),agents=[],plans=[];const rooms=[];if(scope==='proposal'||scope==='all')rooms.push(...data.rooms.map(r=>({bounds:r,label:r.id})));for(const r of existing.filter(r=>scope==='all'||scope===r.block))rooms.push({bounds:{x0:r.bounds[0],y0:r.bounds[1],x1:r.bounds[2],y1:r.bounds[3]},label:r.id});for(let i=0;i<rooms.length;i++){const b=rooms[i].bounds;plans.push({room:i+1,bounds:b,label:rooms[i].label,obstacles:[],goals:[]});for(let j=0;j<=count;j++)agents.push({id:i*101+j,room:i+1,x:(b.x0+b.x1)/2,z:(b.y0+b.y1)/2,teacher:j===count,path:[],index:1,blocked:false,done:false,waiting:false,waitSeconds:0});}return {agents,plans,radius:.155,time:0,illustrative:true};}
 const scope=options.scope||'all',models=[];if(scope==='proposal'||scope==='all')models.push(build(data,options));
 for(const r of existing.filter(r=>scope==='all'||scope===r.block)){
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
// Whole-campus walk grid: all visible walls, door leaves, trees and furniture
// participate. Every edge is sampled, including the join across a threshold.
function routeToAssembly(model,allData,existing,barriers=[],extras=[]){
 const h=.24,x0=-18,z0=-7,nx=365,nz=365,N=nx*nz,pad=.155;
 const points=i=>({x:x0+(i%nx)*h,z:z0+Math.floor(i/nx)*h});
 const solid=barriers.filter(b=>Number.isFinite(b.x0));const bin=new Map(),tile=2;
 for(const b of solid)for(let z=Math.floor((b.z0-pad)/tile);z<=Math.floor((b.z1+pad)/tile);z++)for(let x=Math.floor((b.x0-pad)/tile);x<=Math.floor((b.x1+pad)/tile);x++){const k=x+','+z;if(!bin.has(k))bin.set(k,[]);bin.get(k).push(b);}
 const free=p=>!(bin.get(Math.floor(p.x/tile)+','+Math.floor(p.z/tile))||[]).some(b=>p.x>b.x0-pad&&p.x<b.x1+pad&&p.z>b.z0-pad&&p.z<b.z1+pad);
 const clear=(a,b)=>{const n=Math.max(1,Math.ceil(distance(a,b)/.05));for(let i=0;i<=n;i++)if(!free({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}))return false;return true;};
 const valid=new Uint8Array(N);for(let i=0;i<N;i++)valid[i]=free(points(i))?1:0;
 const nearest=(p,max=1)=>{let best=-1,bd=max;const cx=Math.round((p.x-x0)/h),cz=Math.round((p.z-z0)/h),r=Math.ceil(max/h);for(let z=Math.max(0,cz-r);z<=Math.min(nz-1,cz+r);z++)for(let x=Math.max(0,cx-r);x<=Math.min(nx-1,cx+r);x++){const i=z*nx+x,d=distance(p,points(i));if(valid[i]&&d<bd&&clear(p,points(i))){best=i;bd=d;}}return best;};
 // Find clear ordered assembly columns; terminal positions are at least .65 m apart.
 const columns=[];for(let x=27;x<=47;x+=.4){const slots=[];for(let z=35;z>=14;z-=.4){const p={x,z};if(free(p)&&clear(p,{x,z:12.4}))slots.push(p);}if(slots.length&&clear({x:24.5,z:12.4},{x,z:12.4})&&clear({x:24.5,z:11},{x:24.5,z:12.4}))columns.push({x,slots,entry:{x,z:12.4}});}
 const field=(()=>{const next=new Int32Array(N).fill(-1),depth=new Int32Array(N),q=[],start=nearest({x:24.5,z:11},.6);if(start<0)return {next,depth};next[start]=start;q.push(start);for(let k=0;k<q.length;k++){const i=q[k],x=i%nx,z=Math.floor(i/nx);for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,j=zz*nx+xx;if(xx<0||xx>=nx||zz<0||zz>=nz||!valid[j]||next[j]>=0)continue;const p=points(j);if(p.x>24.2&&p.x<48&&p.z>11.1&&p.z<36)continue;if(!clear(points(i),p))continue;next[j]=i;depth[j]=depth[i]+1;q.push(j);}}return {next,depth};})();const fields=columns.map(()=>field);
 model.outdoorFree=free;model.outdoorClear=clear;
 // Add ancillary groups from registered room centres; choose only reachable cells
 // within the supplied room bounds, avoiding walls and furniture.
 for(const g of extras){const candidates=[];for(let z=g.z0;z<=g.z1;z+=.4)for(let x=g.x0;x<=g.x1;x+=.4){const p={x,z},i=nearest(p,.12);if(i>=0&&fields.some(f=>f.next[i]>=0)&&!model.agents.some(a=>distance(a,p)<.34))candidates.push(p);}
 for(let n=0;n<g.count;n++){const p=candidates.shift();if(!p){model.unplaced=(model.unplaced||0)+1;continue;}model.agents.push({id:10000+model.agents.length,room:100+g.group,x:p.x,z:p.z,source:g.label,path:[p],index:1,done:false,blocked:false,waitSeconds:0});}}
 const used=[],spawned=[];const groups=new Map();for(const a of model.agents){if(!groups.has(a.room))groups.set(a.room,[]);groups.get(a.room).push(a);}
 for(const [room,people]of groups){const plan=model.plans.find(p=>p.room===room),g=extras.find(g=>100+g.group===room),bounds=plan?.bounds||{x0:g?.x0,x1:g?.x1,y0:g?.z0,y1:g?.z1};const candidates=[];for(let i=0;i<N;i++)if(valid[i]&&fields[0]?.next[i]>=0){const p=points(i);if(p.x>bounds.x0+.17&&p.x<bounds.x1-.17&&p.z>bounds.y0+.17&&p.z<bounds.y1-.17)candidates.push(i);}candidates.sort((a,b)=>fields[0].depth[a]-fields[0].depth[b]);
 for(const a of people){const start=candidates.find(i=>!spawned.some(p=>distance(p,points(i))<.31));if(start===undefined){a.blocked=true;a.reason='No reachable starting space';continue;}const p=points(start);a.x=p.x;a.z=p.z;spawned.push(p);a.blocked=false;const pick=fields.map((f,c)=>({c,d:(used[c]||0)})).filter(q=>(used[q.c]||0)<columns[q.c].slots.length).sort((a,b)=>a.d-b.d)[0];if(!pick){a.blocked=true;continue;}const f=fields[0],c=columns[pick.c];used[pick.c]=(used[pick.c]||0)+1;a.path=[p];a.index=1;for(let j=start,guard=0;guard<N;guard++){a.path.push(points(j));if(f.next[j]===j)break;j=f.next[j];}for(const target of [{x:24.5,z:11},{x:24.5,z:12.4},c.entry]){const prev=a.path.at(-1),n=Math.max(1,Math.ceil(distance(prev,target)/.2));for(let j=1;j<=n;j++)a.path.push({x:prev.x+(target.x-prev.x)*j/n,z:prev.z+(target.z-prev.z)*j/n});}a.slotPool=c.slots;a.assembly=true;a.delay=0;a.remaining=a.path.reduce((sum,p,i)=>sum+(i?distance(p,a.path[i-1]):0),0);}
 }
 // Rearmost positions are filled first in each column.
 model.capacity=columns.reduce((n,c)=>n+c.slots.length,0);
}
root.HopeEvacuationMath={build,buildCampus,step,routeToAssembly};
if(!root.document||!root.hopeEvacuationScene)return;
const doc=root.document,scene=root.hopeEvacuationScene,el=id=>doc.getElementById(id);let model=null,playing=false,raf=0,last=null,carry=0;
const style=doc.createElement('style');style.textContent=`#hopeEvacPanel header::before{content:"";position:absolute;left:-14px;right:-14px;top:-16px;bottom:0;background:#f9fcf8;z-index:-1}#hopeEvacPanel header{position:sticky;top:0;z-index:2;background:#f9fcf8;padding:5px 0}#hopeEvacPanel{position:fixed;z-index:125;right:14px;top:70px;width:min(350px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:70px;background:#f9fcf8;border:1px solid #acc8bc;border-radius:14px;padding:14px;box-sizing:border-box;color:#173a32;font:12px/1.4 system-ui}#hopeEvacPanel[hidden]{display:none!important}#hopeEvacPanel h2{font-size:15px;margin:0}#hopeEvacPanel header,#hopeEvacPanel .evacRow{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px}#hopeEvacPanel button,#hopeEvacPanel select,#hopeEvacPanel input{font:12px system-ui;min-height:38px;border:1px solid #aac0b3;border-radius:7px;background:white;color:#174c3d;padding:6px;max-width:150px}#hopeEvacPanel p{font-size:11px;margin:8px 0}#hopeEvacPanel canvas{width:100%;height:auto;background:#fff}#hopeEvacPanel summary{cursor:pointer}#hopeEvacStart{width:100%;font-size:12px;text-align:left;min-height:40px} #hopeEvacPanel #hopeEvacClose{min-width:40px;flex-shrink:0;font-size:18px}@media(max-width:700px){#hopeEvacPanel button,#hopeEvacPanel select,#hopeEvacPanel input[type=number]{min-height:44px}#hopeEvacPanel #hopeEvacClose{min-width:44px}#hopeEvacPanel{top:auto;bottom:8px;max-height:65dvh}}`;doc.head.appendChild(style);
const entry=doc.createElement('div');entry.className='constructionEntry';entry.innerHTML='<button id="hopeEvacStart" type="button" aria-expanded="false">Evacuation →</button>';el('hopeSunPanel').appendChild(entry);
const panel=doc.createElement('section');panel.id='hopeEvacPanel';panel.hidden=true;panel.setAttribute('aria-label','Evacuation');panel.innerHTML=`<header><h2>Evacuation</h2><button id="hopeEvacClose" aria-label="Close evacuation">×</button></header><p>Illustrative evacuation · spacing and wall checks · not a safety assessment</p><label class="evacRow">Buildings<select id="hopeEvacScope"><option value="proposal">2027 classrooms</option><option value="A">Block A</option><option value="B">Block B</option><option value="all" selected>Whole campus</option></select></label><label class="evacRow">Pupils / room<input id="hopeEvacCount" type="number" min="1" max="100" value="48"></label><label class="evacRow">Available doors<select id="hopeEvacExits"><option value="both">Both</option><option value="courtyard">Courtyard only</option><option value="rear">Rear only</option></select></label><div class="evacRow"><button id="hopeEvacPlay">Play</button><button id="hopeEvacReset">Reset</button><select id="hopeEvacSpeed" aria-label="Playback speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option></select></div><label><input type="checkbox" id="hopeEvacExtras" checked> Include toilets, kitchens, storage & forest (37)</label><p id="hopeEvacStatus" role="status"></p><div class="simEvacStats"><div><strong id="hopeEvacArrived">0</strong><span>At assembly</span></div><div><strong id="hopeEvacWaiting">0</strong><span>Waiting</span></div><div><strong id="hopeEvacElapsed">0 s</strong><span>Elapsed</span></div></div><canvas id="hopeEvacPlan" width="640" height="480" aria-label="Classroom route plan: red blocked, amber waiting, teal moving"></canvas><p>Red: blocked · amber: waiting · teal: moving<br>3D caps mark blocked pupils.</p><details><summary>Assumptions & routes</summary><p>Each classroom has the selected number of pupils and one teacher. Optional groups: T02 10; T01 5; former kitchen 5; storage 5; current kitchen 10; forest 2. Starting positions are schematic clear points within each modelled room. People keep separate positions; timing and behaviour remain illustrative. Doors are assumed open; outdoor routes and the assembly point are unverified.</p><p>Modelled obstacle clearance, 0.24 m routing grid, reserved movement steps and 0.8 m/s illustrative speed. Assembly rows fill from the far end. Support-building positions are approximate. Routes avoid modelled furniture and the major building footprints, but the position of furniture and doors is approximate. Starting positions and timing are illustrative; the real occupied layout, exits and assembly area require professional review. No smoke, reaction or accessibility model.</p></details>`;doc.body.appendChild(panel);
function pause(){playing=false;if(raf)root.cancelAnimationFrame(raf);raf=0;last=null;carry=0;el('hopeEvacPlay').textContent='Play';}
function render(){if(!model)return;const a=model.agents,done=a.filter(a=>a.done).length,blocked=a.filter(a=>a.blocked).length,waiting=a.filter(a=>a.waiting).length,stalled=a.filter(a=>!a.done&&!a.blocked&&a.waitSeconds>=5).length;el('hopeEvacStatus').textContent=`${model.time.toFixed(1)} s · ${done}/${a.length} at assembly point · ${blocked} blocked${model.unplaced?' · '+model.unplaced+' unplaced':''} · ${waiting} waiting${stalled?' · '+stalled+' waiting 5+ s':''}`;
 const stat=(id,value)=>{const node=el(id);if(node)node.textContent=value;};stat('hopeEvacArrived',done+' / '+a.length);stat('hopeEvacWaiting',String(waiting));stat('hopeEvacElapsed',Math.round(model.time)+' s');
 const ctx=el('hopeEvacPlan').getContext('2d');if(ctx){
  const W=640,H=480,x0=-15,z0=-4,x1=64,z1=78,s=5.05,ox=(W-(x1-x0)*s)/2,oz=30;
  const x=v=>ox+(v-x0)*s,z=v=>oz+(v-z0)*s;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#f6f8f2';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#e4eadf';ctx.lineWidth=1;ctx.setLineDash([2,5]);
  for(let n=-10;n<=60;n+=10){ctx.beginPath();ctx.moveTo(x(n),z(z0));ctx.lineTo(x(n),z(z1));ctx.stroke();}
  for(let n=0;n<=70;n+=10){ctx.beginPath();ctx.moveTo(x(x0),z(n));ctx.lineTo(x(x1),z(n));ctx.stroke();}ctx.setLineDash([]);
  ctx.fillStyle='#e1efdf';ctx.fillRect(x(27),z(14),20*s,21*s);ctx.strokeStyle='#8aae8c';ctx.setLineDash([5,4]);ctx.strokeRect(x(27),z(14),20*s,21*s);ctx.setLineDash([]);
  ctx.font='12px system-ui';ctx.fillStyle='#5d8360';ctx.textAlign='center';ctx.fillText('Assembly rows',x(37),z(12));ctx.textAlign='left';
  for(const p of model.plans){
   ctx.fillStyle='#e9e2d5';ctx.fillRect(x(p.bounds.x0),z(p.bounds.y0),(p.bounds.x1-p.bounds.x0)*s,(p.bounds.y1-p.bounds.y0)*s);
   ctx.strokeStyle='#aa9f8d';ctx.lineWidth=1.3;ctx.strokeRect(x(p.bounds.x0),z(p.bounds.y0),(p.bounds.x1-p.bounds.x0)*s,(p.bounds.y1-p.bounds.y0)*s);
   ctx.font='11px system-ui';ctx.fillStyle='#746b59';ctx.fillText(p.label||('Room '+p.room),x(p.bounds.x0)+3,z(p.bounds.y0)-5);
   ctx.strokeStyle='#4b9b8a44';ctx.lineWidth=1.4;
   for(const person of model.agents.filter(a=>a.room===p.room&&!a.blocked).slice(0,3)){ctx.beginPath();person.path.forEach((g,i)=>{if(i)ctx.lineTo(x(g.x),z(g.z));else ctx.moveTo(x(g.x),z(g.z));});ctx.stroke();}
   ctx.fillStyle='#b5a48e';for(const [a,b,c,d]of p.obstacles)ctx.fillRect(x(a),z(b),(c-a)*s,(d-b)*s);
  }
  for(const person of model.agents){if(person.done&&!person.assembly)continue;ctx.fillStyle=person.blocked?'#ca583e':person.waiting?'#cb9638':person.done?'#477f4e':'#278f8c';ctx.beginPath();ctx.arc(x(person.x),z(person.z),person.teacher?2.6:1.9,0,Math.PI*2);ctx.fill();if(person.teacher){ctx.strokeStyle='#fff';ctx.lineWidth=.8;ctx.stroke();}}
  ctx.font='11px system-ui';ctx.fillStyle='#83917e';ctx.fillText('Schematic routes · markers enlarged',14,H-12);
 }

 scene.paint(a);
}
function reset(){pause();const countInput=el('hopeEvacCount');countInput.value=String(Math.max(1,Math.min(100,Math.round(Number(countInput.value)||48))));const scope=el('hopeEvacScope').value||'proposal',exits=el('hopeEvacExits').value||'both';scene.setExits(exits,scope);scene.focusScope(scope);const data=scene.data(),existing=scene.existingData();model=buildCampus(data,existing,{scope,radius:.155,count:Number(el('hopeEvacCount').value),exits,illustrative:true});routeToAssembly(model,data,existing,scene.outdoorObstacles(),el('hopeEvacExtras').checked?scene.extraGroups():[]);render();}
function close(focus=false){pause();if(scene.get().open)scene.close();panel.hidden=true;el('hopeEvacStart').setAttribute('aria-expanded','false');if(focus)el('hopeSimulationsButton')?.focus?.();}
function open(){root.hopeSimulationSessions?.activate('evacuation');root.hopeConstructionControls?.close();root.hopeSunSimulation?.close();root.hopeSimulationToolbar?.close();scene.open();panel.hidden=false;el('hopeEvacStart').setAttribute('aria-expanded','true');reset();el('hopeEvacClose')?.focus?.();}
function frame(t){if(!playing)return;if(!doorsMatch()){pause();el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(last!==null)carry+=Math.min(.5,(t-last)/1000)*(Number(el('hopeEvacSpeed').value)||1);last=t;if(carry>=(scene.get().gpu?.1:.4)){const n=Math.floor(carry/.05);step(model,n*.05);carry-=n*.05;render();}if(model.agents.every(a=>a.done||a.blocked)||model.time>=900){pause();if(model.time>=900)el('hopeEvacStatus').textContent+=' · unresolved queue';return;}raf=root.requestAnimationFrame(frame);}
el('hopeEvacStart').addEventListener('click',open);el('hopeEvacClose').addEventListener('click',()=>close(true));el('hopeEvacReset').addEventListener('click',reset);for(const id of ['hopeEvacCount','hopeEvacExits','hopeEvacScope','hopeEvacExtras'])el(id).addEventListener('change',reset);
function doorsMatch(){const mode=el('hopeEvacExits').value,scope=el('hopeEvacScope').value||'proposal',proposal=(scope!=='all'&&scope!=='proposal')||scene.data().doors.every((d,i)=>root.hopeDoorControls.isOpen('proposal-'+i)===(mode==='both'||mode===d.face)),existing=scene.existingData().filter(r=>scope==='all'||scope===r.block).every(r=>r.doors.every(d=>root.hopeDoorControls.isOpen(d.key)===(mode==='both'||mode===d.face)));return proposal&&existing;}
el('hopeEvacPlay').addEventListener('click',()=>{if(!doorsMatch()){pause();el('hopeEvacStatus').textContent='Door state changed · Reset to rerun';return;}if(playing){pause();return;}playing=true;el('hopeEvacPlay').textContent='Pause';raf=root.requestAnimationFrame(frame);});
for(const type of ['keydown','keyup'])panel.addEventListener(type,e=>e.stopPropagation());root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close(true);}},true);
function leave(event,photo){if(panel.hidden)return;const priorPhoto=scene.get().priorPhotoOpen;close();if(priorPhoto){if(photo){event.preventDefault();event.stopImmediatePropagation();}else el('closeCompare')?.click();}}
for(const id of ['hopeSimulationsButton','hopeRainButton','hopeLightButton','learnPhotos','hopeConstructionStart'])el(id)?.addEventListener('click',e=>leave(e,false),true);
for(const id of ['compareTool','v8Photos'])el(id)?.addEventListener('click',e=>leave(e,true),true);
for(const b of doc.querySelectorAll('[data-workspace]'))b.addEventListener('click',e=>leave(e,b.dataset.workspace==='compare'),true);
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();});root.addEventListener('pagehide',pause);
root.hopeEvacuation={open,close,pause,reset,get:()=>({open:scene.get().open,playing,time:model?.time,agents:model?.agents.map(a=>({...a})),plans:model?.plans})};
root.hopeSimulationSessions?.register('evacuation',{isOpen:()=>scene.get().open,close:()=>close(false)});
})(typeof window!=='undefined'?window:globalThis);
