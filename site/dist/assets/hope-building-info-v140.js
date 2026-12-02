/* Compact, curated building information. Values are deliberately independent
   of the old reconstruction descriptions retained in the technical inspector. */
(function () {
  'use strict';
  const doc = document, main = doc.getElementById('main');
  if (!main || window.HOPEBuildingInfo) return;
  const data = Object.freeze({
    proposal: Object.freeze({
      title: 'New classrooms', status: 'HOPE · proposed extension',
      purpose: 'Three additional classrooms for the 2027 school extension.',
      facts: [['Plan size', '20.95 × 8.75 m'], ['Veranda depth', '2.70 m'], ['Planned places', '138 · 46 per classroom']],
      drawings: ['floor', 'furniture']
    }),
    blockA: Object.freeze({
      title: 'Block A · Nursery', status: 'Existing school',
      purpose: 'Three nursery classrooms with round activity tables.',
      facts: [['Classrooms', 'A1 · A2 · A3']], drawings: ['campus'], photo: 'oct26_a_overview',
      fieldCard: 'messkarte-vordach-block-a'
    }),
    blockB: Object.freeze({
      title: 'Block B · Primary', status: 'Existing school',
      purpose: 'Three primary classrooms with desks and benches.',
      facts: [['Classrooms', 'B1 · B2 · B3'], ['Existing solar PV', '8 panels · visible in photos'], ['PV capacity', 'Installed panel rating unconfirmed'], ['2025 invoice', '4 × 540 W · 2.16 kWp listed'], ['PV model', 'Roof position and dimensions approximate']], drawings: ['campus'], photo: 'oct26_b_overview'
    }),
    toilets: Object.freeze({
      title: 'T-01 · Main toilets', status: 'Existing facilities',
      purpose: 'Shared toilet facilities serving the school.',
      facts: [['Location', 'Courtyard / garden boundary']], drawings: ['campus'], photo: 't01'
    }),
    gardenToilet: Object.freeze({
      title: 'T-02 · Garden toilets', status: 'Existing facilities',
      purpose: 'Toilet facilities beside the garden.',
      facts: [], drawings: ['campus'], photo: 't02'
    }),
    kitchenForest: Object.freeze({
      title: 'Kitchen & food storage', status: 'Existing support building',
      purpose: 'The current kitchen and food store beside the woodland.',
      facts: [['Reported size', '10.10 × 8.90 m']], drawings: ['campus'], photo: 'wa27_0021'
    }),
    kitchen: Object.freeze({
      title: 'Former kitchen / storage', status: 'Existing support building',
      purpose: 'The former kitchen building is currently unused.',
      facts: [['Reported size', '6.86 × 5.14 m'], ['Rooms', '2']], drawings: ['campus'], photo: 'oct26_storage_wide'
    }),
    entrance: Object.freeze({
      title: 'Main entrance', status: 'Existing facilities',
      purpose: 'The school gate on the roadside.',
      facts: [], drawings: ['campus'], photo: 'p_0515_0039', fieldCard: 'messkarte-haupttor'
    })
  });
  const titles = { campus: 'Campus plan', floor: 'Floor plan', furniture: 'Furniture plan' };
  const card = doc.createElement('section');
  card.id = 'hopeBuildingInfo'; card.hidden = true;
  card.setAttribute('aria-labelledby', 'hopeBuildingInfoTitle');
  card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<button type="button" class="hope-building-close" aria-label="Close building information">×</button><p class="hope-building-status"></p><h2 id="hopeBuildingInfoTitle"></h2><p class="hope-building-purpose"></p><button type="button" class="hope-building-photos" aria-controls="photoComparePanel" hidden>See original photos</button><dl></dl><div class="hope-building-drawings"></div>';
  main.appendChild(card);
  const close = card.querySelector('button'), status = card.querySelector('.hope-building-status');
  const title = card.querySelector('h2'), purpose = card.querySelector('.hope-building-purpose');
  const photos = card.querySelector('.hope-building-photos');
  const facts = card.querySelector('dl'), drawings = card.querySelector('.hope-building-drawings');
  const support = doc.createElement('button');
  support.type = 'button';
  support.className = 'hope-building-support';
  support.textContent = 'What your donation supports';
  support.hidden = true;
  card.appendChild(support);
  const donate = doc.createElement('a');
  donate.className = 'hope-building-donate';
  donate.setAttribute('data-hope-donation-link', '');
  donate.href = 'https://www.hopeducation.org/en/#spenden';
  donate.target = '_blank';
  donate.rel = 'noopener noreferrer';
  donate.textContent = 'Donate on HOPE’s website';
  donate.hidden = true;
  card.appendChild(donate);
  const field = doc.createElement('a');
  field.className = 'hope-building-field';
  field.textContent = 'On-site measurement guide';
  field.hidden = true;
  card.appendChild(field);
  let selected = null, returnFocus = null;
  photos.addEventListener('click', () => {
    const key = selected, photo = data[key]?.photo, opener = returnFocus;
    if (!photo) return;
    window.hopeProgressiveLoading.requestAction('Opening photo comparison', () => {
      if (selected !== key || blocked()) return;
      window.hopePhotoReview?.selectPlacePhoto?.(photo, opener);
    }, 'photos');
  });
  support.addEventListener('click', () => {
    window.hopeProgressiveLoading.openExpansion(() => {
      if (selected !== 'proposal' || blocked()) return false;
      hide();
      return true;
    });
  });
  function hide(restoreFocus) {
    const wasOpen = !card.hidden;
    selected = null; card.hidden = true;
    if (restoreFocus && wasOpen && returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus({ preventScroll: true });
  }
  function blocked() {
    return ['hope-menu-open', 'hope-school-touring', 'simExperienceOpen', 'hope-advanced-inspect', 'hope-advanced-export'].some(c => doc.body.classList.contains(c)) ||
      main.classList.contains('comparing') || main.classList.contains('v15-photo-frame') || !!window.HOPEGuidedVisit?.get?.().active;
  }
  function show(key) {
    const building = data[key];
    if (!building || blocked()) { hide(); return false; }
    selected = key; returnFocus = doc.activeElement;
    status.textContent = building.status; title.textContent = building.title; purpose.textContent = building.purpose;
    facts.replaceChildren();
    building.facts.forEach(([label, value]) => {
      const dt = doc.createElement('dt'), dd = doc.createElement('dd');
      dt.textContent = label; dd.textContent = value; facts.append(dt, dd);
    });
    facts.hidden = !building.facts.length;
    drawings.replaceChildren();
    building.drawings.forEach(id => {
      const drawing = window.HOPEDocuments?.sections?.find(s => s.id === id);
      if (!drawing) return;
      const a = doc.createElement('a'); a.href = drawing.href;
      a.hreflang = window.HOPEDocuments.language;
      a.dataset.hopeProjectPdf = drawing.page;
      a.target = '_blank'; a.rel = 'noopener';
      a.textContent = (titles[id] || drawing.title) + ' ↗';
      a.setAttribute('aria-label', (titles[id] || drawing.title) + ', PDF page ' + drawing.page + ', opens a new tab');
      drawings.appendChild(a);
    });
    drawings.hidden = !drawings.children.length;
    support.hidden = key !== 'proposal';
    donate.hidden = support.hidden;
    photos.hidden = !building.photo;
    field.hidden = !building.fieldCard || !/^https?:$/.test(window.location?.protocol);
    if (!field.hidden) field.href = 'arbeitsfortschritt.html#' + building.fieldCard;
    card.hidden = false; card.scrollTop = 0;
    const old = doc.getElementById('v50ObjectInfo'); if (old) old.hidden = true;
    return true;
  }
  // Match real mesh families. Unknown objects, trees, ground and tanks do not
  // inherit the nearest building's information merely because they are nearby.
  function keyForHit(hit) {
    const id = String(hit?.object || '').toLowerCase();
    if (id === 'v46-street-entrance-concrete-piers' || id.startsWith('hope-boundary-entrance-gate-')) return 'entrance';
    if (/toilet.garden|(?:^|-)t02(?:-|$)|garden.toilet/.test(id)) return 'gardenToilet';
    if (/toilet.main|(?:^|-)t01(?:-|$)|main.toilet/.test(id)) return 'toilets';
    if (/r28.storage|v49.storage|small.house|v36.store/.test(id)) return 'kitchen';
    if (/r28.kitchen|forest.kitchen|v47.kitchen|kitchenmain/.test(id)) return 'kitchenForest';
    if (/(?:ex[-_]a|v\d+-a-|nursery|block.?a)/.test(id)) return 'blockA';
    if (/(?:ex[-_]b|v\d+-b-|primary|block.?b)/.test(id)) return 'blockB';
    if (/v33-plan-b-|proposal|r28-(?:wall|roof|classroom)|cad-3d/.test(id)) return 'proposal';
    return null;
  }
  close.addEventListener('click', () => hide(true));
  for (const type of ['keydown', 'keyup']) card.addEventListener(type, e => {
    e.stopPropagation();
    if (type === 'keydown' && e.key === 'Escape') { e.preventDefault(); hide(true); }
  });
  doc.addEventListener('click', e => {
    const pin = e.target?.closest?.('.pin');
    if (pin) { if (show(pin.dataset.key)) returnFocus = pin; return; }
    if (e.target?.closest?.('#hopeSimpleHeader, #hopeSimpleToolbar, #hopeSimplePanel, #hopeSimpleLegacyClose')) hide();
  });
  doc.addEventListener('change', e => { if (e.target?.id === 'hopeNavigationMode') hide(); });
  window.addEventListener('hope:tour-change', e => { if (e.detail?.active) hide(); });
  window.hopeTDOutdoor?.subscribe(() => hide());
  const observer = new MutationObserver(() => { if (blocked()) hide(); });
  observer.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  observer.observe(main, { attributes: true, attributeFilter: ['class'] });
  window.HOPEBuildingInfo = Object.freeze({
    show, hide, keyForHit,
    get: () => ({ key: selected, visible: !card.hidden }),
    getData: key => data[key] ? JSON.parse(JSON.stringify(data[key])) : null
  });
}());
