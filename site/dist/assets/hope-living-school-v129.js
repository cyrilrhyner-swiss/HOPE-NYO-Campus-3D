/* Fictional campus activities. Deterministic paths, shared-space avoidance and reversible scenes. */
(function(root){'use strict';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function segmentGap(a,b,c,d){
 const cross=(u,v,w)=>(v.x-u.x)*(w.z-u.z)-(v.z-u.z)*(w.x-u.x);
 const p=cross(a,b,c),q=cross(a,b,d),r=cross(c,d,a),t=cross(c,d,b);
 if(p*q<0&&r*t<0)return 0;
 return Math.min(pointGap(a,b,c),pointGap(a,b,d),pointGap(c,d,a),pointGap(c,d,b));
}
function inGarden(g,p){const boundary=g.garden?.boundary;if(!boundary)return false;let edge=boundary[0].z;
 if(p.x<boundary[0].x)return false;
 for(let i=1;i<boundary.length;i++){const a=boundary[i-1],b=boundary[i];if(p.x<=b.x){const t=Math.max(0,Math.min(1,(p.x-a.x)/(b.x-a.x||1)));edge=a.z+(b.z-a.z)*t;return p.z>edge+.3;}}
 return p.z>boundary.at(-1).z+.3;
}
const zones={campus:{label:'Whole campus',x0:-15,z0:-1,x1:63,z1:78},courtyard:{label:'Central courtyard',x0:25,z0:15,x1:45.8,z1:33},blockA:{label:'Block A courtyard',x0:44,z0:11,x1:52.2,z1:34},blockB:{label:'Block B courtyard',x0:21.8,z0:11,x1:30,z1:35}};
function indexedBlocked(data){
 const size=2,bins=new Map();function key(x,z){return x+','+z;}function put(item,x0,z0,x1,z1){for(let x=Math.floor(x0/size);x<=Math.floor(x1/size);x++)for(let z=Math.floor(z0/size);z<=Math.floor(z1/size);z++){const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(item);}}
 for(const f of data.segments||[])put({f},Math.min(f.a.x,f.b.x)-f.r,Math.min(f.a.z,f.b.z)-f.r,Math.max(f.a.x,f.b.x)+f.r,Math.max(f.a.z,f.b.z)+f.r);
 for(const b of data.barriers||[])put({b},b.x0,b.z0,b.x1,b.z1);for(const t of data.trunks||[])put({t},t.x-t.r,t.z-t.r,t.x+t.r,t.z+t.r);
 const blocked=function(x,z){if(x< -15||x>63||z< -1||z>78)return true;for(const item of bins.get(key(Math.floor(x/size),Math.floor(z/size)))||[]){const b=item.b,t=item.t;if(item.f){if(pointGap(item.f.a,item.f.b,{x,z})<item.f.r)return true;continue;}if(b?x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1:Math.hypot(x-t.x,z-t.z)<t.r)return true;}return false;};
 blocked.segmentClear=function(a,b){
  if(a.x< -15||a.x>63||a.z< -1||a.z>78||b.x< -15||b.x>63||b.z< -1||b.z>78)return false;
  const tested=new Set(),vx=b.x-a.x,vz=b.z-a.z;
  for(let x=Math.floor(Math.min(a.x,b.x)/size);x<=Math.floor(Math.max(a.x,b.x)/size);x++)for(let z=Math.floor(Math.min(a.z,b.z)/size);z<=Math.floor(Math.max(a.z,b.z)/size);z++)for(const item of bins.get(key(x,z))||[]){
   if(tested.has(item))continue;tested.add(item);if(item.f){if(segmentGap(a,b,item.f.a,item.f.b)<item.f.r)return false;continue;}if(item.t){if(pointGap(a,b,item.t)<item.t.r)return false;continue;}
   const r=item.b;let lo=0,hi=1,hit=true;for(const [p,v,min,max]of [[a.x,vx,r.x0,r.x1],[a.z,vz,r.z0,r.z1]]){if(Math.abs(v)<1e-12){if(p<=min||p>=max){hit=false;break;}}else{const t0=(min-p)/v,t1=(max-p)/v;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>=hi){hit=false;break;}}}if(hit&&hi>0&&lo<1)return false;
  }return true;
 };return blocked;
}
function graph(blocked,zone='courtyard',scenario='expanded'){
 // Select the actual scene before taking an immutable collision snapshot.
 // Unbuilt classrooms are open ground in the current-school reference.
 let snapshot=null;if(root.hopeLivingSchoolScene?.obstacles&&blocked===root.hopeLivingSchoolScene.blocked){root.hopeLivingSchoolScene.setScenario?.(scenario);snapshot=root.hopeLivingSchoolScene.obstacles();blocked=indexedBlocked(snapshot);}
 const bounds=zones[zone]||zones.courtyard,h=.4,nx=Math.floor((bounds.x1-bounds.x0)/h)+1,nz=Math.floor((bounds.z1-bounds.z0)/h)+1,points=Array.from({length:nx*nz},(_,i)=>({x:bounds.x0+(i%nx)*h,z:bounds.z0+Math.floor(i/nx)*h}));
 const clear=(a,b)=>{if(blocked.segmentClear)return blocked.segmentClear(a,b);const n=Math.ceil(dist(a,b)/.08);for(let k=0;k<=n;k++){const t=n?k/n:0;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;};
 const good=points.map(p=>!blocked(p.x,p.z)),edges=points.map(()=>[]);
 for(let i=0;i<points.length;i++){if(!good[i])continue;const x=i%nx,z=Math.floor(i/nx);for(const [dx,dz]of [[1,0],[0,1]]){const xx=x+dx,zz=z+dz,j=zz*nx+xx;if(xx>=0&&xx<nx&&zz>=0&&zz<nz&&good[j]&&clear(points[i],points[j])){edges[i].push(j);edges[j].push(i);}}}
 // Limit activities to the largest connected courtyard area; isolated pockets
 // remain excluded instead of teleporting between them.
 const seen=new Set();let component=[];for(let i=0;i<points.length;i++){if(!good[i]||seen.has(i))continue;const q=[i];seen.add(i);for(let k=0;k<q.length;k++)for(const j of edges[q[k]])if(!seen.has(j)){seen.add(j);q.push(j);}if(q.length>component.length)component=q;}
 const data=zone==='campus'&&root.hopeEvacuationScene?root.hopeEvacuationScene.data():null,existing=data?root.hopeEvacuationScene.existingData():[];
 const indoor=data?[...(scenario==='current'?[]:data.rooms.map(r=>[r.x0,r.y0,r.x1,r.y1])),...existing.map(r=>r.bounds)]:[],doorAprons=[];
 if(data){if(scenario!=='current')for(const door of data.doors){const r=data.rooms[door.room-1],z=door.face==='rear'?r.y0:r.y1;doorAprons.push({x0:door.opening[0]-.35,x1:door.opening[1]+.35,z0:z-1.3,z1:z+1.3});}for(const r of existing)for(const door of r.doors){const x=door.side==='min'?r.bounds[0]:r.bounds[2];doorAprons.push({x0:x-1.3,x1:x+1.3,z0:door.opening[0]-.35,z1:door.opening[1]+.35});}}
 return {points,edges,component,clear,blocked,bounds,indoor,doorAprons,garden:snapshot?.garden||null,gardenNodes:new Set(component.filter(j=>inGarden({garden:snapshot?.garden},points[j]))),h,nx,nz,scenario,connected:new Set(component)};
}
function create(g,reduced=false){const n=reduced?6:18,teachers=reduced?1:2,agents=[],used=[];
 for(let i=0;i<n+teachers;i++){const b=g.bounds||zones.courtyard,desired={x:b.x0+1+(i%6)*Math.min(1.3,(b.x1-b.x0-2)/6),z:b.z0+2+Math.floor(i/6)*1.4};const node=g.component.filter(j=>used.every(k=>dist(g.points[j],g.points[k])>.8)).sort((a,b)=>dist(g.points[a],desired)-dist(g.points[b],desired))[0];if(node===undefined)break;used.push(node);agents.push({id:i,teacher:i>=n,...g.points[node],path:[],index:0,waiting:false,unreachable:false,arrived:true});}
 return {g,agents,time:0,activity:'gathering',cycle:0,reduced};}
// A separate, bounded crowd mode keeps hundreds of illustrative figures responsive.
// All starts are in the connected walkable component. Routes use the same wall and furniture clearance.
function createCampus(g,pupils=300,visitorCount=0){
 const teacherCount=g.scenario==='current'?6:9;
 pupils=Math.max(0,Math.min(300,Math.floor(Number(pupils)||0)));visitorCount=Math.max(0,Math.min(30,Math.floor(Number(visitorCount)||0)));
 const total=pupils+teacherCount+visitorCount,agents=[],buckets=new Map(),size=.8,key=(x,z)=>`${x},${z}`;
 function spare(p){const x=Math.floor(p.x/size),z=Math.floor(p.z/size);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const q of buckets.get(key(x+dx,z+dz))||[])if(dist(p,q)<.82)return false;return true;}
 // One candidate per coarse lattice position. Sorting by grid-mixing distributes
 // a partially filled campus over all three outdoor zones rather than one corner.
 const b=g.bounds, nx=Math.floor((b.x1-b.x0)/.4)+1, candidates=g.component.filter(j=>j%nx%2===1&&Math.floor(j/nx)%2===1).map(j=>g.points[j]);
 candidates.sort((a,b)=>{const mix=p=>((Math.round(p.x*10)*73856093 ^ Math.round(p.z*10)*19349663)>>>0);return mix(a)-mix(b)});
 const inside=p=>(g.indoor||[]).some(b=>p.x>b[0]&&p.x<b[2]&&p.z>b[1]&&p.z<b[3]);const ordered=[];for(const b of g.indoor||[])ordered.push(...candidates.filter(p=>p.x>b[0]+.3&&p.x<b[2]-.3&&p.z>b[1]+.3&&p.z<b[3]-.3).slice(0,Math.max(2,Math.floor(total/25))));ordered.push(...candidates.filter(p=>!inside(p)&&!inGarden(g,p)));for(const p of ordered){if(agents.length>=total)break;if(!spare(p))continue;const x=Math.floor(p.x/size),z=Math.floor(p.z/size);(buckets.get(key(x,z))||buckets.set(key(x,z),[]).get(key(x,z))).push(p);const i=agents.length;agents.push({id:i,teacher:i>=pupils&&i<pupils+teacherCount,visitor:i>=pupils+teacherCount,x:p.x,z:p.z,anchor:p,home:{x:p.x,z:p.z},group:i<pupils?i%9:i<pupils+teacherCount?i-pupils:9,path:[],index:0,waiting:false,unreachable:false,arrived:true,travelled:0,trail:[{x:p.x,z:p.z}]});}
 return {g,agents,time:0,activity:'gathering',cycle:0,campus:true,requested:total,pupils,teacherCount,visitorCount,routeQueue:[],targetNodes:[],nextTrip:0};
}
function route(g,start,target,people=[]){
 const safe=(a,b)=>people.every(p=>{const vx=b.x-a.x,vz=b.z-a.z,l=vx*vx+vz*vz,t=l?Math.max(0,Math.min(1,((p.x-a.x)*vx+(p.z-a.z)*vz)/l)):0;return Math.hypot(a.x+t*vx-p.x,a.z+t*vz-p.z)>=.54;});
 let first=-1,d=Infinity;for(const j of g.component){const dd=dist(start,g.points[j]);if(dd<d&&dd<.65&&g.clear(start,g.points[j])&&safe(start,g.points[j])){first=j;d=dd;}}if(first<0||!safe(g.points[target],g.points[target]))return null;
 const next=new Int32Array(g.points.length).fill(-1),q=[target];next[target]=target;for(let k=0;k<q.length&&next[first]<0;k++)for(const j of g.edges[q[k]])if(next[j]<0&&safe(g.points[q[k]],g.points[j])){next[j]=q[k];q.push(j);}if(next[first]<0)return null;
 const p=[{x:start.x,z:start.z}];for(let j=first,guard=0;guard<g.points.length;guard++){p.push(g.points[j]);if(j===target)return p;j=next[j];}return null;
}

function insideRoom(g,p){return (g.indoor||[]).findIndex(b=>p.x>b[0]+.3&&p.x<b[2]-.3&&p.z>b[1]+.3&&p.z<b[3]-.3);}
function pointGap(a,b,p){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l)):0;return Math.hypot(a.x+t*dx-p.x,a.z+t*dz-p.z);}
function closestNode(g,p,people=[],allowGarden=true){let best=-1,d=Infinity;const x=Math.round((p.x-g.bounds.x0)/g.h),z=Math.round((p.z-g.bounds.z0)/g.h);for(let dz=-7;dz<=7;dz++)for(let dx=-7;dx<=7;dx++){const xx=x+dx,zz=z+dz,j=zz*g.nx+xx;if(xx<0||xx>=g.nx||zz<0||zz>=g.nz||!g.connected.has(j)||(!allowGarden&&g.gardenNodes?.has(j)))continue;const dd=dist(g.points[j],p);if(dd<d&&g.clear(p,g.points[j])&&people.every(a=>pointGap(p,g.points[j],a)>=.52001)){best=j;d=dd;}}return best;}
// A* bounds work by distance to the destination. Unlike the former full-campus
// reverse flood per person it visits only the useful part of the campus.
function campusRoute(g,start,target,people=[]){
 const allowGarden=inGarden(g,start)||g.gardenNodes?.has(target),first=closestNode(g,start,people,allowGarden);if(first<0||!g.connected.has(target))return null;
 const goal=g.points[target];if(people.some(p=>dist(p,goal)<.52001))return null;const safe=(a,b)=>people.every(p=>pointGap(a,b,p)>=.52001),heap=[],closed=new Set(),cost=new Map([[first,0]]),from=new Map([[first,-1]]);
 function push(j,f){let i=heap.length;heap.push({j,f});while(i){const k=(i-1)>>1;if(heap[k].f<=f)break;heap[i]=heap[k];i=k;}heap[i]={j,f};}
 function pop(){const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return top.j;}
 // Several visible start nodes prevent a neighbour from cutting off the single nearest grid cell.
 cost.set(first,dist(start,g.points[first]));push(first,cost.get(first)+dist(g.points[first],goal));const sx=Math.round((start.x-g.bounds.x0)/g.h),sz=Math.round((start.z-g.bounds.z0)/g.h);
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const xx=sx+dx,zz=sz+dz,j=zz*g.nx+xx;if(xx<0||xx>=g.nx||zz<0||zz>=g.nz||!g.connected.has(j)||(!allowGarden&&g.gardenNodes?.has(j))||!g.clear(start,g.points[j])||!safe(start,g.points[j]))continue;const c=dist(start,g.points[j]);cost.set(j,c);from.set(j,-1);push(j,c+dist(g.points[j],goal));}let visits=0;
 while(heap.length&&visits<g.points.length){const j=pop();if(closed.has(j))continue;closed.add(j);visits++;if(j===target){const result=[];for(let k=j;k>=0;k=from.get(k))result.push(g.points[k]);result.reverse();result.unshift({x:start.x,z:start.z});const smooth=[result[0]];for(let k=1;k<result.length;k++){const prev=result[k-1],p=result[k],next=result[k+1];if(!next||(p.x-prev.x)*(next.z-p.z)!==(p.z-prev.z)*(next.x-p.x))smooth.push(p);}if(smooth.length===1)smooth.push(goal);return smooth;}
  for(const n of g.edges[j]){if(!allowGarden&&g.gardenNodes?.has(n))continue;const next=cost.get(j)+g.h;if(next>=(cost.get(n)??Infinity)||!safe(g.points[j],g.points[n]))continue;cost.set(n,next);from.set(n,j);push(n,next+dist(g.points[n],goal));}
 }return null;
}
function campusCandidates(m){if(m.candidates)return m.candidates;const g=m.g;return m.candidates=g.component.filter(j=>j%g.nx%2===1&&Math.floor(j/g.nx)%2===1&&!(g.doorAprons||[]).some(b=>g.points[j].x>b.x0&&g.points[j].x<b.x1&&g.points[j].z>b.z0&&g.points[j].z<b.z1)).map(j=>({j,p:g.points[j],room:insideRoom(g,g.points[j]),garden:inGarden(g,g.points[j]),open:[0,1,2,3,4,5,6,7].every(i=>g.clear(g.points[j],{x:g.points[j].x+.85*Math.cos(i*Math.PI/4),z:g.points[j].z+.85*Math.sin(i*Math.PI/4)}))}));}
function campusActivity(m,name){
 const g=m.g,candidates=campusCandidates(m),used=[],reserved=new Map(),cell=p=>[Math.floor(p.x),Math.floor(p.z)];function available(p){const [x,z]=cell(p);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(const q of reserved.get((x+dx)+','+(z+dz))||[])if(dist(p,q)<1.2)return false;return true;}function reserve(p){const [x,z]=cell(p),key=x+','+z;if(!reserved.has(key))reserved.set(key,[]);reserved.get(key).push(p);used.push(p);}m.routeQueue=[];m.nextTrip=m.time+14;
 // Keep a quiet indoor group in every available room, even during break/lunch.
 // Other children move in small cohorts; the ninth teacher belongs to the ninth cohort.
 const indoorKeep=new Set();for(let room=0;room<g.indoor.length;room++){const children=m.agents.filter(a=>!a.teacher&&!a.visitor&&insideRoom(g,a)===room&&!(name==='break'&&m.gardenParty?.includes(a.id))).sort((a,b)=>a.id-b.id);for(const a of children.slice(0,3))indoorKeep.add(a.id);}
 if(name==='break'&&g.garden&&!m.gardenParty)m.gardenParty=m.agents.filter(a=>!a.teacher&&!a.visitor&&!indoorKeep.has(a.id)).slice(0,4).map(a=>a.id);
 const gardenPupils=name==='break'&&g.garden?m.gardenParty.map(id=>m.agents.find(a=>a.id===id)):[];const gardenTeacher=gardenPupils.length?m.agents.find(a=>a.teacher):null;const gardenVisits=new Set([...gardenPupils,...(gardenTeacher?[gardenTeacher]:[])].map(a=>a.id));
 const sorted=m.agents.slice().sort((a,b)=>Number(indoorKeep.has(b.id))-Number(indoorKeep.has(a.id))||Number(b.teacher)-Number(a.teacher)||a.id-b.id);
 for(const a of sorted){
  a.gardenVisit=gardenVisits.has(a.id);let desired,preferred=-1;const group=a.group%9,room=g.indoor[group%Math.max(1,g.indoor.length)];
  if(indoorKeep.has(a.id)){
   desired={x:a.x,z:a.z};preferred=insideRoom(g,a);a.stationary=true;
   if(name==='break'||name==='lunch'){
    // Keep the occupied spot inside the room even when the revised fence
    // changes which outdoor destinations the routing grid can reach.
    reserve(desired);
    Object.assign(a,{destination:desired,path:[],index:0,arrived:true,waiting:false,unreachable:false,blockedFor:0,settledAt:m.time});
    continue;
   }
  }
  else {a.stationary=false;
   if(a.gardenVisit){const c=g.garden.visit,k=gardenPupils.indexOf(a);desired={x:c.x+(a.teacher?0:(k%2-.5)*1.4),z:c.z+(a.teacher?-1.5:Math.floor(k/2)*1.4)};}
   else if(name==='lesson'&&room&&!a.visitor){preferred=group%g.indoor.length;desired={x:(room[0]+room[2])/2+(a.teacher?0:((a.id%3)-1)*.85),z:(room[1]+room[3])/2+(a.teacher?-1.8:((Math.floor(a.id/9)%4)-1.5)*.85)};}
   else if(name==='gathering')desired={x:27.5+(group%3)*6.1+((Math.floor(a.id/9)%5)-2)*.9,z:17+Math.floor(group/3)*5+Math.floor(a.id/45)*.9};
   else if(name==='lunch')desired={x:27+(group%3)*7+((Math.floor(a.id/9)%5)-2)*.95,z:17+Math.floor(group/3)*5+Math.floor(a.id/45)*.95};
   else {const centers=[[29,16],[44,22],[31,31],[6,32],[9,38],[39,42],[46,8],[27,9],[4,42]],center=centers[group];desired={x:center[0]+((Math.floor(a.id/9)%5)-2)*1.15,z:center[1]+Math.floor(a.id/45)*1.05};}
  }
  let best=null,score=Infinity;for(const c of candidates){if(!c.open||c.garden!==a.gardenVisit)continue;if(preferred<0&&(c.room>=0||!c.open))continue;const penalty=preferred>=0?(c.room===preferred?0:18):(c.room<0?0:24);const n=dist(c.p,desired)+penalty;if(n<score&&available(c.p)){score=n;best=c;}}
  if(!best){a.path=[];a.arrived=true;a.unreachable=true;continue;}reserve(best.p);a.target=best.j;a.destination={x:best.p.x,z:best.p.z};a.path=[];a.index=1;a.arrived=dist(a,best.p)<1e-5;a.waiting=false;a.unreachable=false;a.blockedFor=0;a.departAt=m.time+(a.teacher?group*.22:group*.22+(Math.floor(a.id/9)%6)*.75);a.lastProgress=m.time;a.progressPosition={x:a.x,z:a.z};a.bestDistance=dist(a,best.p);a.trip=0;if(!a.arrived)m.routeQueue.push(a);
 }
 m.targetNodes=used;return m;
}
function campusPlan(m,a,people=[]){const path=campusRoute(m.g,a,a.target,people);if(path){a.path=path;a.index=1;a.unreachable=false;a.detour=false;a.recovering=false;a.routeAt=m.time;return true;}a.waiting=true;return false;}
function campusStep(m,seconds){
 const dt=.05,n=Math.floor(Math.max(0,Math.min(seconds,5))/dt+1e-6),g=m.g;
 for(let tick=0;tick<n;tick++){
  m.time+=dt;
  // A bounded queue avoids a long synchronous route-building pause when an
  // activity is selected. Every occupant keeps their old position while queued.
  for(let k=0;k<3&&m.routeQueue.length;k++){const a=m.routeQueue.shift();if(!campusPlan(m,a)){const back=(a.trail||[]).slice().reverse();a.path=[{x:a.x,z:a.z},...back];a.index=1;a.detour=true;a.recovering=true;a.escapeAt=m.time;a.unreachable=false;a.arrived=false;}}
  const bins=new Map(),key=(x,z)=>x+','+z;
  function add(a){const x=Math.floor(a.x),z=Math.floor(a.z),k=key(x,z);if(!bins.has(k))bins.set(k,new Set());bins.get(k).add(a);a.bin=k;}
  function near(a,r=1.8){const out=[],x=Math.floor(a.x),z=Math.floor(a.z),n=Math.ceil(r);for(let dx=-n;dx<=n;dx++)for(let dz=-n;dz<=n;dz++)for(const b of bins.get(key(x+dx,z+dz))||[])if(b!==a&&dist(a,b)<r)out.push(b);return out;}
  for(const a of m.agents)add(a);let replans=0;
  const order=m.agents.slice(),shift=Math.floor(m.time*3)%Math.max(1,order.length);order.push(...order.splice(0,shift));
  for(const a of order){
   a.waiting=false;if(a.arrived||a.unreachable||m.time<a.departAt||!a.path.length)continue;if(a.detour&&!a.recovering&&m.time-a.escapeAt>3){a.detour=false;a.path=[];m.routeQueue.push(a);continue;}
   while(a.index<a.path.length&&dist(a,a.path[a.index])<1e-5)a.index++;
   if(a.index>=a.path.length){if(a.detour){a.detour=false;a.path=[];m.routeQueue.push(a);}else{a.arrived=true;a.settledAt=m.time;}continue;}
   const neighbors=near(a),allowGarden=a.gardenVisit||inGarden(g,a),safe=(b)=>(allowGarden||!inGarden(g,b))&&g.clear(a,b)&&neighbors.every(p=>pointGap(a,b,p)>=.52001);
   // Skip obsolete intermediate grid points when the direct corridor is free.
   for(let j=Math.min(a.path.length-1,a.index+4);j>a.index;j--)if(dist(a,a.path[j])<3&&safe(a.path[j])){a.index=j;break;}
   const goal=a.path[a.index];if(neighbors.some(b=>b.arrived&&dist(goal,b)<.53)&&m.time-(a.routeAt||0)>1){a.routeAt=m.time;if(campusPlan(m,a,near(a,5)))continue;}if(!g.clear(a,goal)){a.path=[];m.routeQueue.push(a);continue;}const d=dist(a,goal),speed=(a.teacher?.72:.82)*(m.activity==='break'?1.12:1),stride=Math.min(d,speed*dt),base=Math.atan2(goal.z-a.z,goal.x-a.x);
   let chosen=null,best=-Infinity;const handed=-1;
   for(const angle of [0,.3,-.3,.6,-.6,1.05,-1.05,1.45*handed,-1.45*handed,...(a.blockedFor>.15||m.time-a.lastProgress>1?[1.9*handed,-1.9*handed,2.5*handed,-2.5*handed,Math.PI]:[])]){
    const p={x:a.x+Math.cos(base+angle)*stride,z:a.z+Math.sin(base+angle)*stride};if(!safe(p))continue;
    const progress=(d-dist(p,goal))/Math.max(stride,.001),clearance=neighbors.length?Math.min(...neighbors.map(b=>dist(p,b))):2;
    const ux=Math.cos(base+angle)*speed,uz=Math.sin(base+angle)*speed;let predicted=2;
    for(const b of neighbors){const rx=b.x-a.x,rz=b.z-a.z,vx=(b.arrived?0:b.vx||0)-ux,vz=(b.arrived?0:b.vz||0)-uz,vv=vx*vx+vz*vz,t=vv?Math.max(0,Math.min(.45,-(rx*vx+rz*vz)/vv)):0;predicted=Math.min(predicted,Math.hypot(rx+vx*t,rz+vz*t));}
    const score=progress+.15*Math.min(clearance,1.1)-6*Math.max(0,.7-predicted)-.04*Math.sin(angle)+(a.turnSide&&Math.sign(angle)===a.turnSide?.08:0);if(score>best){best=score;chosen=p;a.nextTurn=Math.sign(angle);}
   }
   if(chosen){bins.get(a.bin)?.delete(a);const previousPoint={x:a.x,z:a.z};a.travelled+=dist(a,chosen);a.vx=(chosen.x-a.x)/dt;a.vz=(chosen.z-a.z)/dt;a.x=chosen.x;a.z=chosen.z;if(!a.recovering){a.trail||=[];if(a.trail.length&&!g.clear(a.trail.at(-1),a))a.trail.push(previousPoint);if(!a.trail.length||dist(a,a.trail.at(-1))>.2)a.trail.push({x:a.x,z:a.z});while(a.trail.length>96)a.trail.shift();}add(a);a.turnSide=a.nextTurn;if(dist(a,goal)<1e-5)a.index++;if(a.index>=a.path.length){if(a.detour){a.detour=false;a.path=[];m.routeQueue.push(a);}else{a.arrived=true;a.settledAt=m.time;}}a.blockedFor=0;}
   else{a.waiting=true;a.vx=0;a.vz=0;a.blockedFor+=dt;}
   if(dist(a,a.progressPosition||a.home)>.5){a.progressPosition={x:a.x,z:a.z};a.lastProgress=m.time;}
   if(!a.arrived&&!a.detour&&m.time-a.lastProgress>7&&m.time-(a.escapeAt||-10)>4){
    // Commit to one clear yielding place before returning to the route. This
    // breaks contact oscillation instead of alternating forward/back each tick.
    let escape=null,score=-Infinity;for(const radius of [.6,1.1,1.6])for(let i=0;i<16;i++){const angle=base+(i-8)*Math.PI/8,p={x:a.x+radius*Math.cos(angle),z:a.z+radius*Math.sin(angle)};if(!safe(p))continue;const space=neighbors.length?Math.min(...neighbors.map(b=>dist(p,b))):2,n=Math.min(2,space)*2+.15*(dist(a,a.destination)-dist(p,a.destination))+.1*radius;if(n>score){score=n;escape=p;}}
    if(escape){a.path=[{x:a.x,z:a.z},escape];a.index=1;a.detour=true;a.escapeAt=m.time;a.routeAt=m.time;}
   }
   if(!a.arrived&&!a.detour&&m.time-a.lastProgress>2.5&&m.time-(a.routeAt||0)>1.5&&replans<1){replans++;const blockers=near(a,5);if(campusPlan(m,a,blockers))a.blockedFor=0;else a.routeAt=m.time;}
  }
  // Break and lunch remain active: small neighbouring groups take short trips,
  // while indoor groups and visitors can stay settled. Routes never teleport.
  if((m.activity==='break'||m.activity==='lunch')&&m.time>=m.nextTrip&&m.routeQueue.length===0){m.nextTrip=m.time+8;const group=Math.floor(m.time/8)%9,teacher=m.agents.find(a=>a.teacher&&a.group===group);const party=m.agents.filter(a=>!a.teacher&&!a.stationary&&!a.visitor&&!a.gardenVisit&&a.group===group&&a.arrived&&m.time-(a.settledAt||0)>5).slice(0,4);if(teacher?.arrived&&!teacher.gardenVisit)party.unshift(teacher);const occupied=m.agents.map(a=>a.destination||a);for(const a of party){const choices=campusCandidates(m).filter(c=>c.room<0&&!c.garden&&c.open&&dist(c.p,a)>2&&dist(c.p,a)<6&&occupied.every(p=>dist(p,c.p)>1.2));choices.sort((x,y)=>dist(x.p,{x:a.x+Math.sin(m.time+group)*4,z:a.z+Math.cos(m.time+group)*4})-dist(y.p,{x:a.x+Math.sin(m.time+group)*4,z:a.z+Math.cos(m.time+group)*4}));const c=choices[0];if(!c)continue;a.target=c.j;a.destination={x:c.p.x,z:c.p.z};occupied.push(a.destination);a.arrived=false;a.departAt=m.time+(a.teacher?0:.4*(a.id%4));a.path=[];a.trip++;m.routeQueue.push(a);}}
 }
 return m;
}
function activity(m,name){if(!['gathering','break','lesson','lunch'].includes(name))return;m.activity=name;m.cycle++;if(m.campus)return campusActivity(m,name);const used=[];
 for(let i=0;i<m.agents.length;i++){const a=m.agents[i],b=m.g.bounds||zones.courtyard,w=b.x1-b.x0,h=b.z1-b.z0;let desired;if(name==='gathering')desired={x:b.x0+w*.20+(i%6)*Math.min(.95,w*.1),z:b.z0+h*.55+Math.floor(i/6)*1.1};else if(name==='lesson')desired=a.teacher?{x:b.x0+w*.7,z:b.z0+h*.45+(i%2)*1.5}:{x:b.x0+w*.22+(i%6)*Math.min(.9,w*.1),z:b.z0+h*.32+Math.floor(i/6)*1.2};else desired={x:b.x0+1+((i*7+m.cycle*3)%Math.max(1,Math.floor(w-2))),z:b.z0+1+((i*5+m.cycle*2)%Math.max(1,Math.floor(h-2)))};
 const candidates=m.g.component.filter(j=>used.every(k=>dist(m.g.points[j],m.g.points[k])>.8)).sort((a,b)=>dist(m.g.points[a],desired)-dist(m.g.points[b],desired));let path=null;for(const target of candidates.slice(0,50)){path=route(m.g,a,target);if(path){used.push(target);break;}}
 a.path=path||[];a.index=1;a.target=used.at(-1);a.blockedFor=0;a.detour=false;a.unreachable=!path;a.arrived=!!path&&path.length<2;a.waiting=false;
 }return m;}
function step(m,seconds){if(m.campus)return campusStep(m,seconds);const dt=.05,n=Math.floor(Math.max(0,Math.min(seconds,5))/dt+1e-6);for(let k=0;k<n;k++){m.time+=dt;const list=m.agents.slice(),shift=Math.floor(m.time*2)%Math.max(1,list.length);list.push(...list.splice(0,shift));
 for(const a of list){a.waiting=false;if(a.unreachable||a.arrived)continue;const goal=a.path[a.index];if(!goal){a.arrived=true;continue;}const d=dist(a,goal),v=Math.min(d,(a.teacher?.65:.8)*dt),p={x:a.x+(goal.x-a.x)*(d?v/d:0),z:a.z+(goal.z-a.z)*(d?v/d:0)};
 if(!m.g.clear(a,p)){a.unreachable=true;continue;}if(m.agents.some(b=>b!==a&&dist(p,b)<.52)){a.waiting=true;a.blockedFor=(a.blockedFor||0)+dt;if(a.blockedFor>=1.5&&a.target!==undefined){const fresh=route(m.g,a,a.target,m.agents.filter(b=>b!==a));a.blockedFor=0;if(fresh){a.path=fresh;a.index=1;a.detour=false;}else{const others=m.agents.filter(b=>b!==a),candidates=[];for(let j=0;j<16;j++){const angle=(j+a.id*3)*Math.PI/8,q={x:a.x+.65*Math.cos(angle),z:a.z+.65*Math.sin(angle)};if(!m.g.clear(a,q))continue;const clear=others.every(b=>{const vx=q.x-a.x,vz=q.z-a.z,t=Math.max(0,Math.min(1,((b.x-a.x)*vx+(b.z-a.z)*vz)/(vx*vx+vz*vz)));return Math.hypot(a.x+t*vx-b.x,a.z+t*vz-b.z)>=.52;});if(clear)candidates.push(q);}if(candidates.length){candidates.sort((x,y)=>Math.min(...others.map(b=>dist(y,b)))-Math.min(...others.map(b=>dist(x,b))));a.path=[{x:a.x,z:a.z},candidates[0]];a.index=1;a.detour=true;}}}continue;}a.blockedFor=0;a.x=p.x;a.z=p.z;if(d<=v+1e-7){a.index++;if(a.index>=a.path.length){if(a.detour){a.detour=false;const onward=route(m.g,a,a.target);if(onward){a.path=onward;a.index=1;}else a.unreachable=true;}else a.arrived=true;}}}
 }return m;}
root.HopeLivingSchoolMath={graph,create,createCampus,activity,step,route,campusRoute,indexedBlocked,zones,inGarden,segmentGap};
if(!root.document||!root.hopeLivingSchoolScene)return;
const doc=root.document,scene=root.hopeLivingSchoolScene,el=id=>doc.getElementById(id);let model=null,g=null,playing=false,raf=0,last=null,carry=0,lastPaint=0,navigationDoors='';
const style=doc.createElement('style');style.textContent=`#hopeLivingPanel #hopeLivingPurpose,#hopeLivingPanel #hopeLivingActivitySummary{display:block}#hopeLivingPanel header::before{content:"";position:absolute;left:-14px;right:-14px;top:-16px;bottom:0;background:#f9fcf8;z-index:-1}#hopeLivingPanel header{position:sticky;top:0;z-index:2;background:#f9fcf8;padding:5px 0}#hopeLivingPanel{position:fixed;z-index:126;right:14px;top:70px;width:min(320px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:70px;padding:14px;background:#f9fcf8;border:1px solid #acc8bc;border-radius:14px;color:#173a32;box-sizing:border-box;box-shadow:0 8px 35px #0004;font:12px/1.4 system-ui}#hopeLivingPanel[hidden]{display:none!important}#hopeLivingPanel h2{margin:0;font-size:15px}#hopeLivingPanel header,#hopeLivingPanel .livingRow{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}#hopeLivingPanel button,#hopeLivingPanel select{border:1px solid #a8beb1;border-radius:7px;background:#fff;color:#174c3d;min-height:40px;font:12px system-ui;padding:7px}#hopeLivingPanel p{font-size:11px;margin:8px 0}#hopeLivingPanel button:focus-visible,#hopeLivingPanel select:focus-visible{outline:3px solid #d2aa61}#hopeLivingStart{width:100%;min-height:40px;font-size:12px;text-align:left}#hopeLivingPanel #hopeLivingClose{min-width:40px;flex-shrink:0;font-size:18px}@media(max-width:700px){#hopeLivingPanel button,#hopeLivingPanel select,#hopeLivingPanel input[type=number]{min-height:44px}#hopeLivingPanel #hopeLivingClose{min-width:44px}#hopeLivingPanel{top:auto;bottom:8px;max-height:60dvh}}`;doc.head.appendChild(style);
const entry=doc.createElement('div');entry.className='constructionEntry';entry.innerHTML='<button id="hopeLivingStart" aria-expanded="false">Living School →</button>';el('hopeSunPanel').appendChild(entry);
const panel=doc.createElement('section');panel.id='hopeLivingPanel';panel.hidden=true;panel.setAttribute('aria-label','Living School');panel.innerHTML=`<header><h2>Living School</h2><button id="hopeLivingClose" aria-label="Close Living School">×</button></header><p class="simMobileQuick" id="hopeLivingPurpose">Explore how the school uses its space through the day.</p><label class="livingRow">Scenario<select id="hopeLivingScenario"><option value="current" selected>Current school · ~150 children</option><option value="expanded">Expanded campus · 300 children</option><option value="event">Event · 300 children + visitors</option><option value="custom">Custom model population</option></select></label><p id="hopeLivingScenarioNote"></p><label class="livingRow">Area<select id="hopeLivingZone"><option value="campus">Whole campus</option><option value="courtyard">Central courtyard</option><option value="blockA">Near Block A</option><option value="blockB">Near Block B</option></select></label><label class="livingRow simMobileQuick">Activity<select id="hopeLivingActivity"><option value="gathering">Morning gathering</option><option value="break">Break time</option><option value="lesson">Classroom lessons</option><option value="lunch">Lunch time</option></select></label><label class="livingRow" id="hopeLivingDensityRow">Density<select id="hopeLivingDensity"><option value="normal">18 pupils + 2 teachers</option><option value="reduced">6 pupils + 1 teacher</option></select></label><div id="hopeLivingCampusOptions" hidden><label class="livingRow">Children <input type="number" id="hopeLivingPupils" min="0" max="300" value="150"></label><label class="livingRow">Event visitors <input type="checkbox" id="hopeLivingVisitors"></label><p>Current-school mode uses six illustrative classroom teachers and existing Blocks A/B. Expansion/custom modes use nine. Small groups move through clear paths; a quiet group stays indoors.</p></div><div class="livingRow"><button id="hopeLivingPlay">Play</button><button id="hopeLivingRestart">Restart</button><label>Speed <select id="hopeLivingSpeed" aria-label="Living School playback speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div><p id="hopeLivingStatus" role="status"></p><p id="hopeLivingActivitySummary" class="simMobileQuick" aria-live="off"></p><details><summary>About</summary><p>Use the current-school and expanded-campus choices to discuss classroom use, gathering space and everyday circulation. Anonymous figures; illustrative activities, not the real timetable or attendance. Lessons use reachable classroom space; remaining groups use outdoor learning areas. Lunch gathering and short group trips are schematic, not actual food-service routes. Fence lines and planted vegetable beds block movement; garden visits use the existing gap. Paths are checked against modelled obstacles; building positions are approximate. Changed doors pause movement until Restart rebuilds the paths. Changing activity keeps current positions. Changing area or density restarts the scene.</p></details>`;doc.body.appendChild(panel);
function sync(){syncPlayback();if(!model)return;const a=model.agents;const purpose={gathering:'Morning gathering · compare how much courtyard space each school scenario uses.',lesson:'Classroom lessons · see indoor occupancy and the routes between rooms.',break:'Break time · courtyard play, with just four pupils and one teacher visiting the garden.',lunch:'Lunch time · compare gathering space and movement around the buildings.'};el('hopeLivingPurpose').textContent=!model.campus&&model.activity==='break'?'Break time · preview small groups moving through the selected area.':purpose[model.activity];const indoors=a.filter(p=>insideRoom(model.g,p)>=0).length,garden=a.filter(p=>inGarden(model.g,p)).length;el('hopeLivingActivitySummary').textContent=indoors+' indoors · '+(a.length-indoors-garden)+' in main grounds · '+garden+' in garden';if(model.campus){const pupils=a.filter(a=>!a.teacher&&!a.visitor).length,teachers=a.filter(a=>a.teacher).length,visitors=a.filter(a=>a.visitor).length;el('hopeLivingStatus').textContent=`${pupils} children · ${teachers} teachers · ${visitors} visitors${a.length<model.requested?' · not enough clear space for all requested':''} · ${a.filter(a=>!a.arrived&&!a.unreachable&&a.path.length&&model.time>=a.departAt).length} walking · ${a.filter(a=>insideRoom(model.g,a)>=0).length} indoors${a.filter(a=>a.waiting).length?' · '+a.filter(a=>a.waiting).length+' yielding':''}`;}else el('hopeLivingStatus').textContent=`${model.time.toFixed(0)} s · ${a.filter(a=>a.arrived).length} settled · ${a.filter(a=>a.waiting).length} waiting · ${a.filter(a=>a.unreachable).length} blocked`;scene.paint(a);}
function runFinished(){
 if(!model||model.time<=0||model.activity==='break'||(model.campus&&model.activity==='lunch'))return false;
 return !model.routeQueue?.length&&model.agents.every(a=>a.arrived||a.unreachable);
}
function syncPlayback(){const button=el('hopeLivingPlay');button.textContent=playing?'Pause':runFinished()?'Replay':model?.time>0?'Resume':'Play';button.setAttribute('aria-pressed',String(playing));button.disabled=!model;}
function pause(){playing=false;if(raf)root.cancelAnimationFrame(raf);raf=0;last=null;carry=0;syncPlayback();}
function scenarioNote(){const scenario=el('hopeLivingScenario').value;el('hopeLivingScenarioNote').textContent=scenario==='current'?'Current-school reference · about 150 children. People use the existing blocks; room distribution and six teachers are illustrative.':scenario==='expanded'?'Expansion planning · 300 children and nine teachers, using existing and proposed classrooms.':scenario==='event'?'Event planning · 300 children, nine teachers and 20 visitors, using the expanded model.':'Custom population in the expanded model; this is not actual attendance.';if(el('hopeLivingZone').value!=='campus')el('hopeLivingScenarioNote').textContent+=' Local-area preview uses the smaller density selected below.';}
function doorKey(){return JSON.stringify(root.hopeDoorControls?.getState?.()||{});}
function doorsChanged(){if(navigationDoors===doorKey())return false;pause();el('hopeLivingStatus').textContent='Doors changed · press Restart to update walking paths.';return true;}
function restart(){pause();if(navigationDoors!==doorKey()){scene.refreshObstacles?.();g=graph(scene.blocked,el('hopeLivingZone').value,el('hopeLivingScenario').value);navigationDoors=doorKey();}const count=Number(el('hopeLivingPupils').value);el('hopeLivingPupils').value=String(Math.max(0,Math.min(300,Math.round(Number.isFinite(count)?count:150))));scenarioNote();model=el('hopeLivingZone').value==='campus'?createCampus(g,el('hopeLivingPupils').value,el('hopeLivingVisitors').checked?20:0):create(g,el('hopeLivingDensity').value==='reduced');activity(model,el('hopeLivingActivity').value);lastPaint=0;sync();}
function chooseZone(){pause();const zone=el('hopeLivingZone').value;el('hopeLivingCampusOptions').hidden=zone!=='campus';el('hopeLivingDensityRow').hidden=zone==='campus';scene.setScenario?.(el('hopeLivingScenario').value);scene.setZone(zone);scene.refreshObstacles?.();g=graph(scene.blocked,zone,el('hopeLivingScenario').value);navigationDoors=doorKey();if(g.component.length<40){model=null;syncPlayback();el('hopeLivingStatus').textContent='No usable outdoor path in this area';return;}restart();}
function open(){root.hopeSimulationSessions?.activate('living');if(scene.get().open)return;root.hopeEvacuation?.close();root.hopeConstructionControls?.close();root.hopeSunSimulation?.close();root.hopeSimulationToolbar?.close();scene.open(el('hopeLivingScenario').value);try{panel.hidden=false;el('hopeLivingStart').setAttribute('aria-expanded','true');chooseZone();el('hopeLivingClose')?.focus?.();}catch(e){scene.close();panel.hidden=false;el('hopeLivingStatus').textContent=e.message;}}
function close(focus=false){pause();scene.close();panel.hidden=true;el('hopeLivingStart').setAttribute('aria-expanded','false');if(focus)el('hopeSimulationsButton')?.focus?.();}
function frame(now){
 if(!playing||doc.hidden){pause();return;}if(doorsChanged())return;
 if(last!==null)carry=Math.min(8,carry+Math.max(0,Math.min(.5,(now-last)/1000))*(Number(el('hopeLivingSpeed').value)||1));last=now;
 // Fixed steps keep collision checks intact; bounded catch-up gives camera and
 // Pause events a turn even when a crowded scene cannot sustain the set speed.
 const deadline=root.performance.now()+10;let advanced=0;
 while(carry>=.05&&advanced<12){step(model,.05);carry-=.05;advanced++;if(runFinished()||root.performance.now()>=deadline)break;}
 const finished=runFinished();
 if(advanced&&(finished||model.time-lastPaint>=(scene.get().gpu?.1:.4))){lastPaint=model.time;sync();}
 if(finished){pause();return;}
 if(!model.campus&&model.activity==='break'&&model.agents.every(a=>a.arrived)){activity(model,'break');syncPlayback();}
 raf=root.requestAnimationFrame(frame);
}
el('hopeLivingStart').addEventListener('click',open);el('hopeLivingClose').addEventListener('click',()=>close(true));el('hopeLivingRestart').addEventListener('click',restart);el('hopeLivingDensity').addEventListener('change',restart);el('hopeLivingPupils').addEventListener('change',()=>{el('hopeLivingScenario').value='custom';chooseZone();});el('hopeLivingVisitors').addEventListener('change',()=>{el('hopeLivingScenario').value='custom';chooseZone();});el('hopeLivingScenario').addEventListener('change',()=>{const mode=el('hopeLivingScenario').value;if(mode!=='custom'){el('hopeLivingPupils').value=mode==='current'?'150':'300';el('hopeLivingVisitors').checked=mode==='event';}chooseZone();});el('hopeLivingZone').addEventListener('change',chooseZone);el('hopeLivingActivity').addEventListener('change',()=>{if(!model)return;activity(model,el('hopeLivingActivity').value);last=null;carry=0;sync();});el('hopeLivingPlay').addEventListener('click',()=>{if(playing){pause();return;}if(!model||doorsChanged())return;if(runFinished())restart();playing=true;last=null;syncPlayback();raf=root.requestAnimationFrame(frame);});
for(const t of ['keydown','keyup'])panel.addEventListener(t,e=>e.stopPropagation());root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close(true);}},true);
function leave(e,photo){if(!scene.get().open)return;const priorPhoto=scene.get().priorPhotoOpen;close();if(priorPhoto){if(photo){e.preventDefault();e.stopImmediatePropagation();}else el('closeCompare')?.click();}}
for(const id of ['hopeSimulationsButton','hopeRainButton','hopeLightButton','learnPhotos','hopeConstructionStart','hopeEvacStart'])el(id)?.addEventListener('click',e=>leave(e,false),true);for(const id of ['compareTool','v8Photos'])el(id)?.addEventListener('click',e=>leave(e,true),true);for(const b of doc.querySelectorAll('[data-workspace]'))b.addEventListener('click',e=>leave(e,b.dataset.workspace==='compare'),true);
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();});root.addEventListener('pagehide',pause);
function getSettings(){return {zone:el('hopeLivingZone').value||'campus',scenario:el('hopeLivingScenario').value||'current',pupils:Number(el('hopeLivingPupils').value)||0,visitors:!!el('hopeLivingVisitors').checked,density:el('hopeLivingDensity').value||'normal',activity:el('hopeLivingActivity').value||'gathering',speed:Number(el('hopeLivingSpeed').value)||1};}
function applySettings(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const fields={scenario:['current','expanded','event','custom'],zone:['campus','courtyard','blockA','blockB'],density:['normal','reduced'],activity:['gathering','break','lesson','lunch'],speed:[1,2,4]};
 for(const [key,allowed]of Object.entries(fields))if(value[key]!==undefined&&!allowed.includes(value[key]))return false;
 if(value.pupils!==undefined&&(!Number.isInteger(value.pupils)||value.pupils<0||value.pupils>300))return false;
 if(value.visitors!==undefined&&typeof value.visitors!=='boolean')return false;
 const mode=value.scenario||'custom',pupils=value.pupils??Number(el('hopeLivingPupils').value),visitors=value.visitors??!!el('hopeLivingVisitors').checked;if(mode==='current'&&(pupils!==150||visitors)||mode==='expanded'&&(pupils!==300||visitors)||mode==='event'&&(pupils!==300||!visitors))return false;
 pause();if(value.scenario===undefined)el('hopeLivingScenario').value='custom';for(const [key,id]of Object.entries({scenario:'hopeLivingScenario',zone:'hopeLivingZone',density:'hopeLivingDensity',activity:'hopeLivingActivity',speed:'hopeLivingSpeed',pupils:'hopeLivingPupils'}))if(value[key]!==undefined)el(id).value=String(value[key]);if(value.visitors!==undefined)el('hopeLivingVisitors').checked=value.visitors;
 if(scene.get().open)chooseZone();return true;
}
root.hopeLivingSchool={open,close,pause,restart,getSettings,applySettings,get:()=>({open:scene.get().open,playing,model})};
root.hopeSimulationSessions?.register('living',{isOpen:()=>scene.get().open,close:()=>close(false)});
})(typeof window!=='undefined'?window:globalThis);
