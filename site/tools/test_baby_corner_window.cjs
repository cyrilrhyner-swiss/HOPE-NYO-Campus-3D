// Compare complete generated assemblies and physical wall openings with v111.
// This is source-geometry verification; the photo estimate is checked visually.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const project=path.join(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hope-baby-window-'));
try {
 const oldFile=path.join(tmp,'v111.html');
 fs.writeFileSync(oldFile,execFileSync('git',['show','d3cb2d705b834e972ca3bca126f78cf1796027a9:dist/index.html'],{cwd:project,maxBuffer:32*1024*1024}));
 let harness=fs.readFileSync(path.join(__dirname,'test_walk_doorways_v56.cjs'),'utf8').split("console.log('All five complete scripts initialized with original mesh data.');")[0];
 harness=harness.replace('window.__audit={','window.__audit={v15Store,walkBlocked,');
 harness+=String.raw`
const a=context.__audit,hash=require('node:crypto').createHash;
const changed=o=>/^(V9-A-PHOTO-WINDOW-5-|V10-A-WINDOW-5-|V9-A-PHOTO-VENT-5-|EX-A-V48-BABY-FRONT-WINDOW-5-|EX-A-OPEN-COURTYARD-VENT-5$)/.test(o.id);
const bounds=o=>{let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k=0;k<o.raw.length;k+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[k+j]);hi[j]=Math.max(hi[j],o.raw[k+j]);}return [lo,hi];};
const wallIds=new Set(['EX-Awall','V36-A-ROOM-PAINT','V16-INTERIOR-A3-MINT']);
function wallHit(z,y){let hit=0;for(const o of a.meshes){if(o.hidden||!wallIds.has(o.id))continue;for(let i=0;i+17<o.raw.length;i+=18){let r=o.raw,ay=r[i+1],az=r[i+2],by=r[i+7],bz=r[i+8],cy=r[i+13],cz=r[i+14],d=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);if(Math.abs(d)<1e-9)continue;const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/d,v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/d,w=1-u-v;if(Math.min(u,v,w)<-1e-8)continue;const x=u*r[i]+v*r[i+6]+w*r[i+12];if(x>52.4&&x<52.8)hit++;}}return hit;}
const selected=a.meshes.filter(changed).map(o=>({id:o.id.replace(/FRAME-SIDE-.*/, 'FRAME-SIDE'),hidden:!!o.hidden,n:o.raw.length,b:bounds(o),raw:Array.from(o.raw),col:Array.from(o.col)}));
const mural=a.meshes.find(o=>o.id==='EX-A-V48-BABY-PHOTO-MURAL');
const immutable=a.meshes.filter(o=>!changed(o)&&!wallIds.has(o.id)&&o.id!=='V9-A-PHOTO-MINT-HEADER'&&!o.id.startsWith('HOPE-APERTURE-LIGHT-')).map(o=>({id:o.id,hidden:!!o.hidden,hash:hash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex')}));
console.log(JSON.stringify({registration:a.v9FacadeRegistration,selected,immutable,mural:Array.from(mural.raw),saved:a.v15Store.exportObject().views,hits:{newEdge:wallHit(10.02,1.8),oldOnly:wallHit(12.53,1.8),below:wallHit(10.02,.7),corner:wallHit(9.35,1.8)},blocked:[9.35,10.02,11.4,12.53].map(z=>a.walkBlocked(52.62,z,.16))}));
`;
 const runner=path.join(tmp,'inspect.cjs');fs.writeFileSync(runner,harness);
 const inspect=f=>JSON.parse(execFileSync(process.execPath,[runner,f],{cwd:project,encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000}).trim().split('\n').at(-1));
 const old=inspect(oldFile),now=inspect(path.join(project,'dist/index.html')),near=(a,b,msg)=>assert(Math.abs(a-b)<2e-5,msg+': '+a+' vs '+b);
 for(const name of ['windows','doors','vents'])for(let i=0;i<old.registration[name].length;i++)for(let j=0;j<4;j++){
  const moved=i===5&&name!=='doors'&&(j===0||j===2);
  near(now.registration[name][i][j],old.registration[name][i][j]-(moved?.35:0),'registered '+name+i+' coordinate'+j);
 }
 assert.equal(now.selected.length,old.selected.length);
 for(let i=0;i<old.selected.length;i++){
  const b=old.selected[i],c=now.selected[i];assert.equal(c.id,b.id);assert.equal(c.hidden,b.hidden);assert.equal(c.n,b.n);assert.deepEqual(c.col,b.col);
  for(let j=0;j<b.raw.length;j++)near(c.raw[j],b.raw[j]-(j%6===2?.35:0),b.id+' vertex'+j);
 }
 assert.deepEqual(now.immutable,old.immutable,'unrelated geometry and visibility retained');
 assert.deepEqual(now.mural,old.mural,'mural neither stretched nor moved');
 assert.deepEqual(now.saved,old.saved,'runtime camera store retained');
 const calibration=f=>JSON.parse(fs.readFileSync(f,'utf8').match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const cameras=calibration(path.join(project,'dist/index.html'));assert.deepEqual(cameras,calibration(oldFile),'all source camera records retained');assert.equal(cameras.views.length,85);
 assert(old.hits.newEdge>0&&now.hits.newEdge===0,'new window portion is physically open');
 assert(old.hits.oldOnly===0&&now.hits.oldOnly>0,'vacated window portion is solid masonry and paint');
 assert(now.hits.below>0&&now.hits.corner>0,'sill and corner remain solid');
 assert(now.blocked.every(Boolean),'walking cannot pass through the closed wall/window line');
 const gap=now.registration.windows[5][0]-.047-9.18;assert(gap>.70&&gap<.72,'frame retains a conservative brick gap to corner pier');
 console.log(JSON.stringify({pass:true,completeAssemblyParts:now.selected.length,offset_m:.35,frameToPierGap_m:gap,realApertureMoved:true,muralPreserved:true,sourceCameras:cameras.views.length}));
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
