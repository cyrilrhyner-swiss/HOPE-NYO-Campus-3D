const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const preview = html.match(/<section id="hopeOpeningPreview"[\s\S]*?<script>([\s\S]*?)<\/script>/)[1];

function fixture(search = '', viewport = 390, savedLanguage, saveData = false) {
  const listeners = new WeakMap();
  const node = (props = {}) => ({
    ...props,
    attrs: {},
    setAttribute(key, value) { this.attrs[key] = value; },
    addEventListener(type, callback) { listeners.set(this, {type, callback}); }
  });
  const image = node(), figure = node({dataset: {}, querySelector: () => image});
  const buttons = ['existing', 'hope'].map(view => node({dataset: {view}, focus(){this.focused=true;}}));
  const group = node({querySelectorAll: () => buttons}), project = node();
  const section = node({
    hidden: true, contains: element => buttons.includes(element),
    querySelector: selector => ({figure, '[role="group"]': group, a: project})[selector]
  });
  const elements = {hopeOpeningPreview: section, hopeOpeningTitle: node(), hopeOpeningLocation: node(),
    hopeOpeningCapacity: node(), hopeOpeningLoading: node()};
  const classes = new Set(), marks = [], prefetches = [];
  let slowStatus;
  const window = {
    // Browsers expose an element with an ID through a named window property.
    hopeOpeningPreview: section,
    location: new URL('https://campus.test/' + search),
    matchMedia: () => ({matches: viewport <= 700}),
    navigator: {connection: {saveData}},
    localStorage: {getItem: key => key === 'hope3d.language' ? savedLanguage : null},
    document: {
      body: {classList: {add: name => classes.add(name), remove: name => classes.delete(name)}},
      activeElement: buttons[1],
      getElementById: id => elements[id],
      querySelector: query => buttons.find(button => query.includes(button.dataset.view))
    },
    performance: {mark: label => marks.push(label)},
    setTimeout(callback) { slowStatus = callback; return 1; },
    clearTimeout() { slowStatus = undefined; }
  };
  class Image { set src(value) { prefetches.push(value); } }
  vm.runInNewContext(preview, {window, URLSearchParams, Image});
  return {window, section, image, buttons, figure, project, elements, classes, marks, prefetches,
    fire: node => listeners.get(node).callback(), slow: () => slowStatus?.()};
}

test('mobile comparison works before the model and keeps the most recent choice', () => {
  const f = fixture('?lang=fr&utm_source=mail', 390, 'de');
  const opening = f.window.hopeMobileOpeningState;
  assert.equal(f.section.hidden, false);
  assert.equal(f.section.lang, 'fr');
  assert.equal(f.project.href, 'project.html?lang=fr');
  assert.equal(opening.selection, null);
  assert.match(f.image.src, /preview-today\.webp$/);
  f.fire(f.image);
  assert.deepEqual(f.marks, ['hope-opening-preview']);
  assert.match(f.prefetches[0], /preview-extension\.webp$/);
  f.fire(f.buttons[1]);
  assert.equal(opening.selection, 'hope');
  assert.equal(f.figure.dataset.view, 'hope');
  assert.equal(f.buttons[1].attrs['aria-pressed'], 'true');
  assert.match(f.image.src, /preview-extension\.webp$/);
  const choices = [];
  opening.onChoose = choice => choices.push(choice);
  f.fire(f.buttons[0]);
  f.fire(f.buttons[1]);
  assert.deepEqual(choices, ['existing', 'hope']);
  f.slow();
  assert.match(f.elements.hopeOpeningLoading.textContent, /plus de temps/);
  opening.finish();
  assert.equal(f.section.hidden, true);
  assert.equal(f.window.hopeMobileOpeningState, null);
  assert.equal(f.classes.size, 0);
  assert.equal(f.buttons[1].focused, true);
});

test('the preview respects data saving and leaves desktop and direct links to the viewer', () => {
  const f = fixture('?lang=invalid', 390, 'es', true);
  f.fire(f.image);
  assert.equal(f.section.lang, 'es');
  assert.deepEqual(f.prefetches, []);
  for (const skipped of [fixture('', 1024), fixture('?view=extension'), fixture('?align=example'), fixture('#hope=shared')]) {
    assert.equal(skipped.section.hidden, true);
    assert.equal(skipped.window.hopeOpeningPreview, skipped.section);
    assert.equal(skipped.window.hopeMobileOpeningState, undefined);
  }
});
