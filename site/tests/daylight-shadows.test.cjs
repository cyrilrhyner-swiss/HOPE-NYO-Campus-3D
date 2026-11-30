'use strict';
const assert = require('node:assert/strict');
const { HopeSunShadowFallback } = (() => {
  const context = {};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(
    require('node:path').join(__dirname, '../dist/assets/hope-sun-shadow-fallback-v124.js'), 'utf8'), context);
  return context;
})();
const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const near = .12, far = 360, A = (far + near) / (far - near), B = -2 * far * near / (far - near);
const inverse = [1,0,0,0, 0,1,0,0, 0,0,0,1/B, 0,0,-1,-A/B];
// A facade tilted in light space exposes false self-shadow if neighbouring
// texels are compared to the centre depth instead of the plane of the facade.
const points = [[-.7,-.7],[.7,-.7],[.7,.7],[-.7,.7]];
const raw = new Float32Array([0,1,2,0,2,3].flatMap(i => {
  const [x,y] = points[i];
  return [x,y,.7*x-.5, -.7,0,1];
}));
const mesh = {raw};
const make = strength => HopeSunShadowFallback.build({ meshes: [mesh], matrix: identity, key: 'daylight', size: 128, strength });
const map = make(.28), sample = map.screenSampler(inverse,96,96);
sample.setNormal(-.7,0,1);
for(let y=18;y<80;y+=4)for(let x=20;x<80;x+=.8){
  const nx=(x/96)*2-1, distance=.5/(1+.7*nx);
  assert.equal(sample(x,y,1/distance),1,'the opaque facade receives no shadow from itself');
}
assert.ok(map.sample(0,0,0)<.8,'a receiver behind the facade is shaded');
assert.equal(map.sample(.95,0,0),1,'the ground beyond the facade stays lit');
assert.equal(make(.28),map,'a stationary sun reuses its shadow map');
assert.notEqual(make(.36),map,'a time-of-day simulation can change shadow contrast');
console.log('Daylight shadows passed for a sloping facade, an occluded receiver and a clear receiver.');
