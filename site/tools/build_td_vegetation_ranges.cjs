// Derive exact whole-tree intervals from the deterministic source builder.
// No spatial clipping: every branch, leaf and understory triangle follows its tree ID.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('getItem:()=>null',"getItem:key=>key==='hope.rendering.preference.v1'?'high':null");
new Function('require','__dirname','process',harness+String.raw`
const selected=['FOREST-DENSITY-09','FOREST-DENSITY-34','FOREST-DENSITY-28','FOREST-DENSITY-36'];
const batches=[];
function checksum(raw){const bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);let hash=2166136261;for(const value of bytes)hash=Math.imul(hash^value,16777619)>>>0;return hash;}
for(const mesh of context.hopePhotoCorrectionScene.getTreeMeshes()){
 const ranges=mesh.treeRanges.ranges.filter(t=>selected.includes(t.tree));
 if(ranges.length)batches.push({id:mesh.id,length:mesh.raw.length,checksum:checksum(mesh.raw),ranges,samples:[]});
}
for(const b of batches){b.ranges.sort((a,b)=>a.start-b.start);const mesh=context.__audit.meshes.find(o=>o.id===b.id&&!o.hidden);const starts=new Set([0,mesh.raw.length-18]);for(let i=0;i<mesh.raw.length;i+=18*257)starts.add(i);for(const r of b.ranges){starts.add(r.start);starts.add(r.end-18);starts.add(Math.floor((r.start+r.end)/36)*18);}b.samples=[...starts].sort((a,b)=>a-b).map(i=>({i,values:Array.from(mesh.raw.slice(i,i+18))}));}
const trees=context.hopeGeometryV33.getTreeInventory().filter(t=>selected.includes(t.id)).map(t=>({id:t.id,x:t.x,z:t.z,height:t.height,trunkRadius:t.trunkRadius,provenanceClass:t.provenanceClass}));
if(trees.length!==4)throw Error('Four selected trees required');
const data={schema:1,selectionBasis:'Four illustrative woodland trees; two small learning pockets. Exact trees to confirm on site.',trees,batches};
fs.writeFileSync(path.join(__dirname,'td-outdoor-vegetation-ranges.json'),JSON.stringify(data,null,2)+'\n');
const runtimePath=path.join(__dirname,'td-outdoor-vegetation.js');
if(fs.existsSync(runtimePath)){const source=fs.readFileSync(runtimePath,'utf8').replace(/\/\* TREE_RANGES_START \*\/[\s\S]*?\/\* TREE_RANGES_END \*\//,'/* TREE_RANGES_START */'+JSON.stringify(data)+'/* TREE_RANGES_END */');fs.writeFileSync(runtimePath,source);fs.writeFileSync(path.join(__dirname,'../dist/assets/hope-td-outdoor-vegetation.js'),source);}
console.log(JSON.stringify({selected,affectedBatches:batches.length,removedTriangles:batches.reduce((sum,b)=>sum+b.ranges.reduce((n,t)=>n+(t.end-t.start)/18,0),0)}));
`)(require,__dirname,process);
