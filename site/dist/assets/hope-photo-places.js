// Photographs are grouped by their main subject; the comparison key stays with each image.
(function () {
  'use strict';

  const copy = {
    en: {
      home: 'Photos by place', back: 'All places', views: ['view', 'views'],
      filters: 'Filters', month: 'Month', source: 'Source', tag: 'Subject', any: 'All',
      may: 'May 2026', october: 'October 2026', photos: 'Photo collection', whatsapp: 'WhatsApp · 27 October',
      video: 'Video still', reset: 'Clear filters', none: 'No photos match these filters.',
      alternate: 'Second view', collapse: 'Hide second view', tools: 'Model review',
      review: 'Photos to review', measurements: 'Measurements', archive: 'Archive'
    },
    de: {
      home: 'Fotos nach Ort', back: 'Alle Orte', views: ['Ansicht', 'Ansichten'],
      filters: 'Filter', month: 'Monat', source: 'Quelle', tag: 'Motiv', any: 'Alle',
      may: 'Mai 2026', october: 'Oktober 2026', photos: 'Fotosammlung', whatsapp: 'WhatsApp · 27. Oktober',
      video: 'Videostandbild', reset: 'Filter zurücksetzen', none: 'Für diese Filter gibt es keine Fotos.',
      alternate: 'Zweite Ansicht', collapse: 'Zweite Ansicht ausblenden', tools: 'Modellabgleich',
      review: 'Fotos zur Prüfung', measurements: 'Messbilder', archive: 'Archiv'
    },
    fr: {
      home: 'Photos par lieu', back: 'Tous les lieux', views: ['vue', 'vues'],
      filters: 'Filtres', month: 'Mois', source: 'Source', tag: 'Sujet', any: 'Tout',
      may: 'Mai 2026', october: 'Octobre 2026', photos: 'Collection de photos', whatsapp: 'WhatsApp · 27 octobre',
      video: 'Image vidéo', reset: 'Effacer les filtres', none: 'Aucune photo ne correspond à ces filtres.',
      alternate: 'Deuxième vue', collapse: 'Masquer la deuxième vue', tools: 'Vérification du modèle',
      review: 'Photos à vérifier', measurements: 'Relevés', archive: 'Archives'
    },
    es: {
      home: 'Fotos por lugar', back: 'Todos los lugares', views: ['vista', 'vistas'],
      filters: 'Filtros', month: 'Mes', source: 'Fuente', tag: 'Tema', any: 'Todos',
      may: 'Mayo de 2026', october: 'Octubre de 2026', photos: 'Colección de fotos', whatsapp: 'WhatsApp · 27 de octubre',
      video: 'Fotograma', reset: 'Borrar filtros', none: 'No hay fotos que coincidan con estos filtros.',
      alternate: 'Segunda vista', collapse: 'Ocultar segunda vista', tools: 'Revisión del modelo',
      review: 'Fotos por revisar', measurements: 'Mediciones', archive: 'Archivo'
    }
  };
  const covers = {
    courtyard: 'p_0518_0047',
    blockA: 'oct26_a_overview',
    blockB: 'oct26_b_overview',
    kitchen: 'wa27_0021',
    storage: 'p_0518_0040',
    garden: 'oct26_garden',
    entrance: 'p_0515_0039'
  };
  let session = null;

  function language() {
    const lang = (window.hopeLanguage?.get() || document.documentElement.lang || 'en').split('-')[0];
    return copy[lang] ? lang : 'en';
  }
  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function button(className, text, onClick) {
    const control = el('button', className, text);
    control.type = 'button';
    control.addEventListener('click', onClick);
    return control;
  }
  function label(item, lang) {
    return item.labels[lang] || item.labels.en;
  }
  function countText(n, t) {
    return n + ' ' + t.views[n === 1 ? 0 : 1];
  }
  function focusAfter(selector) {
    document.getElementById('v28GalleryGrid').querySelector(selector)?.focus?.();
  }
  function matches(key, data, state) {
    const series = session.bridge.photo(key)?.source;
    if (!series) return false;
    const month = series === 'may' ? 'may' : 'october';
    if (state.month !== 'all' && state.month !== month) return false;
    if (state.source === 'photos' && (series === 'video' || series === 'whatsapp')) return false;
    if (!['all', 'photos'].includes(state.source) && state.source !== series) return false;
    return state.tag === 'all' || data.tags.find(tag => tag.id === state.tag)?.keys.includes(key);
  }
  function createImage(key, cover = false) {
    const image = el('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    session.bridge.image(image, key, cover);
    return image;
  }
  function filterControl(id, field, title, options, state) {
    const wrapper = el('label', 'hope-place-filter');
    const select = el('select');
    select.id = id;
    const caption = el('span', '', title);
    wrapper.htmlFor = id;
    for (const [value, text] of options) {
      const option = el('option', '', text);
      option.value = value;
      select.appendChild(option);
    }
    select.value = state[field];
    select.addEventListener('change', () => {
      state[field] = select.value;
      state.expanded.clear();
      paint();
      focusAfter('#' + id);
    });
    wrapper.append(caption, select);
    return wrapper;
  }
  function clearFilters() {
    Object.assign(session.state, {month:'all', source:'all', tag:'all'});
    session.state.expanded.clear();
    paint();
    focusAfter('.hope-place-filter-summary');
  }
  function filters(data, state, lang, t) {
    const wrap = el('details', 'hope-place-filters');
    wrap.open = state.filtersOpen;
    wrap.addEventListener('toggle', () => { if (wrap.isConnected) state.filtersOpen = wrap.open; });
    const active = [state.month, state.source, state.tag].filter(value => value !== 'all').length;
    const summary = el('summary', 'hope-place-filter-summary', t.filters + (active ? ' (' + active + ')' : ''));
    const fields = el('div', 'hope-place-filter-fields');
    const any = ['all', t.any];
    fields.append(
      filterControl('hopePlaceMonth', 'month', t.month, [any, ['may', t.may], ['october', t.october]], state),
      filterControl('hopePlaceSource', 'source', t.source, [any, ['photos', t.photos], ['whatsapp', t.whatsapp], ['video', t.video]], state),
      filterControl('hopePlaceTag', 'tag', t.tag, [any, ...data.tags.map(item => [item.id, label(item, lang)])], state)
    );
    if (active) fields.appendChild(button('hope-place-link', t.reset, clearFilters));
    wrap.append(summary, fields);
    return wrap;
  }
  function reviewTools(t, state) {
    const tools = el('details', 'hope-place-tools');
    tools.open = state.toolsOpen;
    tools.addEventListener('toggle', () => { if (tools.isConnected) state.toolsOpen = tools.open; });
    tools.appendChild(el('summary', '', t.tools));
    const actions = el('div', 'hope-place-actions');
    if (session.bridge.reviewHref) {
      const link = el('a', 'hope-place-action', t.review);
      link.href = session.bridge.reviewHref;
      link.dataset.placeTool = 'review';
      actions.appendChild(link);
    }
    for (const action of ['measurements', 'archive']) {
      const item = button('hope-place-action', t[action], () => session.bridge.tool(action));
      item.dataset.placeTool = action;
      actions.appendChild(item);
    }
    tools.appendChild(actions);
    return tools;
  }
  function placeCard(place, keys, lang, t) {
    const card = button('hope-place-card', undefined, () => {
      session.state.place = place.id;
      session.state.expanded.clear();
      paint();
      focusAfter('[data-places-back]');
    });
    card.dataset.placeId = place.id;
    const cover = keys.includes(covers[place.id]) ? covers[place.id] : keys[0];
    const text = el('span', 'hope-place-caption');
    text.append(el('strong', '', label(place, lang)), el('span', 'hope-place-count', countText(keys.length, t)));
    card.append(createImage(cover, true), text);
    return card;
  }
  function photoControl(key, secondary = false) {
    const {bridge, state} = session;
    const photo = bridge.photo(key);
    const control = button(secondary ? 'hope-place-secondary' : 'hope-place-photo', undefined,
      () => bridge.select(key, state.place, [...state.visibleKeys]));
    control.dataset.photoKey = key;
    control.append(createImage(key), el('span', 'hope-place-photo-name', photo.title));
    return control;
  }
  function photoList(keys, data, state, t) {
    const list = el('div', 'hope-place-photos');
    const pairs = data.pairs.filter(pair => pair.keys.every(key => keys.includes(key)));
    const secondaryKeys = new Set(pairs.map(pair => pair.keys[1]));
    for (const key of keys) {
      if (secondaryKeys.has(key)) continue;
      const item = el('div', 'hope-place-photo-item');
      item.appendChild(photoControl(key));
      const pair = pairs.find(pair => pair.keys[0] === key);
      if (pair) {
        const open = state.expanded.has(key);
        const toggle = button('hope-place-pair', open ? t.collapse : t.alternate, () => {
          if (state.expanded.has(key)) state.expanded.delete(key); else state.expanded.add(key);
          paint(false);
          focusAfter('[data-pair-toggle="' + key + '"]');
        });
        toggle.dataset.pairToggle = key;
        toggle.setAttribute('aria-expanded', String(open));
        const areaId = 'hope-alternate-' + key;
        toggle.setAttribute('aria-controls', areaId);
        const area = el('div', 'hope-place-alternate');
        area.id = areaId;
        area.hidden = !open;
        if (open) area.appendChild(photoControl(pair.keys[1], true));
        item.append(toggle, area);
      }
      list.appendChild(item);
    }
    return list;
  }
  function paint(scrollToTop = true) {
    if (!session) return;
    const {data, state} = session;
    const lang = language(), t = copy[lang];
    const grid = document.getElementById('v28GalleryGrid');
    const scroll = grid.scrollTop;
    const place = data.places.find(item => item.id === state.place);
    const filtered = item => item.keys.filter(key => matches(key, data, state));
    state.visibleKeys = place ? filtered(place) : data.places.flatMap(filtered);
    const name = place ? label(place, lang) : t.home;
    document.getElementById('v28GalleryTitle').textContent = name;
    document.getElementById('v29GalleryHelp').textContent = countText(state.visibleKeys.length, t);
    grid.setAttribute('aria-label', name);
    grid.classList.add('hope-places-open');
    grid.replaceChildren();
    const bar = el('div', 'hope-place-bar');
    if (place) {
      const back = button('hope-place-back', t.back, () => {
        state.place = null;
        state.expanded.clear();
        paint();
        focusAfter('[data-place-id="' + place.id + '"]');
      });
      back.dataset.placesBack = '';
      bar.appendChild(back);
    }
    bar.appendChild(filters(data, state, lang, t));
    grid.appendChild(bar);
    if (!state.visibleKeys.length) {
      const empty = el('div', 'hope-place-empty');
      empty.append(el('p', '', t.none), button('hope-place-action', t.reset, clearFilters));
      grid.appendChild(empty);
    } else if (!place) {
      const cards = el('div', 'hope-place-cards');
      grid.appendChild(cards);
      for (const item of data.places) {
        const keys = filtered(item);
        if (keys.length) cards.appendChild(placeCard(item, keys, lang, t));
      }
    } else if (place.sections.length) {
      for (const section of place.sections) {
        const keys = section.keys.filter(key => state.visibleKeys.includes(key));
        if (!keys.length) continue;
        const panel = el('section', 'hope-place-section');
        const title = el('h3', '', label(section, lang));
        panel.append(title, photoList(keys, data, state, t));
        grid.appendChild(panel);
      }
    } else {
      grid.appendChild(photoList(state.visibleKeys, data, state, t));
    }
    if (!place) grid.appendChild(reviewTools(t, state));
    grid.scrollTop = scrollToTop ? 0 : scroll;
  }
  function render(bridge, options = {}) {
    const data = window.HopePhotoPlacesData;
    if (!data || !bridge) return false;
    let month = options.month || 'all', source = options.source || 'all';
    if (source === 'may' || source === 'october') { month = source; source = 'photos'; }
    const state = {
      place: data.places.some(item => item.id === options.place) ? options.place : null,
      month, source, tag: options.tag || 'all', visibleKeys: [], expanded: new Set(),
      filtersOpen: month !== 'all' || source !== 'all' || Boolean(options.tag && options.tag !== 'all'),
      toolsOpen: false
    };
    session = {data, bridge, state};
    paint();
    return true;
  }
  function clear() {
    session = null;
    document.getElementById('v28GalleryGrid')?.classList.remove('hope-places-open');
  }
  function getState() {
    if (!session) return null;
    const {place, month, source, tag, visibleKeys} = session.state;
    return {place, month, source, tag, visibleKeys: [...visibleKeys]};
  }
  window.HopePhotoPlaces = {render, refresh: () => paint(false), clear, getState};
  window.hopePhotoPlacesBridge?.install();
}());
