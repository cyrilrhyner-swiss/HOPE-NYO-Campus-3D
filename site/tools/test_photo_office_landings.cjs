'use strict';
const fs = require('node:fs');
const path = require('node:path');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8')
  .split("const assert=require('node:assert/strict'),a=context.__audit")[0];

function checkLandings(scene, context) {
  const assert = require('node:assert/strict');
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < .0005, actual + ' differs from ' + expected);
  const mesh = id => {
    const item = scene.meshes.find(m => m.id === id && !m.hidden);
    assert.ok(item?.raw?.length, id);
    return item;
  };
  function surfaceHits(objects, x, z, doubleSided=false) {
    const hits=[];
    for (const {raw} of objects) for (let i = 0; i < raw.length; i += 18) {
      if (!doubleSided&&raw[i+4] < .5) continue;
      const [a,b,c] = [0,6,12].map(offset => raw.slice(i+offset,i+offset+3));
      const det = (b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
      if (Math.abs(det) < 1e-8) continue;
      const u = ((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2])) / det;
      const v = ((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2])) / det;
      if (u >= -1e-5 && v >= -1e-5 && u+v <= 1.00001) hits.push(u*a[1]+v*b[1]+(1-u-v)*c[1]);
    }
    return hits;
  }
  const surfaceAt=(objects,x,z)=>Math.max(...surfaceHits(objects,x,z));

  const b = ['EX-B-V30-END-LOW-APRON', 'EX-B-V30-OFFICE-ENTRY-THREE-RISERS',
    'EX-B-OFFICE-ENTRY-RAMP', 'EX-Bfoundation', 'EX-B-V11-TEACHERROOM-PORCH-FLOOR'].map(mesh);
  for (const x of [11.91, 13.40, 14.35, 14.75, 14.899]) near(surfaceAt(b,x,11), -.110+(x-11.9)*(.245/3));
  for (const [x,step] of [[13.7,0],[14.35,1],[14.65,2],[14.95,3],[15.05,3]]) near(surfaceAt(b,x,9), -.110+step*(.245/3));
  near(surfaceAt([mesh('EX-B-V30-END-LOW-APRON-RETURN')],18,7.7),-.110);
  near(surfaceAt([mesh('V33-B-COURTYARD-WALKWAY')],22.3,9),-.110);

  const a = mesh('EX-A-HOPE-PHOTO-OFFICE-APRON');
  const apron = context.hopePhotoFinalBlockA.apron;
  const [outer,inner] = apron.x;
  near(surfaceAt([a],outer,35),.035);
  near(surfaceAt([a],inner,35),.135);
  near(surfaceAt([a],(inner+outer)/2,35),.085);
  near(surfaceAt([a],inner-.05,apron.z[0]),.035);
  const formerRamp = mesh('EX-A-V25-VERANDA-ACCESS-APRONS');
  assert.equal(surfaceAt([formerRamp],54,38),-Infinity,'end wall is clear on the RT03 side');
  const approaches=context.hopePhotoFinalBlockA.courtyardApproaches.approaches;
  assert.deepEqual(Array.from(approaches,r=>r.doors.length),[2,1]);
  const slab=[mesh('EX-Averanda_floor'),mesh('EX-Averanda_nosing')];
  const foundation=mesh('EX-Afoundation'),retainedPlan=mesh('site-P_SLAB-HOPE-PHOTO-RETAINED');
  for(const {top,head,doors} of approaches){
    const [seamX,seamY]=top[0],[headX,headY]=head[0];
    for(const door of doors){
      const raw=mesh(door).raw;
      const station=Array.from(raw).filter((_,i)=>i%6===2);
      const z=(Math.min(...station)+Math.max(...station))/2+.013;
      assert(z>head[0][2]&&z<head[1][2]);
      near(Math.max(...surfaceHits([foundation],headX+.004,z,true)),headY);
      near(Math.min(...Array.from(raw).filter((_,i)=>i%6===1)),headY);
      for(const x of [seamX+.002,seamX+.08,(seamX+headX)/2,headX-.002]){
        const hits=surfaceHits([formerRamp],x,z);
        assert.equal(hits.length,1,'one graded surface crosses the covered veranda');
        near(hits[0],seamY+(headY-seamY)*(x-seamX)/(headX-seamX));
        assert(!surfaceHits(slab,x,z,true).some(y=>Math.abs(y-seamY)<.0001),'old flat slab and nosing are cut out');
        assert(Math.max(...surfaceHits([retainedPlan],x,z,true))<hits[0]);
      }
      for(const x of [seamX-.10,seamX+.40,headX-.62])assert(!scene.walkBlocked(x,z),'walkable up to the nursery entrance');
      near(surfaceAt([formerRamp],seamX-.002,z),seamY);
    }
    const beside=head[1][2]+.12;
    near(Math.max(...surfaceHits(slab,seamX+.32,beside,true)),seamY);
    assert.equal(surfaceHits([formerRamp],seamX+.32,beside).length,0);
  }
  const walk = mesh('EX-A-HOPE-PHOTO-OFFICE-END-WALK-RETURN');
  const [x0,x1] = apron.walkJoin.x;
  near(surfaceAt([walk],x0,38),-.002);
  near(surfaceAt([walk],x1,38),-.015);

  for (const [block,z] of [['A',37.4],['B',8.1]]) {
    const pier = mesh('EX-'+block+'-OFFICE-END-WALL-PIER');
    const roof = mesh('EX-'+block+'-ROOF-SOFFIT');
    // Roof soffit triangles face down. Reverse just their normals for this query.
    const raw = roof.raw.slice();
    for (let i = 4; i < raw.length; i += 6) raw[i] = Math.abs(raw[i]);
    const xs = Array.from(pier.raw).filter((_,i) => i%6===0);
    for (const x of [Math.min(...xs)+.003, Math.max(...xs)-.003]) near(surfaceAt([pier],x,z),surfaceAt([{raw}],x,z));
    assert.equal(pier.photoOnly,false);
  }
  console.log('PASS: both office piers meet the roof. Courtyard aprons, ramp, three steps, porch and side walks meet their adjoining levels.');
}

const checks = `
// Block B adjusts a shared plan mesh before Block A reads its end-walk triangles.
const assets = ['hope-photo-passage-ground.js','hope-photo-b-veranda.js','hope-photo-final-block-a.js'];
for (const file of assets) vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
require('node:assert/strict')(context.hopePhotoBVeranda?.landing, 'garden-end landing is installed in the production order');
checkLandings(context.__audit,context);
`;
new Function('require','__dirname','checkLandings',harness+checks)(require,__dirname,checkLandings);
