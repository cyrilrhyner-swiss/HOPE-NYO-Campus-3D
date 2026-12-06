// Lightweight DOM test of the actual solar UI lifecycle; solar equations have separate tests.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const ids = new Map(), all = [], frames = new Map(), saved = new Map([['hope.sun.northOffset','0']]); let serial = 0, invalidations = 0;
class Element {
  constructor(tag = 'div') { this.tagName = tag; this.children = []; this.listeners = {}; this.style = {}; this.dataset = {}; this.attributes = {}; this.hidden = false; this.className = ''; this.value = ''; this.checked = false; all.push(this); }
  set id(v) { this._id = v; ids.set(v, this); } get id() { return this._id || ''; }
  setAttribute(k, v) { this.attributes[k] = String(v); if (k === 'id') this.id = v; if (k === 'class') this.className = v; if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-([a-z])/g, (_, x) => x.toUpperCase())] = v; }
  set innerHTML(text) { for (const m of text.matchAll(/<([\w-]+)\b([^>]*)>/g)) { const e = new Element(m[1]); for (const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.setAttribute(a[1], a[2] || ''); this.children.push(e); } }
  appendChild(e) { this.children.push(e); return e; } remove() { this.removed = true; } focus() { this.focused = true; }
  addEventListener(k, f) { (this.listeners[k] ||= []).push(f); } removeEventListener(k, f) { this.listeners[k] = (this.listeners[k] || []).filter(x => x !== f); }
  querySelector(q) { if(q.startsWith('.')) return this.children.find(x => x.classList.contains(q.slice(1))) || null; return null; }
  querySelectorAll(q) { if (q === '[data-sun-time]') return this.children.filter(x => x.dataset.sunTime !== undefined); return []; }
  get classList() { return { contains: c => this.className.split(' ').includes(c) }; }
  closest() { return this; }
  click() { for (const f of this.listeners.click || []) f({ target: this }); }
}
const root = new Element(), doc = new Element(); doc.hidden = false; doc.head = new Element(); doc.body = new Element(); doc.createElement = t => new Element(t); doc.getElementById = id => ids.get(id) || null;
root.document = doc; root.Date = Date; root.console = console; root.localStorage = { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) };
const main = new Element(); main.id = 'main';
const rain = new Element('button'); rain.id = 'hopeRainButton';
const light = new Element('button'); light.id = 'hopeLightButton';
const observations = [];
root.MutationObserver = class { constructor(fn) { this.fn = fn; observations.push(this); } observe() {} disconnect() { this.disconnected = true; } };
root.requestAnimationFrame = fn => { frames.set(++serial, fn); return serial; }; root.cancelAnimationFrame = id => frames.delete(id);
root.HopeSolarMath = { position(x) { assert.equal(x.timeZone, 2); assert.equal(x.latitude, -1.54); assert.equal(x.longitude, 30.24); if (!/^20\d\d-\d\d-\d\d$/.test(x.date)) throw new RangeError('Invalid date'); return { altitude: 70 - Math.abs(x.minutes - 720) / 10, azimuth: x.minutes / 4, sunrise: 360, sunset: 1080, solarNoon: 725 }; } };
root.HopeSolarMath.referenceShadow = (altitude, azimuth) => altitude > 0 ? { length: 1 / Math.tan(altitude * Math.PI / 180), bearing: (azimuth + 180) % 360 } : { length: null, bearing: null };
root.hopeSunRender = { invalidate: () => invalidations++, get: () => ({ backend: 'Canvas2D', shadowsAvailable: false, status: 'Canvas2D: shadow maps unavailable' }) };
root.window = root; root.globalThis = root;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../dist/assets/hope-geo-reference.js'), 'utf8'), root);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../dist/assets/hope-sun-simulation-v140.js'), 'utf8'), root);
const api = root.hopeSunSimulation; assert(api); assert.equal(api.get().enabled, false); assert.equal(frames.size, 0); assert(Object.isFrozen(api.get()));
assert.equal(api.get().northOffset,68,'project north replaces legacy browser zero');assert.equal(api.get().azimuthSign,-1);assert.equal(api.get().calibrated,true);
let updates = 0; const off = api.subscribe(() => updates++);
api.set({ enabled: true, minutes: 480, northOffset: 23 }); assert.equal(api.get().minutes, 480); assert.equal(api.get().azimuth, 120); assert.equal(api.get().northOffset, 23); assert.equal(saved.get('hope.sun.northOffset'), '0','legacy alignment remains unused');assert.equal(root.hopeGeoReference.get().northOffset,23);
api.set({ minutes: -20, northOffset: 500 }); assert.equal(api.get().minutes, 0); assert.equal(api.get().northOffset, -180);
const prior = api.get(); api.set({ date: 'invalid' }); assert.equal(api.get(), prior, 'bad input preserves previous good state');
api.set({ minutes: 720 }); api.play(15); assert.equal(frames.size, 1); assert(api.get().playing);
function tick(t) { const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(t)); }
tick(1000); const before = api.get().minutes; tick(1100); assert.equal(api.get().minutes, before, 'no solar updates faster than 250 ms'); tick(1250); assert.equal(api.get().minutes, before + 3.75);
api.set({ enabled: false }); assert.equal(api.get().playing, false); assert.equal(frames.size, 0, 'disabled module owns no animation frame');
api.play(); assert.equal(frames.size, 1); doc.hidden = true; for (const fn of doc.listeners.visibilitychange) fn(); assert.equal(api.get().playing, false); assert.equal(frames.size, 0);
doc.hidden = false; api.set({ minutes: 1079 }); api.play(60); tick(2000); tick(2250); assert.equal(api.get().minutes, 1080); assert.equal(api.get().playing, false); assert.equal(frames.size, 0, 'day completes cleanly');
api.open(); assert.equal(ids.get('hopeSunPanel').hidden, false); api.play(); api.close(); assert.equal(frames.size, 0, 'closing controls pauses hidden playback');
for (const existing of [rain, light]) { api.open(); api.play(); existing.click(); assert.equal(frames.size, 0, 'existing simulation controls pause solar playback'); assert.equal(ids.get('hopeSunPanel').hidden, true); }
api.open(); api.play(); main.className = 'comparing'; observations.forEach(o => o.fn()); assert.equal(frames.size, 0, 'photo review pauses solar playback'); assert.equal(ids.get('hopeSunPanel').hidden, true); main.className = '';
api.set({ northOffset: 37 }); api.reset(); assert.equal(api.get().northOffset, 37, 'reset preserves current remembered north alignment');
root.hopeGeoReference.setNorthOffset(69);assert.equal(api.get().northOffset,69,'other simulations share manual fine tuning');assert.equal(ids.get('hopeSunNorth').value,69);
api.play(); const date = ids.get('hopeSunDate'); date.value = '2027-01-31'; date.listeners.change.forEach(fn => fn({ target: date })); assert.equal(api.get().date, '2027-01-31', 'UI date value survives pause/render synchronization');
api.play(); date.value = ''; date.listeners.change.forEach(fn => fn({ target: date })); assert.equal(api.get().playing, false, 'invalid UI date must still publish the paused state'); assert.equal(frames.size, 0); assert.equal(ids.get('hopeSunError').hidden, false, 'invalid date displays validation message');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
assert.match(html, /data-hope-src="assets\/hope-sun-simulation-v140\.js\?rev=sun-rain-20261206"/);
assert.match(html, /src="assets\/hope-solar-math\.js\?rev=sun-rain-20261206"/);
for (const lang of ['de', 'es', 'fr']) assert(html.includes('assets/hope-' + lang + '.js?rev=field-simulation-61'));
api.set({ date: '2026-12-06', minutes: 480, enabled: true });
const morning = parseFloat(ids.get('hopeSunShadowLength').textContent);
assert(morning > 0); assert.equal(ids.get('hopeSunShadowBearing').textContent, '300°');
const noon = ids.get('hopeSunNoon');
ids.get('hopeSunPanel').listeners.click.forEach(fn => fn({target:noon}));
assert.equal(api.get().minutes,725); assert(parseFloat(ids.get('hopeSunShadowLength').textContent) < morning);
api.set({minutes:0}); assert.equal(ids.get('hopeSunShadowLength').textContent, 'Sun below horizon'); assert.equal(ids.get('hopeSunShadowPointer').hidden,true);
assert(updates > 5); off(); assert(invalidations > 5); api.destroy(); assert.equal(frames.size, 0); assert.equal(ids.get('hopeSunPanel').removed, true); assert.equal(api.get().enabled, false);
console.log('PASS: solar state, time controls, immutable snapshots, throttled day playback, disable/close/hidden cleanup and destroy. DOM mock; no GPU assertion.');
