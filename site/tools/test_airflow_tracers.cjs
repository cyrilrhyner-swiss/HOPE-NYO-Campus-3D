// Use the actual model with the same no-WebGL fixture as the aperture tests.
// Inspect GPU geometry before upload, then the live Canvas fallback.
'use strict';
const fs=require('node:fs'), path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8')
 .split("const assert=require('node:assert/strict')")[0]
 .replace("const scripts=[", "html=html.replace('window.hopeAirflowScene={get,','window.hopeAirflowScene={buildRibbons,get,');const scripts=[");
const checks=String.raw`
const assert=require('node:assert/strict'), air=context.hopeAirflowScene;
// Only the two primary simulation ribbons get the tonal edge. Test the
// actual uniform selection without creating a WebGL context.
const uniform=html.match(/gl\.uniform4f\(uPhotoRect,o\.airPhase\|\|0,[^;]+;/)?.[0];
assert(uniform,'ribbon packing');
const pack=new Function('o','const uPhotoRect=0,gl={uniform4f:(_, ...values)=>values};return '+uniform);
for(const material of [70,71,72])for(const intro of [true,false]){
 const values=pack({hopeAirRibbon:material,hopeIntroAirflow:intro,airPhase:2.875});
 assert.deepEqual(values,[2.875,material===70&&!intro?1:0,0,0],'preserve phase, introductory tour and auxiliary layers');
}
// Execute only the scalar edge expression from the shader. The tracer
// clock, original head shape and palette are inputs, never modified.
const shader=html.slice(html.indexOf('if(uMaterial>69.5&&uMaterial<72.5)'),html.indexOf('gl_FragColor=vec4(colour,alpha);return;'));
const edgeCode=shader.match(/if\(uPhotoRect\.y>\.5\)\{[\s\S]*?\}/)?.[0];
assert(edgeCode&&shader.indexOf(edgeCode)<shader.indexOf('if(alpha<.009)discard;'));
const evaluate=new Function('enabled','r','tail','crest','fade','edge','alpha','colour',[
 'const uPhotoRect={y:enabled},max=Math.max,smoothstep=(lo,hi,x)=>{const t=Math.min(1,max(0,(x-lo)/(hi-lo)));return t*t*(3-2*t)};',
 edgeCode.replace(/\bfloat\b/g,'let'),
 'return [alpha,colour];'
].join('\n'));
for(const opacity0 of [0,.03,.3,.76,.95])for(const tail of [0,.5,1]){
 const unchanged=[opacity0,.6];
 assert.deepEqual(evaluate(0,.26,tail,.2,1,1,...unchanged),unchanged);
 for(const r of [0,.14,.96])assert.deepEqual(evaluate(1,r,tail,1,1,1,...unchanged),unchanged,'preserve the bright inner band and empty margins');
 assert.deepEqual(evaluate(1,.26,tail,.1,1,0,...unchanged),unchanged,'fade to the original ribbon boundary');
 for(const [r,crest] of [[.27,1],[.58,.2]]){
  const [opacity,value]=evaluate(1,r,tail,crest,1,1,...unchanged);
  assert(opacity>opacity0&&opacity<=1&&value>0&&value<.6);
  assert(value*opacity+.8*(1-opacity)<.6*opacity0+.8*(1-opacity0),'darker edge on a pale background');
  const tint=evaluate(1,r,tail,crest,1,1,opacity0,.3);
  assert.equal(tint[1]*2,value,'no hue shift');
 }
}
// Across the classroom desks the translucent centre and outer edge
// should remain distinguishable on both wood and pale paving.
for(const background of [.59,.74]){
 const display=([opacity,value])=>opacity*value+(1-opacity)*background;
 const middle=display(evaluate(1,.14,1,1,1,1,.6,.78));
 const outside=display(evaluate(1,.35,1,1,1,1,.14,.78));
 assert(middle-outside>30/255&&background-outside>30/255,'readable edge in a representative section');
}
const batch=id=>context.__audit.meshes.find(m=>m.id==='HOPE-AIRFLOW-'+id);
air.open();
let checks=0;
for(let room=0;room<9;room++){
 air.selectRoom(room);
 for(const windows of [[true,false,false,false],[true,true,false,false],[true,true,true,true]]){
  air.setOpeningIndicators({windows,doors:[false,false]});
  for(const reverse of [false,true]){
   const flows=air.smoothFlows(reverse),[inlet,outlet,wakes,vents]=air.buildRibbons(flows,air.data().rooms[room],true);
   const main=air.openingFlowPaths(reverse).length;
   for(const plane of [inlet,outlet]){
    assert.equal(plane.length,main*2*10*36);
    assert(plane.every(Number.isFinite));
    // Two perpendicular planes carrying one shared direction marker per path.
    for(let j=0;j<main;j++){
     const a=j*720,b=a+360;
     for(let k=4;k<360;k+=6){
      assert.equal(plane[a+k],plane[b+k]);
      assert.equal(plane[a+k+1],plane[b+k+1]);
     }
     const cross=[0,1,2].reduce((s,i)=>s+(plane[a+i]-plane[a+i+6])*(plane[b+i]-plane[b+i+6]),0);
     assert(Math.abs(cross)<1e-6);
    }
   }
   assert(wakes.length&&vents.length);
   checks++;
  }
 }
}
air.paint(1,3,false,true);
const initial=batch('SCHEMATIC').raw.slice();
assert(initial.length&&initial.every(Number.isFinite));
air.paint(1,3,false,true);
assert.deepEqual(batch('SCHEMATIC').raw,initial,'same clock leaves streaks stationary');
air.animate(2);
assert.notDeepEqual(batch('SCHEMATIC').raw,initial,'clock moves the streaks');
air.paint(3,0,false,true);
for(const id of ['SCHEMATIC','OUTGOING','GUIDES','BACKGROUND','WAKE','TRACER-HALO'])assert(!batch(id).n);
air.close();
console.log('PASS',checks,'airflow geometries, aligned directions, primary ribbon edge, Canvas clock and clearing');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
