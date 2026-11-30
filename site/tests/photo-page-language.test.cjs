const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const dist = path.resolve(__dirname, '../dist');
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const ledger = JSON.parse(read('../docs/qa/photo-positioning-audit-81.json')).photos.filter(row => row.active !== false);
const languages = {de:'hopeGermanLabels', es:'hopeSpanishLabels', fr:'hopeFrenchLabels'};
const baseURL = 'https://example.test/';

function field(markup, expression) {
  const match = markup.match(expression);
  assert.ok(match, 'Missing card field matching ' + expression);
  return match[1].replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
}

function photoPage(file, localScript, tag) {
  const html = read(file);
  const scripts = Array.from(html.matchAll(/<script\b[^>]*\bdefer\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g), match => match[1]);
  const localIndex = scripts.indexOf('assets/' + localScript);
  assert.ok(localIndex >= 0 && scripts.indexOf('assets/hope-language.js') > localIndex, file + ': page catalogue must load before the switcher');
  assert.match(html, /<html lang="en">/);
  assert.match(html, /data-hope-language-menu\b/);
  assert.match(html, /href="assets\/hope-language\.css(?:\?[^"]*)?"/);

  const links = Array.from(html.matchAll(/<a\b([^>]+)>/g), ([, attrs]) => {
    const href = field(attrs, /\bhref="([^"]+)"/);
    if (href.startsWith('#')) return null;
    assert.match(attrs, /\bdata-hope-language-link\b/, file + ': ' + href);
    return new URL(href, baseURL);
  }).filter(Boolean);

  const cards = Array.from(html.matchAll(new RegExp('<' + tag + ' id="([^"]+)"[^>]*>([\\s\\S]*?)</' + tag + '>', 'g')), ([, id, body]) => {
    const fields = [field(body, /<h3>(?:<a [^>]+>)?([^<]+)(?:<\/a>)?<\/h3>/)];
    if (tag === 'li') {
      fields.push(field(body, /<\/h3><p>([^<]+)<\/p>/));
      assert.equal(field(body, /<span class="ref" translate="no">([^<]+)/), id);
    } else {
      fields.push(field(body, /<dt>Align first<\/dt><dd>([^<]+)<\/dd>/));
      fields.push(field(body, /<dt>Then check<\/dt><dd>([^<]+)<\/dd>/));
    }
    assert.equal(field(body, /href="\.\/\?align=([^"]+)"/), id, 'Photo link for ' + id);
    return {id, fields};
  });
  return {file, scripts, links, cards};
}

// Use the shipped runtime and exactly the catalogues declared by the page. Standalone
// HTML uses the runtime’s default asset URL for the campus catalogue. Each test starts
// with a fresh URL and fresh model links, as on a direct visit to one language.
function loadPage(page) {
  const location = new URL(page.file, baseURL);
  const links = page.links.map(url => ({href:url.href}));
  const document = {
    baseURI:location.href, documentElement:{}, body:{nodeType:1, matches:()=>false, hasAttribute:()=>false, childNodes:[]},
    querySelector:()=>null,
    querySelectorAll:selector => selector === 'a[data-hope-language-link]' ? links : [],
    createElement:()=>({dataset:{}}),
    head:{append(script) {
      const src = new URL(script.src, baseURL).pathname.slice(1);
      assert.match(src, /^assets\/hope-(de|es|fr)\.js$/);
      vm.runInContext(read(src), context);
      script.onload();
    }}
  };
  const window = {dispatchEvent(){}};
  const context = vm.createContext({document, window, location, URL, URLSearchParams,
    CustomEvent:class {}, MutationObserver:class {observe(){} disconnect(){}}
  });
  for (const script of page.scripts) vm.runInContext(read(script), context);
  return {window, links, api:window.hopeLanguage};
}

const geometry = photoPage('photo-geometry.html', 'hope-photo-geometry-labels.js', 'li');
const alignment = photoPage('photo-abgleich.html', 'hope-photo-alignment-labels.js', 'article');

test('the two photo pages link every active and open camera view to its exact ledger ID', () => {
  for (const [page, records] of [[geometry, ledger], [alignment, ledger.filter(row => row.status !== 'good')]]) {
    assert.equal(page.cards.length, records.length);
    const ids = records.map(row => row.key).sort();
    assert.deepEqual(page.cards.map(card => card.id).sort(), ids);
    assert.deepEqual(page.links.map(url => url.searchParams.get('align')).filter(Boolean).sort(), ids);
  }
});

for (const page of [geometry, alignment]) {
  for (const [lang, catalogName] of Object.entries(languages)) {
    test(page.file + ' translates every card and preserves its links in ' + lang, async () => {
      const {api, window, links} = loadPage(page);
      await api.choose(lang, false);
      assert.equal(api.get(), lang);
      const catalogue = {...window[catalogName], ...window.hopePageLabels[lang]};
      for (const {id, fields} of page.cards) {
        for (const field of fields) {
          const expected = catalogue[field];
          assert.equal(typeof expected, 'string', id + ': missing entry for ' + field);
          assert.ok(expected.trim().length && expected !== field, id + ': blank or untranslated ' + field);
          assert.equal(api.translate(field), expected, id + ': ' + field);
        }
        const title = fields[0];
        assert.equal(api.translate('1. ' + title + ' ✓'), '1. ' + catalogue[title] + ' ✓', id + ': indexed or saved caption');
      }
      if (page === alignment) {
        assert.equal(api.translate('WA0015 · October'), 'WA0015 · ' + catalogue.October);
        assert.notEqual(api.translate('Compare all 78 photos'), 'Compare all 78 photos');
        assert.match(api.translate('Compare all 78 photos'), /78/);
      }
      for (const [index, link] of links.entries()) {
        const expected = new URL(page.links[index]);
        expected.searchParams.set('lang', lang);
        assert.equal(link.href, expected.href);
      }
    });
  }
}

test('the on-site list links each pending photo to its card and original thumbnail', async () => {
  const page = read('photo-abgleich.html');
  const open = ledger.filter(row => row.status !== 'good').map(row => row.key).sort();
  const list = page.match(/<ul class="field-list">([\s\S]*?)<\/ul>/)?.[1] || '';
  const links = Array.from(list.matchAll(/<a href="#([^"]+)"><img src="([^"]+)"/g));
  assert.deepEqual(links.map(match => match[1]).sort(), open);
  for (const [, key, src] of links) {
    assert.ok(fs.statSync(path.join(dist, src)).size < 20000, key + ': use the lightweight gallery image');
    assert.ok(read('photo-geometry.html').includes('<li id="' + key + '"><img src="' + src + '"'), key + ': must match the original gallery reference');
    const card = field(page, new RegExp('<article id="' + key + '"[\\s\\S]*?<img alt="" src="([^"]+)"'));
    assert.equal(src, card, key + ': field reference must match its camera card');
  }
  const instructions = Array.from(list.matchAll(/<p>([^<]+)<\/p>/g), match => match[1]);
  for (const language of Object.keys(languages)) {
    const {api} = loadPage(alignment);
    await api.choose(language, false);
    for (const sentence of instructions) assert.notEqual(api.translate(sentence), sentence);
  }
});
