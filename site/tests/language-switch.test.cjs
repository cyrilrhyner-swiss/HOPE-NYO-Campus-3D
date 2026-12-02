const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '../dist');
const code = fs.readFileSync(path.join(root, 'assets/hope-language.js'), 'utf8');
const nextTurn = () => new Promise(resolve => setImmediate(resolve));

// Keep loads pending until explicitly completed. This exercises ordering without
// a server, a real network or a timing dependency on an animation frame.
function fixture(query = '', saved = '', pageLabels = undefined) {
  class Element {
    constructor(tag) { this.localName = tag; this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.dataset = {}; this.events = {}; }
    append(...nodes) { this.childNodes.push(...nodes); }
    insertBefore(node) { this.childNodes.unshift(node); }
    setAttribute(name, value) { this.attrs[name] = String(value); }
    hasAttribute(name) { return Object.hasOwn(this.attrs, name); }
    getAttribute(name) { return this.attrs[name] ?? null; }
    addEventListener(name, fn) { this.events[name] = fn; }
    matches(selector) {
      if (selector === 'a[data-hope-language-link]') return this.localName === 'a' && this.hasAttribute('data-hope-language-link');
      return this.attrs.translate === 'no';
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
    querySelectorAll(selector) {
      return this.childNodes.flatMap(n => {
        if (n.nodeType !== 1) return [];
        const match = selector === n.localName ||
          (selector === '.hope-language-code' && n.className === 'hope-language-code') ||
          (selector === ':scope > .hope-languages' && n.className === 'hope-languages') ||
          (selector === '[role=status]' && n.attrs.role === 'status');
        return [...(match ? [n] : []), ...n.querySelectorAll(selector)];
      });
    }
    remove() {}
  }
  const location = new URL('https://example.test/campus/' + query);
  const document = {
    documentElement: new Element('html'), body: new Element('body'), head: new Element('head'), baseURI: location.href,
    createElement: tag => new Element(tag),
    querySelector: selector => {
      const group = selector.match(/^script\[data-hope-group="(language(?:-es|-fr)?)"\]$/)?.[1];
      return group ? markers.find(marker => marker.getAttribute('data-hope-group') === group) : null;
    },
    querySelectorAll: selector => {
      if (selector.startsWith('script')) return markers;
      if (selector === 'a[data-hope-language-link]') return [link];
      if (selector === 'a[data-hope-donation-link]') return [donation];
      return [];
    }
  };
  const markers = ['de', 'fr', 'es'].map(lang => {
    const marker = new Element('script');
    marker.setAttribute('data-hope-group', lang === 'de' ? 'language' : 'language-' + lang);
    marker.setAttribute('data-hope-src', 'assets/hope-' + lang + '.js?rev=123');
    if (lang === 'fr') marker.setAttribute('data-hope-offline-src', 'data:text/javascript;base64,ZmFrZQ==');
    return marker;
  });
  const text = {nodeType: 3, data: 'Walk'};
  const link = new Element('a');
  link.href = 'https://example.test/project.html?align=ref#photo';
  link.setAttribute('data-hope-language-link', '');
  const donation = new Element('a');
  donation.href = 'https://www.hopeducation.org/en/#spenden';
  donation.setAttribute('data-hope-donation-link', '');
  document.body.append(text, link, donation);
  const window = {hopePageLabels: pageLabels, dispatchEvent() {}};
  const history = {replaceState: (_state, _title, url) => { location.href = url; }};
  const store = {getItem: () => saved, setItem: (_key, value) => { saved = value; }};
  const context = {window, document, URL, URLSearchParams, history, localStorage: store, location,
    CustomEvent: class {}, MutationObserver: class {observe() {} disconnect() {}}};
  vm.runInNewContext(code, context);
  const api = window.hopeLanguage;
  const groupHost = new Element('div');
  api.mount(groupHost);
  const group = groupHost.childNodes[0];
  const lastScript = () => document.head.childNodes.at(-1);
  const succeed = (lang, script = lastScript()) => {
    vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/hope-' + lang + '.js'), 'utf8'), context);
    script.onload();
  };
  return {api, lastScript, succeed, text, document, link, donation, location, group, saved: () => saved};
}

test('official donation links follow all four languages and keep the donation anchor', async () => {
  const f = fixture();
  for (const [language, path] of [['de', '/'], ['fr', '/fr/'], ['es', '/es/'], ['en', '/en/']]) {
    const choose = f.api.choose(language);
    if (language !== 'en') f.succeed(language);
    await choose;
    assert.equal(f.donation.href, 'https://www.hopeducation.org' + path + '#spenden');
  }
});

test('language links take precedence, use versioned or embedded catalogs and preserve camera state', async () => {
  const f = fixture('?align=abc&lang=es#camera', 'de');
  assert.match(f.lastScript().src, /hope-es\.js\?rev=123$/);
  f.succeed('es');
  await nextTurn();
  assert.equal(f.api.get(), 'es');
  assert.equal(f.document.documentElement.lang, 'es');
  assert.notEqual(f.text.data, 'Walk');
  assert.equal(f.api.sourceText(f.text), 'Walk');
  assert.equal(f.location.hash, '#camera');
  const p = f.api.choose('fr');
  assert.match(f.lastScript().src, /^data:/);
  f.succeed('fr');
  await p;
  assert.equal(f.text.data, f.api.translate('Walk'));
  assert.equal(f.saved(), 'fr');
  assert.equal(f.link.href, 'https://example.test/project.html?align=ref&lang=fr#photo');
  assert.equal(f.location.href, 'https://example.test/campus/?align=abc&lang=fr#camera');
  assert.deepEqual(f.group.querySelectorAll('button').map(b => b.dataset.lang), ['de', 'en', 'fr', 'es']);
  assert.equal(f.group.querySelector('select').value, 'fr');
  await f.api.choose('en');
  assert.equal(f.text.data, 'Walk');
  assert.equal(f.group.querySelector('[role=status]').textContent, '');
});

test('latest request wins even when older loads finish last; failed loads leave an actionable retry', async () => {
  const f = fixture();
  const first = f.api.choose('fr'), french = f.lastScript();
  const second = f.api.choose('es'), spanish = f.lastScript();
  f.succeed('es', spanish);
  await second;
  f.succeed('fr', french);
  await first;
  assert.equal(f.api.get(), 'es');
  const stale = f.api.choose('de');
  const german = f.lastScript();
  await f.api.choose('en');
  german.onerror();
  await stale;
  assert.equal(f.group.querySelector('[role=status]').textContent, '');
  const retry = f.api.choose('de');
  assert.notEqual(f.lastScript(), german);
  f.lastScript().onerror();
  await retry;
  assert.equal(f.api.get(), 'en');
  assert.match(f.group.querySelector('[role=status]').textContent, /Deutsch/);
  const done = f.api.choose('de');
  f.succeed('de');
  await done;
  assert.equal(f.api.get(), 'de');
  assert.equal(f.group.querySelector('[role=status]').textContent, '');
});

test('saved supported language works with unavailable or invalid URL tags', async () => {
  const f = fixture('?lang=xx', 'fr');
  f.succeed('fr');
  await nextTurn();
  assert.equal(f.api.get(), 'fr');
  assert.equal(f.api.linkForLanguage('project.html'), 'https://example.test/campus/project.html?lang=fr');
  assert.equal(f.api.translate('  Walk  '), '  ' + f.api.translate('Walk') + '  ');
  const original = 'Assumed flow 120 m³/h · 2 L/s/person';
  const translated = f.api.translate(original);
  assert.notEqual(translated, original);
  assert.match(translated, /120/);
  assert.match(translated, /2 L/);
});

test('the tour context and language-change subscription survive repeated switches', async () => {
  const f = fixture();
  const reported = [];
  const unsubscribe = f.api.subscribe(lang => reported.push(lang));
  const ready = f.api.choose('es');
  f.succeed('es');
  await ready;
  const context = f.api.translate('Walk');
  assert.equal(f.api.translate('Stop 2 of 6 · Walk'), 'Parada 2 de 6 · ' + context);
  await f.api.choose('es');
  unsubscribe();
  await f.api.choose('en');
  assert.deepEqual(reported, ['es']);
  assert.equal(f.api.translate('Stop 2 of 6 · Walk'), 'Stop 2 of 6 · Walk');
});


test('translates text-only photo templates and measurement decimals without changing reference IDs', async () => {
  const f = fixture('?lang=fr');
  f.succeed('fr');
  await nextTurn();
  assert.equal(f.api.translate('Current photo: School kitchen'), 'Photo actuelle : ' + f.api.translate('School kitchen'));
  assert.equal(f.api.translate('0.50 m'), '0,50 m');
  assert.equal(f.api.translate('1,890 ppm'), '1 890 ppm');
  assert.equal(f.api.translate('1,890'), '1 890');
  assert.equal(f.api.translate('RT-03.5'), 'RT-03.5');
  assert.equal(f.api.translate('Measure 0.75 m').includes('0,75'), true);
  const progress = f.api.translate('0.5 s · 12/50 at assembly point · 2 waiting inside');
  assert.equal(progress.includes('0,5 s'), true);
  assert.equal(progress.includes('assembly point') || progress.includes('waiting inside'), false);
  assert.match(progress, /12\/50/);
  await f.api.choose('en');
  assert.equal(f.api.translate('0.50 m'), '0.50 m');
});

test('secondary pages can supply terminology for each language, including the initial English view', async () => {
  const custom = {en: {Walk:'Explore on foot'}, fr: {Walk:'Se déplacer à pied'}};
  const f = fixture('', '', custom);
  assert.equal(f.text.data, 'Explore on foot');
  const french = f.api.choose('fr');
  f.succeed('fr');
  await french;
  assert.equal(f.text.data, 'Se déplacer à pied');
  const spanish = f.api.choose('es');
  f.succeed('es');
  await spanish;
  assert.equal(f.text.data, f.api.translate('Walk'));
  assert.equal(f.api.sourceText(f.text), 'Walk');
  await f.api.choose('en');
  assert.equal(f.text.data, 'Explore on foot');
});
