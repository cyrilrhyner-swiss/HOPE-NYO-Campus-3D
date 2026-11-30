'use strict';
const assert=require('node:assert/strict');
require('../dist/assets/hope-adaptive-quality.js');
const {createController}=global.HopeAdaptiveQualityMath;
let changes=[];const c=createController(q=>changes.push(q),{backend:'WebGL'});
assert.deepEqual(c.get(),{mode:'auto',quality:'balanced',visible:true,slowSamples:0,fastSamples:0});
// One expensive redraw after a still view must not lower quality.
c.sample(140,0);c.sample(150,5000);assert.equal(c.get().quality,'balanced');
// Sustained expensive real drawing lowers quality once; dead time is excluded.
for(let i=1;i<=12;i++)c.sample(60,5000+i*100);
assert.equal(c.get().quality,'low');assert.deepEqual(changes,['low']);
// The recovery window requires both many quick draws and 12 continuous seconds.
for(let i=1;i<=89;i++)c.sample(4,15000+i*100);
assert.equal(c.get().quality,'low');
for(let i=90;i<=122;i++)c.sample(4,15000+i*100);
assert.equal(c.get().quality,'balanced');assert.deepEqual(changes,['low','balanced']);
// Manual selections cannot be overridden by slow frames.
assert(c.select('high',30000));for(let i=1;i<=150;i++)c.sample(150,30000+i*100);assert.equal(c.get().quality,'high');assert.equal(c.get().mode,'high');
assert.equal(c.select('nonsense',46000),false);assert.equal(c.get().quality,'high');
assert(c.select('auto',47000));assert.equal(c.get().quality,'balanced');
c.setVisible(false);for(let i=1;i<=100;i++)c.sample(100,47000+i*100);assert.equal(c.get().quality,'balanced');c.setVisible(true);c.sample(100,59000);assert.equal(c.get().slowSamples,0);
for(let i=0;i<11;i++)c.sample(100,59100+i*100);assert.equal(c.get().quality,'balanced');
c.sample(100,80000);assert.equal(c.get().slowSamples,0,'an idle gap resets evidence');
for(const bad of [NaN,Infinity,-5,10001])c.sample(bad,80100);assert.equal(c.get().slowSamples,0);
// Compatibility renderer starts at lower raster cost and never promotes itself.
const cpu=createController(()=>{}, {backend:'Canvas2D'});for(let i=0;i<500;i++)cpu.sample(1,i*100);assert.equal(cpu.get().quality,'low');cpu.select('balanced');assert.equal(cpu.get().quality,'balanced');
console.log('PASS adaptive quality: real draw samples, slow-frame threshold, recovery hysteresis, fixed user choice, hidden/idle reset, compatibility default');
