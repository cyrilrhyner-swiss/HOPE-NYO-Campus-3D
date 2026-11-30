'use strict';
const fs = require('node:fs');
const harness = fs.readFileSync(__dirname + '/test_sun_render_v62.cjs', 'utf8')
 .split('const a=context.__audit,assert=')[0]
 .replace('shadowState,v8UpdateShadows};', 'shadowState,v8UpdateShadows,hopeCpuSunShadows};');
new Function('require', '__dirname', 'process', harness + String.raw`
const assert = require('node:assert/strict');
const copy = value => JSON.parse(JSON.stringify(value));
for (const asset of ['hope-geo-reference.js', 'hope-solar-math.js', 'hope-intro-weather.js']) {
 vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/assets', asset), 'utf8'), context);
}
const a = context.__audit;
const intro = context.HopeIntroWeather;
const lights = context.hopeVisualLight;
const rain = context.HopeRainModel;
const lightPanel = document.getElementById('hopeLightPanel');
const rainPanel = document.getElementById('hopeRainPanel');
const weatherMesh = a.meshes.find(mesh => mesh.id === 'HOPE-RAIN-WEATHER-RAIN');
assert(lightPanel.hidden && rainPanel.hidden && weatherMesh);
const daylight = copy(lights.get());
const defaultRain = copy(rain.getAnimationState());
const solarDirection = copy(context.hopeSunRender.get().direction);

assert(intro.begin());
assert(!intro.begin());
intro.sample('night', .22);
assert.equal(lights.get().mode, 'dark');
assert(lights.get().roomLights.every(power => power === 0));
intro.sample('night', .75);
assert(lights.get().roomLights.every(power => power === 1));
assert(lights.get().settings.boards && lights.get().settings.veranda);
assert(a.meshes.some(mesh => mesh.hopeLightSpill && a.canRender(mesh)));

intro.sample('rain', .25);
const startingStorm = rain.getAnimationState();
const startingDrops = Array.from(weatherMesh.raw);
assert.equal(lights.get().mode, 'dim');
assert(startingStorm.rainAmount > 0 && startingStorm.visible && startingStorm.animate && intro.isRaining());
assert(!weatherMesh.hidden && weatherMesh.raw.length > 500);
intro.sample('rain', .65);
assert(rain.getAnimationState().simulationTimeMs > startingStorm.simulationTimeMs);
assert.notDeepEqual(Array.from(weatherMesh.raw), startingDrops);

intro.sample('sun', .1);
assert(!intro.isRaining() && weatherMesh.hidden);
assert.deepEqual(copy(lights.get()), daylight);
assert.deepEqual(copy(rain.getAnimationState()), defaultRain);
const morningPosition = intro.getSunState();
const visible = a.meshes.filter(a.canRender);
const morning = a.hopeCpuSunShadows(visible);
assert(morningPosition.shadows && morningPosition.altitude > 0 && morning.fragments > 1000);
assert.equal(a.hopeCpuSunShadows(visible), morning);
intro.sample('sun', .8);
const afternoon = a.hopeCpuSunShadows(visible);
assert(afternoon.fragments > 1000 && afternoon !== morning);
assert.notEqual(intro.getSunState().azimuth, morningPosition.azimuth);
assert(intro.restore());
assert(!intro.getSunState() && !intro.isRaining());
assert.deepEqual(copy(context.hopeSunRender.get().direction), solarDirection);
assert(lightPanel.hidden && rainPanel.hidden);

// Closing a preview returns a previously paused storm to the same rain geometry.
rain.setVariant('B');
rain.setVisible(true);
rain.setRainAmount(10);
rain.setProgress(.5);
rain.setAnimating(true);
rain.tick(9000);
rain.setAnimating(false);
rain.setFrozen(true);
const frozen = copy(rain.getAnimationState());
const pausedDrops = Array.from(weatherMesh.raw);
intro.begin();
intro.sample('rain', .5, {rainVariant:'A'});
assert.equal(rain.getAnimationState().variant, 'A', 'the guided rain preview uses the requested scope');
intro.restore();
assert.deepEqual(copy(rain.getAnimationState()), frozen);
assert.deepEqual(Array.from(weatherMesh.raw), pausedDrops);
console.log('PASS actual night lighting, moving roof-aware rain and solar shadows, menu isolation, normal and frozen weather restoration.');
`)(require, __dirname, process);
