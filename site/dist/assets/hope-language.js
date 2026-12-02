/* Shared presentation language for the campus, its tour and the project overview. */
(() => {
  'use strict';
  const storageKey = 'hope3d.language';
  const languageNames = {de: 'Deutsch', en: 'English', fr: 'Français', es: 'Español'};
  const languages = Object.keys(languageNames);
  const groupLabels = {de: 'Sprache wählen', en: 'Choose language', fr: 'Choisir la langue', es: 'Elegir idioma'};
  const loadErrors = {
    de: 'Deutsch konnte nicht geladen werden. Bitte erneut wählen.',
    fr: 'Impossible de charger le français. Veuillez sélectionner FR pour réessayer.',
    es: 'No se pudo cargar el español. Vuelve a seleccionar ES para reintentarlo.'
  };
  const attributes = ['aria-label', 'aria-description', 'aria-valuetext', 'title', 'alt', 'placeholder', 'data-compact-label'];
  const ignoreSelector = 'script,style,noscript,template,[contenteditable="true"],[translate="no"]';
  const catalogRequests = new Map();
  const listeners = new Set();
  const originals = new WeakMap();
  const groups = new Set();
  let active = 'en';
  let selection = 0;
  let errorLanguage;
  let entries;
  let templates;
  let observer;
  let initialized = false;

  function initialLanguage() {
    const requested = new URLSearchParams(location.search).get('lang');
    if (languages.includes(requested)) return requested;
    try { const saved = localStorage.getItem(storageKey); return languages.includes(saved) ? saved : 'en'; }
    catch { return 'en'; }
  }

  function compileCatalog(base, language) {
    const extra = window.hopePageLabels?.[language];
    const source = extra ? {...base, ...extra} : base;
    const all = [], textOnly = [];
    for (const [key, value] of Object.entries(source)) {
      if (!/\{\w+\}/.test(key)) continue;
      const names = [];
      const expression = key.split(/(\{\w+\})/).map(part => {
        if (/^\{\w+\}$/.test(part)) {
          names.push(part);
          // The optional visit includes a translated context after the stop count.
          return part === '{context}' ? '(.+)' : "([+−-]?\\d+(?:[.,’']\\d+)*)";
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      const pattern = {test: new RegExp('^' + expression + '$'), names, value};
      all.push(pattern);
      if (names.every(name => name === '{context}')) textOnly.push(pattern);
    }
    return {entries: source, templates: {all, textOnly}};
  }
  function catalog(language) {
    if (catalogRequests.has(language)) return catalogRequests.get(language);
    const property = {de: 'hopeGermanLabels', fr: 'hopeFrenchLabels', es: 'hopeSpanishLabels'}[language];
    const request = new Promise((resolve, reject) => {
      if (window[property]) { resolve(compileCatalog(window[property], language)); return; }
      const group = language === 'de' ? 'language' : 'language-' + language;
      const marker = document.querySelector('script[data-hope-group="' + group + '"]');
      const script = document.createElement('script');
      script.src = marker?.getAttribute('data-hope-offline-src') || marker?.getAttribute('data-hope-src') || 'assets/hope-' + language + '.js?rev=text-fit-1';
      script.dataset.hopeLoaded = 'true';
      script.onload = () => {
        if (window[property]) { resolve(compileCatalog(window[property], language)); return; }
        script.remove();
        reject(new Error('Missing language catalog'));
      };
      script.onerror = () => { script.remove(); reject(new Error('Language catalog unavailable')); };
      document.head.append(script);
    }).catch(error => { catalogRequests.delete(language); throw error; });
    catalogRequests.set(language, request);
    return request;
  }

  const normalize = value => value.trim().replace(/\s+/g, ' ');
  function lookup(key) {
    if (Object.hasOwn(entries, key)) return entries[key];
    const patterns = /\d/.test(key) ? templates.all : templates.textOnly;
    for (const {test, names, value} of patterns) {
      const match = test.exec(key);
      if (match) return value.replace(/\{\w+\}/g, name => {
        const part = match[names.indexOf(name) + 1];
        return name === '{context}' ? translate(part) : localizeReading(part);
      });
    }
    return key;
  }
  // The model emits English numeric fields, sometimes with Swiss thousands
  // groups. Keep signs, leading zeros and precision; never reformat identifiers.
  function localizeReading(value) {
    if (active === 'en') return value;
    const grouping = active === 'de' ? '’' : ' ';
    const decimal = active === 'de' ? '.' : ',';
    return value.replace(/[,’'](?=\d{3}(?:[,’']|\.|$))/g, grouping).replace('.', decimal);
  }
  function translate(value) {
    if (!value || !entries) return value;
    const key = normalize(value);
    let result = lookup(key);
    if (result === key) {
      // Captions can carry a photo index, an icon or saved-camera markers.
      const parts = key.match(/^((?:[\d]+[.·]\s*|[\d]+\s+·\s+|[←↻▷♙✈⇩⟲▦☷⊙◫⌁⚙☀💧◎🚪⇄■]\s*)?)(.+?)(\s*[✓•↗↓↑→]+)?$/u);
      if (parts) {
        const [, prefix, words, suffix] = parts;
        const detail = lookup(words);
        if (detail !== words) result = prefix + detail + (suffix || '');
      }
    }
    if (result === key && key.includes(' · ')) {
      result = key.split(' · ').map(translate).join(' · ');
    }
    if (result === key && /[.!?] [A-Z]/.test(key)) {
      // Some panels combine two independently generated status sentences.
      result = key.split(/(?<=[.!?]) (?=[A-Z])/).map(translate).join(' ');
    }
    if (result === key) {
      const reading = key.match(/^([+−-]?\d+(?:[,'’]\d{3})*(?:\.\d+)?)(\s*(?:m[²³]?|mm|cm|s|min|h|L|kW|kWh|ppm|%|°|×))?$/);
      if (reading && (reading[2] || /[,’']/.test(reading[1]))) result = localizeReading(reading[1]) + (reading[2] || '');
    }
    return result === key ? value : value.replace(/\S[\s\S]*\S|\S/, () => result);
  }

  function renderValue(node, field, current) {
    let record = originals.get(node);
    const previous = record?.get(field);
    const source = previous && previous.rendered === current ? previous.source : current;
    const rendered = translate(source);
    if (source === rendered) record?.delete(field);
    else {
      if (!record) { record = new Map(); originals.set(node, record); }
      record.set(field, {source, rendered});
    }
    if (current === rendered) return;
    if (field === 'text') node.data = rendered;
    else node.setAttribute(field, rendered);
  }
  // Legacy controls sometimes use their English label as a playback state.
  function sourceText(node) {
    if (node.nodeType === 3) {
      const original = originals.get(node)?.get('text');
      return original?.rendered === node.data ? original.source : node.data;
    }
    return Array.from(node.childNodes, sourceText).join('');
  }
  function excluded(node) {
    const element = node.nodeType === 1 ? node : node.parentElement;
    return element?.closest(ignoreSelector) || (node.nodeType === 3 && element?.closest('textarea'));
  }
  function visit(node) {
    if (node.nodeType === 3) {
      if (node.data.trim()) renderValue(node, 'text', node.data);
      return;
    }
    if (node.nodeType !== 1 || node.matches(ignoreSelector)) return;
    if (node.localName === 'a' && node.hasAttribute('data-hope-language-link')) {
      const href = linkForLanguage(node.href);
      if (href !== node.href) node.href = href;
    }
    if (node.localName === 'a' && node.hasAttribute('data-hope-donation-link')) updateDonationLink(node);
    for (const attr of attributes) {
      if (node.hasAttribute(attr)) renderValue(node, attr, node.getAttribute(attr));
    }
    // Textarea content is visitor input; only its label and placeholder are localized.
    if (node.localName === 'textarea') return;
    // A native option without a value derives it from its text.
    if (entries && node.localName === 'option' && !node.hasAttribute('value') && translate(node.text) !== node.text) {
      node.value = node.text;
    }
    for (const child of node.childNodes) visit(child);
  }
  function observe() {
    observer = new MutationObserver(mutations => {
      const added = new Set();
      for (const m of mutations) {
        if (m.type === 'childList') {
          for (const n of m.addedNodes) if (n.isConnected && !excluded(n)) added.add(n);
        } else if (m.target.isConnected && !excluded(m.target)) {
          if (m.type === 'characterData') visit(m.target);
          else if (m.target.hasAttribute(m.attributeName)) renderValue(m.target, m.attributeName, m.target.getAttribute(m.attributeName));
        }
      }
      for (const n of added) {
        let parent = n.parentNode;
        while (parent && !added.has(parent)) parent = parent.parentNode;
        if (!parent) visit(n);
      }
    });
    observer.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attributes});
  }
  function linkForLanguage(address) {
    const url = new URL(address, document.baseURI);
    url.searchParams.set('lang', active);
    return url.href;
  }
  function updateDonationLink(link) {
    const path = active === 'de' ? '' : active + '/';
    const href = 'https://www.hopeducation.org/' + path + '#spenden';
    if (link.href !== href) link.href = href;
  }
  function updateGroups() {
    for (const group of groups) {
      group.setAttribute('aria-label', groupLabels[active]);
      for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.lang === active));
      const select = group.querySelector('select');
      select.setAttribute('aria-label', groupLabels[active]);
      select.value = active;
      group.querySelector('.hope-language-code').textContent = active.toUpperCase();
      const status = group.querySelector('[role=status]');
      status.lang = errorLanguage || active;
      status.textContent = loadErrors[errorLanguage] || '';
    }
  }
  async function choose(language, remember = true) {
    if (!languages.includes(language)) return;
    const request = ++selection;
    errorLanguage = undefined;
    updateGroups();
    let selectedCatalog;
    if (language === 'en' && window.hopePageLabels?.en) selectedCatalog = compileCatalog({}, 'en');
    if (language !== 'en') {
      try { selectedCatalog = await catalog(language); }
      catch {
        if (selection === request) {
          errorLanguage = language;
          updateGroups();
        }
        return;
      }
    }
    if (selection !== request) return;
    const changed = active !== language;
    if (changed || !initialized) {
      initialized = true;
      observer?.disconnect();
      active = language;
      entries = selectedCatalog?.entries;
      templates = selectedCatalog?.templates;
      document.documentElement.lang = language === 'de' ? 'de-CH' : language;
      if (changed || entries) {
        visit(document.body);
        const title = document.querySelector('title');
        if (title) visit(title);
      }
      if (entries) observe();
    }
    updateGroups();
    for (const link of document.querySelectorAll('a[data-hope-language-link]')) {
      const href = linkForLanguage(link.href);
      if (href !== link.href) link.href = href;
    }
    for (const link of document.querySelectorAll('a[data-hope-donation-link]')) updateDonationLink(link);
    if (remember) {
      try { localStorage.setItem(storageKey, language); } catch {}
      try {
        history.replaceState(history.state, '', linkForLanguage(location.href));
      } catch {}
    }
    if (changed) for (const fn of listeners) fn(active);
  }
  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
  function mount(parent, before = null) {
    if (!parent || parent.querySelector(':scope > .hope-languages')) return;
    const group = document.createElement('div');
    group.className = 'hope-languages';
    group.setAttribute('role', 'group');
    group.setAttribute('translate', 'no');
    const compact = document.createElement('div');
    compact.className = 'hope-language-compact';
    const code = document.createElement('span');
    code.className = 'hope-language-code';
    code.setAttribute('aria-hidden', 'true');
    const select = document.createElement('select');
    select.addEventListener('change', () => choose(select.value));
    for (const lang of languages) {
      const option = document.createElement('option');
      option.value = lang;
      option.lang = lang;
      option.textContent = languageNames[lang];
      select.append(option);
      const b = document.createElement('button');
      b.type = 'button';
      b.lang = lang;
      b.dataset.lang = lang;
      b.textContent = lang.toUpperCase();
      b.title = languageNames[lang];
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', event => { event.stopPropagation(); choose(lang); });
      group.append(b);
    }
    compact.append(code, select);
    group.append(compact);
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    group.append(status);
    parent.insertBefore(group, before);
    groups.add(group);
    updateGroups();
  }
  window.hopeLanguage = {mount, choose, get:() => active, sourceText, translate, subscribe, linkForLanguage};
  const projectActions = document.querySelector('main.page header.top .actions');
  if (projectActions) mount(projectActions, projectActions.firstChild);
  const pageMenu = document.querySelector('[data-hope-language-menu]');
  if (pageMenu) mount(pageMenu);
  choose(initialLanguage(), false);
})();
