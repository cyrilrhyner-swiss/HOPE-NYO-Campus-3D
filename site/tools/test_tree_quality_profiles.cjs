// Run the real model builder and proposal cuts, with controlled browser task queues.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
const harness=source.split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const model=new Function('require','__dirname','process',harness+'\nreturn context;')(require,__dirname,process);
const scene=model.hopePhotoCorrectionScene;
const canopyModule=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-campus-canopies.js'),'utf8');
const woodlandModule=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-td-outdoor-vegetation.js'),'utf8');
vm.runInContext(woodlandModule,model);
const woodland=model.hopeTDVegetation;
const totals=profile=>profile.reduce((n,m)=>n+m.n/3,0);
const cameras=()=>JSON.stringify(model.__audit.view());
const before=cameras();
const low=scene.getTreeMeshes();
assert.equal(model.hopeRenderStats.quality,'low');
assert.equal(scene.canopyTreesReady(),false);
assert.equal(scene.canopyAnchors.size,0);
const treeInventory=model.hopeGeometryV33.getTreeInventory();
assert.equal(treeInventory.length,91,'Only trees rooted within the physical fence are modeled');
const treeIds=new Set(treeInventory.map(tree=>tree.id));
assert(treeInventory.every(tree=>model.hopeGroundFit.inside(tree.x,tree.z)));
assert(woodland.setVisible(true));
function checkProposal(){
 const pairs=woodland.getPairs();
 assert(pairs.length>0);
 assert.equal(new Set(pairs.flatMap(p=>Array.from(p.ranges,r=>r.tree))).size,4);
 for(const p of pairs){
  assert(p.source.hidden&&!p.mesh.hidden);
  const removed=p.ranges.reduce((n,r)=>n+r.end-r.start,0);
  assert.equal(p.mesh.raw.length,p.source.raw.length-removed);
 }
 return pairs;
}
const fastPairs=checkProposal();
const queue=[];
model.setTimeout=fn=>{queue.push(fn);return queue.length;};
let time=0;model.performance.now=()=>time+=15;
async function drain(){
 while(queue.length)queue.shift()();
 await new Promise(resolve=>setImmediate(resolve));
}
(async()=>{
 model.hopeRenderQuality('high');
 queue.shift()();
 vm.runInContext(canopyModule,model);
 model.hopeRenderQuality('low');
 await drain();
 assert.equal(scene.canopyAnchors.size,0);
 assert.equal(scene.getTreeMeshes(),low);
 model.hopeRenderQuality('high');
 await drain();
 assert.equal(model.hopeRenderStats.detailLoading,false);
 assert.equal(model.hopeRenderStats.detailError,false);
 const full=scene.getTreeMeshes();
 assert(totals(full)>totals(low)*4);
 assert(scene.canopyTreesReady());
 assert([...scene.canopyAnchors.keys()].every(id=>treeIds.has(id)),'Exterior canopy meshes stay absent at full quality');
 const canopyCount=model.HopeCampusCanopies.count;
 assert(canopyCount>=scene.canopyAnchors.size&&scene.canopyAnchors.size>0);
 model.HopeCampusCanopies.sync();
 assert.equal(model.HopeCampusCanopies.count,canopyCount);
 const highPairs=checkProposal();
 assert(fastPairs.every(p=>p.mesh.hidden&&p.source.hidden));
 assert.equal(cameras(),before);
 model.hopeRenderQuality('low');
 await drain();
 assert.equal(scene.getTreeMeshes(),low);
 assert(highPairs.every(p=>p.mesh.hidden&&p.source.hidden));
 checkProposal();
 assert.equal(woodland.setVisible(false),false);
 assert(fastPairs.every(p=>p.mesh.hidden&&!p.source.hidden));
 model.hopeRenderQuality('high');
 await drain();
 assert.equal(scene.getTreeMeshes(),full);
 assert.equal(cameras(),before);
 console.log(JSON.stringify({trees:treeInventory.length,fastTriangles:totals(low),fullTriangles:totals(full),canopyCount,roundTrip:true}));
})().catch(error=>{console.error(error);process.exitCode=1;});
