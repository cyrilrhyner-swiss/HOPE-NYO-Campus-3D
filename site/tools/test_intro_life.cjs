'use strict';
const fs = require('node:fs');
const fixture = fs.readFileSync(__dirname + '/test_a1_cpu_wall_depth.cjs', 'utf8');
const harness = fixture.split("const assert=require('node:assert/strict')")[0];
new Function('require', '__dirname', 'process', harness + String.raw`
const assert = require('node:assert/strict');
const scene = context.hopeLivingSchoolScene;
const audit = context.__audit;
const construction = context.hopeConstructionIntroScene;
construction.start();
construction.finish();
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-intro-life.js'),'utf8'),context);

const paint = scene.paintIntro;
const copy = value => JSON.parse(JSON.stringify(value));
const intro = context.HopeIntroLife;
const visible = () => audit.meshes.filter(mesh => mesh.hopeIntroChildren && audit.canRender(mesh));
const doors = () => copy(context.hopeDoorControls.getState());
const view = copy(audit.view());
const initialDoors = doors();
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
let first, last;
scene.paintIntro = figures => {
 if (figures.length) {
  assert.equal(figures.length,14,'all four courtyard routes are clear');
  assert.equal(figures.filter(figure => figure.teacher).length,1);
  for (const [i,pupil] of figures.entries()) {
   assert(!scene.blocked(pupil.x,pupil.z),'current campus stays traversable');
   for (const nearby of figures.slice(i+1)) assert(gap(pupil,nearby)>.52,'people stay separate');
   if (last) assert(gap(pupil,last[i])<.5,'sample advances continuously');
  }
  last = copy(figures);
  first ??= last;
 }
 paint(figures);
};

assert(intro.begin());
assert(visible().every(mesh => mesh.n > 0) && visible().length > 0);
for (let tick=1; tick<=198; tick++) assert(intro.sample(tick/198));
assert(last.slice(0,11).every((pupil,i) => gap(pupil,first[i])>9.7),'running groups travel across the courtyard');
assert(gap(last[13],first[13])>3.9,'teacher walks with the slower group');
assert(!scene.get().open,'the manual simulation stays closed');
intro.restore();
assert.equal(visible().length,0,'preview figure meshes no longer render');
assert(!intro.sample(.7));
assert.deepEqual(copy(audit.view()),view,'camera and layers are untouched');
assert.deepEqual(doors(),initialDoors,'manual doors are untouched');
assert(!scene.get().open);

scene.paintIntro = paint;
scene.open();
assert(!intro.begin(),'the normal Living School simulation keeps priority');
scene.close();
console.log('PASS 13 children and one teacher, real courtyard clearance and separation, hidden menu, and full cleanup.');
`)(require, __dirname, process);
