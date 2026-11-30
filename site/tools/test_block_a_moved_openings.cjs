// Compare the actual reconstructed scene against V90 before moving the
// courtyard door and its two neighbouring windows. No browser/GPU claim.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const project=path.join(__dirname,'..');
const baseCommit='dfc3d681284e6041d110f4e70def8594f9e8ee33';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'hope-a-opening-check-'));
try {
 const oldHtml=path.join(temp,'v90.html');
 fs.writeFileSync(oldHtml,execFileSync('git',['show',baseCommit+':dist/index.html'],{cwd:project,maxBuffer:32*1024*1024}));
 let harness=fs.readFileSync(path.join(__dirname,'test_walk_doorways_v56.cjs'),'utf8');
 harness=harness.split("console.log('All five complete scripts initialized with original mesh data.');")[0];
 harness+=String.raw`
 const a=context.__audit, hash=require('node:crypto').createHash;
 const bounds=o=>{if(!o?.raw?.length)throw Error('Missing mesh '+o?.id);const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],o.raw[i+k]);hi[k]=Math.max(hi[k],o.raw[i+k]);}return {min:lo,max:hi,n:o.raw.length};};
 const meshIds=[];
 for(const i of [3,4])for(const tail of ['FRAME-TOP','FRAME-SILL','GREEN-LINTEL','GREEN-SILL'])meshIds.push('V9-A-PHOTO-WINDOW-'+i+'-'+tail);
 for(const i of [3,4])for(const tail of ['GLAZING','REVEALS'])meshIds.push('EX-A-V48-BABY-FRONT-WINDOW-'+i+'-'+tail);
 for(const i of [3,4,7])meshIds.push('EX-A-OPEN-COURTYARD-VENT-'+i);
 const items={};for(const id of meshIds){let o=a.meshes.find(m=>m.id===id&&!m.hidden);items[id]=bounds(o);}
 const doors={};for(const o of a.meshes.filter(m=>m.hopeDoorKey==='A-front-2'))doors[o.id]={...bounds(o),state:o.v11DoorLeafState};
 const ceiling=a.meshes.find(m=>m.id==='EX-A-UPPER-PARTITION-INFILL'&&!m.hidden);
 const part=a.meshes.find(m=>m.id==='EX-Apartition'&&!m.hidden);
 const deep=[];for(let i=0;i<part.raw.length;i+=18){let t=Array.from(part.raw.slice(i,i+18));if([t[0],t[6],t[12]].every(x=>x>53.3))deep.push(t.map(x=>Math.round(x*1e5)/1e5).join(','));}
 deep.sort();
 // A ray through the front masonry/room finish distinguishes actual solid
 // surfaces from missing geometry; decorative frames are intentionally ignored.
 const wallIds=new Set(['EX-Awall','V36-A-ROOM-PAINT','V16-INTERIOR-A3-MINT','EX-Apartition']);
 function wallHits(z,y){let hits=0;for(const m of a.meshes){if(m.hidden||!m.raw||!wallIds.has(m.id))continue;const raw=m.raw;
  for(let i=0;i<raw.length;i+=18){const ay=raw[i+1],az=raw[i+2],by=raw[i+7],bz=raw[i+8],cy=raw[i+13],cz=raw[i+14],den=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);if(Math.abs(den)<1e-9)continue;
   const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/den,v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/den,w=1-u-v;if(u<0||v<0||w<0)continue;
   const x=u*raw[i]+v*raw[i+6]+w*raw[i+12];if(x>52.35&&x<52.95)hits++;
  }
 }return hits;}
 const probes={oldDoorEdge:wallHits(17.05,1.2),oldWindow3Edge:wallHits(20.0,1.5),oldWindow4Edge:wallHits(15.8,1.5),newDoor:wallHits((a.v9FacadeRegistration.doors[2][0]+a.v9FacadeRegistration.doors[2][2])/2,1.2),newWindow3:wallHits((a.v9FacadeRegistration.windows[3][0]+a.v9FacadeRegistration.windows[3][2])/2,1.5),newWindow4:wallHits((a.v9FacadeRegistration.windows[4][0]+a.v9FacadeRegistration.windows[4][2])/2,1.5)};
 const answer={registration:a.v9FacadeRegistration,items,doors,probes,partition:{bounds:bounds(part),deepHash:hash('sha256').update(deep.join('|')).digest('hex'),upperHash:hash('sha256').update(Buffer.from(ceiling.raw.buffer)).digest('hex')}};
 console.log(JSON.stringify(answer));
 `;
 const runner=path.join(temp,'inspect.cjs');fs.writeFileSync(runner,harness);
 function inspect(html){const out=execFileSync(process.execPath,[runner,html],{cwd:project,encoding:'utf8',maxBuffer:4*1024*1024,timeout:120000});return JSON.parse(out.trim().split('\n').at(-1));}
 const old=inspect(oldHtml),now=inspect(path.join(project,'dist/index.html'));
 const tol=2e-4, near=(a,b,msg)=>assert(Math.abs(a-b)<tol,msg+': '+a+' vs '+b);
 for(const name of ['windows','doors','vents'])for(let i=0;i<old.registration[name].length;i++){
  const moved=name==='windows'?[3,4].includes(i):name==='doors'?i===2:[3,4,7].includes(i);
  const babyEnd=i===5&&name!=='doors';
  const x=old.registration[name][i],y=now.registration[name][i];
  for(let j=0;j<4;j++)near(y[j],x[j]+((j===0||j===2)?(moved?-.4:0)+(babyEnd?-.35:0):0),name+' '+i+' coordinate '+j);
  near(y[2]-y[0],x[2]-x[0],name+' '+i+' width');
  near(y[3]-y[1],x[3]-x[1],name+' '+i+' height');
 }
 for(const [id,b] of Object.entries(old.items)){
  const c=now.items[id];assert(c,id+' still exists');assert.equal(c.n,b.n,id+' vertex count');
  for(let k=0;k<3;k++)for(const end of ['min','max'])near(c[end][k],b[end][k]+(k===2?-.4:0),id+' '+end+' axis '+k);
 }
 assert(Object.keys(old.doors).length>=6,'open and closed door components exist');
 assert.deepEqual(Object.keys(now.doors).sort(),Object.keys(old.doors).sort(),'door parts preserved');
 assert(new Set(Object.values(now.doors).map(o=>o.state)).has('open'));
 assert(new Set(Object.values(now.doors).map(o=>o.state)).has('closed'));
 for(const [id,b] of Object.entries(old.doors)){
  const c=now.doors[id];assert.equal(c.n,b.n,id+' vertex count');assert.equal(c.state,b.state,id+' state');
  for(let k=0;k<3;k++)for(const end of ['min','max'])near(c[end][k],b[end][k]+(k===2?-.4:0),id+' '+end+' axis '+k);
 }
 assert.equal(now.partition.upperHash,old.partition.upperHash,'upper partition remains unchanged');
 assert.equal(now.partition.deepHash,old.partition.deepHash,'partition beyond doorway remains unchanged');
 for(let k=0;k<3;k++)for(const end of ['min','max'])near(now.partition.bounds[end][k],old.partition.bounds[end][k],'partition extents '+end+' '+k);
 const door=now.registration.doors[2],windowNear=now.registration.windows[3],windowOther=now.registration.windows[4];
 assert(17.095-door[2]>.12,'door clears unchanged partition');
 assert(windowNear[0]-door[2]>.5,'door and pictured window remain separated');
 assert(door[0]-windowOther[2]>.19,'door and other window remain separated');
 for(const id of ['oldDoorEdge','oldWindow3Edge','oldWindow4Edge'])assert(now.probes[id]>0,'old-only opening edge must be solid: '+id);
 for(const id of ['newDoor','newWindow3','newWindow4'])assert.equal(now.probes[id],0,'new opening should be clear: '+id);
 console.log('PASS: V90 vs current: moved windows, door, vents and complete assemblies 0.4 m; preserved sizes, other openings and partition.');
} finally {fs.rmSync(temp,{recursive:true,force:true});}
