const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
// Small DOM fixture: tests exercise the actual module's handlers and links.
// Browser QA checks the responsive layout and native pointer propagation.
class Node {
  constructor(tag = 'div') { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.dataset = {}; this.classes = new Set(); this.classList = { contains: c => this.classes.has(c), add: c => this.classes.add(c), remove: c => this.classes.delete(c) }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  appendChild(n) { this.children.push(n); n.parent = this; return n; }
  append(...nodes) { nodes.forEach(n => this.appendChild(n)); }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  addEventListener(type, cb) { (this.listeners[type] ||= []).push(cb); }
  emit(type, event = {}) { for (const cb of this.listeners[type] || []) cb(event); }
  focus() { this.focused = true; }
  set innerHTML(value) {
    this.children = [];
    for (const [tag, cls] of [['button', 'hope-building-close'], ['p', 'hope-building-status'], ['h2', ''], ['p', 'hope-building-purpose'], ['button', 'hope-building-photos'], ['dl', ''], ['div', 'hope-building-drawings']]) {
      const n = new Node(tag); if (cls) n.classes.add(cls); this.appendChild(n);
    }
  }
  querySelector(q) { return this.children.find(n => q[0] === '.' ? n.classes.has(q.slice(1)) : n.tagName === q) || null; }
}
const main = new Node(), body = new Node(), oldInfo = new Node(), trigger = new Node('button');
const doc = new Node(), win = new Node();
Object.assign(doc, { body, activeElement: trigger, getElementById: id => id === 'main' ? main : id === 'v50ObjectInfo' ? oldInfo : null, createElement: tag => new Node(tag) });
const observers = [];
const context = { window: win, document: doc, MutationObserver: class { constructor(cb) { observers.push(cb); } observe() {} }, console };
win.HOPEGuidedVisit = { get: () => ({ active: false }) };
win.location = {protocol: 'https:'};
vm.createContext(context);
const run = file => vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/assets/', file), 'utf8'), context);
run('hope-document-catalog-v134.js'); run('hope-building-info-v140.js');
const api = win.HOPEBuildingInfo, card = main.children[0];
assert(api && card.hidden, 'Card is closed until a building is selected');
for (const [id, expected] of [
  ['EX-Awall', 'blockA'], ['V56-A-END-INFILL-LOW', 'blockA'], ['EX-B-PULT-MAIN', 'blockB'],
  ['R28-KITCHEN-WALL-EAST', 'kitchenForest'], ['R28-STORAGE-WALL-LOW', 'kitchen'],
  ['EX-toilet-garden-V18-ACCESS-LID-1', 'gardenToilet'], ['R28-T01-WALL-D78', 'toilets'],
  ['V33-PLAN-B-R37-SLOPED-WALL-0', 'proposal'], ['V33-PLAN-B-R28-FLOOR', 'proposal'],
  ['V46-STREET-ENTRANCE-CONCRETE-PIERS', 'entrance']
]) assert.equal(api.keyForHit({ object: id }), expected, id + ' has the correct building');
for (const id of ['ground-base', 'TD-PITCH-GOAL', 'FOREST-DENSITY-09', 'RT02-TANK', 'unknown']) assert.equal(api.keyForHit({ object: id, pos: [55, 1, 25] }), null, 'Nearby non-building objects are not attributed to a building');
assert.equal(api.keyForHit(null), null);
assert.equal(api.show('proposal'), true);
assert.equal(card.hidden, false); assert.equal(oldInfo.hidden, true, 'Old verbose card is suppressed');
const support = card.children.find(n => n.className === 'hope-building-support');
const donate = card.children.find(n => n.className === 'hope-building-donate');
const field = card.children.find(n => n.className === 'hope-building-field');
assert.equal(support.hidden, false);
assert.equal(donate.hidden, false);
assert.equal(field.hidden, true);
assert.equal(donate.href, 'https://www.hopeducation.org/en/#spenden');
assert(Object.hasOwn(donate.attrs, 'data-hope-donation-link'));
let enterSupport;
let enterPhotos, selectedPhoto;
win.hopeProgressiveLoading = {
  openExpansion(allow) { enterSupport = allow; },
  requestAction(label, action, scope) { assert.equal(scope, 'photos'); enterPhotos = action; }
};
win.hopePhotoReview = {selectPlacePhoto(key, opener) { selectedPhoto = {key, opener}; }};
const photos = card.querySelector('.hope-building-photos');
assert(photos.hidden, 'The unbuilt classrooms have no original-photo shortcut');
support.emit('click'); assert(enterSupport()); assert(card.hidden);
api.show('proposal'); support.emit('click'); api.show('blockB');
assert.equal(support.hidden,true); assert.equal(enterSupport(),false,'Another building supersedes the pending support request');
assert.equal(donate.hidden,true);
api.show('proposal');
const plan = api.getData('proposal');
assert.equal(plan.facts.find(([label]) => label === 'Plan size')[1], '20.95 × 8.75 m');
assert.equal(plan.facts.find(([label]) => label === 'Planned places')[1], '138 · 46 per classroom');
const links = card.querySelector('.hope-building-drawings').children;
assert.equal(links.length, 2); assert(links[0].href.endsWith('#page=13')); assert(links[1].href.endsWith('#page=15'));
const protectedPage = 'documents/source-omitted.html';
assert.equal(links[0].href, protectedPage + '#page=13');
assert.equal(links[1].href, protectedPage + '#page=15');
assert(fs.statSync(path.join(__dirname, '../dist', protectedPage)).isFile());
assert.equal(links[0].target, '_blank'); assert.equal(links[0].rel, 'noopener');
assert.equal(api.show('blockA'), true);
assert(!field.hidden);
assert.equal(field.href, 'arbeitsfortschritt.html#messkarte-vordach-block-a');
assert(!photos.hidden);
photos.emit('click'); enterPhotos();
assert.deepEqual(selectedPhoto, {key: 'oct26_a_overview', opener: trigger});
photos.emit('click'); api.show('blockB'); enterPhotos();
assert.equal(selectedPhoto.key, 'oct26_a_overview', 'A stale load never opens photos for a building the visitor has left');
assert.equal(field.hidden, true);
photos.emit('click'); enterPhotos();
assert.equal(selectedPhoto.key, 'oct26_b_overview');
assert.equal(api.show('blockA'), true);
assert(!api.getData('blockA').facts.some(([label]) => /size|places|capacity/i.test(label)), 'No invented existing-block measurements or pupil capacity');
assert.equal(card.querySelector('.hope-building-drawings').children[0].href, win.HOPEDocuments.sections.find(s => s.id === 'campus').href);
const copy = api.getData('blockA'); copy.title = 'Changed'; assert.equal(api.getData('blockA').title, 'Block A · Nursery', 'Curated information cannot be changed through returned data');
assert.equal(api.show('tree'), false); assert(card.hidden, 'Unsupported selection closes the previous building card');
api.show('kitchen'); card.querySelector('button').emit('click'); assert(card.hidden); assert(trigger.focused, 'Close returns focus to the original control');
api.show('toilets'); let prevented = false, stopped = false;
card.emit('keydown', { key: 'Escape', preventDefault: () => prevented = true, stopPropagation: () => stopped = true });
assert(card.hidden && prevented && stopped, 'Escape closes only this card and does not move the camera');
const pin = { dataset: { key: 'kitchenForest' } };
doc.emit('click', { target: { closest: q => q === '.pin' ? pin : null } });
assert.equal(api.get().key, 'kitchenForest', 'A real delegated building-label click opens its card');
photos.emit('click'); enterPhotos();
assert.deepEqual(selectedPhoto, {key: 'wa27_0021', opener: pin});
doc.emit('change', { target: { id: 'hopeNavigationMode' } }); assert(card.hidden, 'Navigation changes clear the card');
api.show('proposal'); doc.emit('click', { target: { closest: q => q.includes('#hopeSimpleHeader') ? {} : null } }); assert(card.hidden, 'Project and menu controls clear stale information');
api.show('proposal'); body.classList.add('simExperienceOpen'); observers.forEach(fn => fn()); assert(card.hidden, 'Starting a simulation clears the card');
assert.equal(api.show('proposal'), false, 'Simulation mode cannot reopen it'); body.classList.remove('simExperienceOpen');
api.show('proposal'); win.emit('hope:tour-change', { detail: { active: true } }); assert(card.hidden, 'Guided visit clears the card');
assert(api.show('entrance'));
assert(!field.hidden);
assert.equal(field.href, 'arbeitsfortschritt.html#messkarte-haupttor');
win.location.protocol = 'file:';
assert(api.show('entrance'));
assert(field.hidden, 'A portable copy does not offer a link to a separate page');
console.log('Building information: building matching, verified data, drawing links, click/close/focus and mode isolation pass.');
