const fs=require('node:fs'),path=require('node:path');const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0];
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),light=context.hopeVisualLight,engine=context.hopeLightEngine;
assert.equal(light.get().settings.layout,'design');assert.equal(light.get().settings.count,4);
const rooms=engine.getRooms();assert(rooms.slice(0,6).every(r=>r.lamps.length===2),'existing photographed classrooms retain two fittings');assert(rooms.slice(6,9).every(r=>r.lamps.length===4),'new classrooms use four general fittings');
const fixtures=context.__audit.meshes.filter(o=>o.hopeLightCircuit),boards=fixtures.filter(o=>o.hopeLightCircuit==='boards'),veranda=fixtures.filter(o=>o.hopeLightCircuit==='veranda');assert.equal(boards.length,6);assert.equal(veranda.length,6);
light.set('dark');light.setPower(false);const pools=fixtures.filter(o=>o.hopeLightSpill);assert(pools.every(o=>!context.__audit.canRender(o)),'auxiliary light pools start off');
light.setSettings({boards:true});assert(pools.filter(o=>o.hopeLightCircuit==='boards').every(o=>context.__audit.canRender(o)));assert(pools.filter(o=>o.hopeLightCircuit==='veranda').every(o=>!context.__audit.canRender(o)));assert(light.get().roomLights.every(x=>!x),'board circuit does not switch general lights');
light.setSettings({veranda:true,boards:false});assert(pools.filter(o=>o.hopeLightCircuit==='veranda').every(o=>context.__audit.canRender(o)));assert(pools.filter(o=>o.hopeLightCircuit==='boards').every(o=>!context.__audit.canRender(o)));
light.setSettings({count:6});assert.equal(light.get().settings.layout,'custom');assert(engine.getRooms().slice(0,9).every(r=>r.lamps.length===6));light.setSettings({layout:'design',count:4});assert.equal(engine.getRooms()[0].lamps.length,2);
const before=JSON.stringify(light.get());light.beginRain();light.endRain();assert.equal(JSON.stringify(light.get()),before,'rain restores all design and circuit settings');
assert(html.includes('uniform float uLampDesign;'));assert(html.includes('uLampDesign>.5?'));assert.equal(context.hopeLightingDesign.fixtures.length,6);
const beforeDesignView=JSON.stringify(context.__audit.view()),beforeDesignRoof=context.__audit.state.roofNew;const button={dataset:{lightPreset:'design'},classList:{contains:()=>false},closest(){return this;}};for(const fn of ids.get('hopeLightPanel').listeners.click||[])fn({target:button});assert.equal(context.__audit.state.roofNew,beforeDesignRoof,'lamp-design selection preserves roof choice');assert.equal(JSON.stringify(context.__audit.view()),beforeDesignView,'lamp-design selection preserves inspection camera');
console.log('PASS actual-scene design counts, existing fixture preservation, separate board/veranda circuits, custom comparison and rain restoration');
`)(require,__dirname,process);
