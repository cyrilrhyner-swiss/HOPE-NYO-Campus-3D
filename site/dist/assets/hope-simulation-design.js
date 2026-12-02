/* Shared presentation layer. Existing controls and scene lifecycles remain the owners of state. */
(function (root) {
  'use strict';
  const doc = root.document;
  if (!doc || doc.getElementById('hopeSimulationDesign')) return;
  const el = id => doc.getElementById(id);
  const paths = {
    lab: '<path d="M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 14h8m-6 3h.01m4 1h.01"/>',
    evacuation: '<path d="M14 21V3H4v18m0-9h7m-3-3 3 3-3 3m9-6 4 3-4 3m-2-3h6"/>',
    construction: '<path d="M3 21h18M6 21V3h12v18M9 6h6M9 10h6M9 14h6m-4 7v-3h2v3"/>',
    airflow: '<path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h5a3 3 0 1 1-3 3"/>',
    living: '<circle cx="9" cy="6" r="3"/><path d="M3 21v-5a6 6 0 0 1 12 0v5m2-17a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5v2"/>',
    rain: '<path d="M7 15a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8M7 18l-1 3m6-3-1 3m6-3-1 3"/>',
    light: '<path d="M9 18h6m-5 3h4M8 13a6 6 0 1 1 8 0l-1 3H9l-1-3M12 1v1M2 10h1m18 0h1M4 3l1 1m14 0 1-1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
    support: '<path d="M12 21 3.5 12.5a5.5 5.5 0 0 1 8-7.5l.5.5.5-.5a5.5 5.5 0 0 1 8 7.5L12 21Z"/>'
  };
  const icon = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[key] + '</svg>';
  const topics = [
    ['hopeEvacStart', 'evacuation', 'Evacuation', 'Routes & assembly', 'hopeEvacPanel', 'hopeEvacuation'],
    ['hopeAirStart', 'airflow', 'Airflow & CO₂', 'Open up the classroom', 'hopeAirPanel', 'hopeAirflowCO2'],
    ['hopeConstructionStart', 'construction', 'Construction', 'From foundations to finish', 'hopeConstructionPanel', 'hopeConstructionControls'],
    ['hopeLivingStart', 'living', 'Living school', 'A campus full of life', 'hopeLivingPanel', 'hopeLivingSchool'],
    [null, 'rain', 'Rainwater', 'Follow every drop', 'hopeRainPanel'],
    [null, 'light', 'Lighting', 'Day, dusk & after dark', 'hopeLightPanel'],
    [null, 'sun', 'Sun & shadow', 'Discover the daily rhythm'],
    ['hopeSupportStart', 'support', 'Support our school', 'Explore what you can help build', 'hopeSupportPanel', 'hopeSupportSchool']
  ];
  const hub = el('hopeSunPanel');
  if (!hub) return;
  const marker = doc.createElement('meta'); marker.id = 'hopeSimulationDesign'; doc.head.appendChild(marker);
  function backToHub(api, panel) {
    if (api) root[api]?.close?.();
    else root.hopeSimulationToolbar?.close?.();
    panel.hidden = true;
    root.hopeSunSimulation?.open?.();
    hub.scrollTop = 0;
  }
  function decorate(panel, topic, api) {
    if (!panel || panel.querySelector('.simHeader')) return;
    panel.classList.add('hopeSimPanel'); panel.dataset.simTopic = topic;
    const heading = panel.querySelector('h2');
    const close = panel.querySelector('button[aria-label^="Close"],button[aria-label*="schliessen" i]');
    if (!heading || !close) return;
    const oldHeader = heading.parentElement !== panel ? heading.parentElement : null;
    const header = doc.createElement('header'); header.className = 'simHeader';
    const navigation = doc.createElement('div'); navigation.className = 'simNavigation';
    const back = doc.createElement('button'); back.type = 'button'; back.className = 'simBack'; back.textContent = '← All simulations';
    back.addEventListener('click', event => { event.stopPropagation(); backToHub(api, panel); });
    const tag = doc.createElement('span'); tag.textContent = 'CAMPUS LAB';
    navigation.append(back, tag);
    const badge = doc.createElement('span'); badge.className = 'simHeadingIcon'; badge.innerHTML = icon(topic);
    heading.prepend(badge); close.classList.add('simClose');
    header.append(navigation, heading, close); panel.prepend(header);
    if (oldHeader && !oldHeader.children.length) oldHeader.remove();
    panel.querySelector('#hopeRainProgress')?.classList.add('simStatus');
  }
  hub.classList.add('hopeSimPanel', 'simHub');
  const close = hub.querySelector('.sunClose'), heading = hub.querySelector('h2');
  const hero = doc.createElement('header'); hero.className = 'simHubHero';
  const overline = doc.createElement('span'); overline.className = 'simEyebrow'; overline.textContent = 'HOPE · CAMPUS LAB';
  heading.textContent = 'Simulations';
  const intro = doc.createElement('p'); intro.textContent = 'Explore your school in motion.';
  hero.append(overline, heading, intro, close); hub.prepend(hero);
  const grid = doc.createElement('div'); grid.className = 'simTileGrid'; grid.setAttribute('aria-label', 'Choose a simulation');
  hero.after(grid);
  const solar = hub.querySelector('.solarControls');
  solar.open = false;
  for (const [id, topic, title, description, panelId, api] of topics) {
    let button = id ? el(id) : topic === 'rain' ? hub.querySelector('[data-sun-open="hopeRainButton"]') : topic === 'light' ? hub.querySelector('[data-sun-open="hopeLightButton"]') : doc.createElement('button');
    if (!button) continue;
    button.type = 'button'; button.classList.add('simTile'); button.dataset.simTopic = topic;
    button.setAttribute('aria-label', title); button.innerHTML = '<span class="simTileIcon">' + icon(topic) + '</span><span class="simTileTitle">' + title + '</span><span class="simTileDescription">' + description + '</span><span class="simTileArrow" aria-hidden="true">↗</span>';
    if (topic === 'sun') {
      button.id = 'hopeSolarTile'; button.setAttribute('aria-expanded', 'false'); solar.id = 'hopeSolarControls'; button.setAttribute('aria-controls', solar.id);
      button.addEventListener('click', () => { solar.open = !solar.open; button.setAttribute('aria-expanded', String(solar.open)); if (solar.open) solar.scrollIntoView({block:'nearest', behavior:root.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}); });
      solar.addEventListener('toggle', () => button.setAttribute('aria-expanded', String(solar.open)));
    }
    grid.appendChild(button);
    if (panelId) decorate(el(panelId), topic, api);
  }
  root.hopeBuildingPerformance?.mountHub?.();
  hub.querySelectorAll('.constructionEntry,.sunMenuLinks').forEach(node => node.remove());
  const note = doc.createElement('p'); note.className = 'simHubNote'; note.textContent = 'Choose an experience. Adjust the controls. See it in 3D.'; hub.appendChild(note);
  // Rain rebuilds its contents after a selection; retain its delegated event handlers.
  const rain = el('hopeRainPanel');
  if (rain) new MutationObserver(() => decorate(rain, 'rain')).observe(rain, {childList:true});
  // Playback and result cards use the actual controls and outputs, retaining their IDs.
  for (const id of ['hopeAirPlay','hopeEvacPlay','hopeLivingPlay','hopeConstructionPlay']) {
    const button = el(id); if (button) { button.classList.add('simPrimary'); button.parentElement.classList.add('simPlayback'); }
  }
  for (const id of ['hopeEvacStatus','hopeLivingStatus','hopeAirFlow','hopeRainProgress']) el(id)?.classList.add('simStatus');
  const ppm = el('hopeAirPPM');
  if (ppm) { const card = ppm.parentElement; card.classList.add('simMetric'); const label = doc.createElement('span'); label.className = 'simMetricLabel'; label.textContent = 'MODELLED ROOM CO₂'; card.prepend(label); el('hopeAirPlay')?.parentElement.after(card); }
  const evacPlay = el('hopeEvacPlay');
  if (evacPlay) el('hopeEvacPanel').querySelector('.simHeader').after(evacPlay.parentElement);
  const constructionPlay = el('hopeConstructionPlay');
  if (constructionPlay) el('hopeConstructionPanel').querySelector('.simHeader').after(constructionPlay.parentElement);
  const livingPlay = el('hopeLivingPlay');
  if (livingPlay) el('hopeLivingPanel').querySelector('.simHeader').after(livingPlay.parentElement);
  el('hopeEvacPlan')?.insertAdjacentHTML('beforebegin', '<div class="simSectionLabel">CAMPUS ROUTE MAP</div>');
  const plan = el('hopeEvacPlan');
  if (plan?.nextElementSibling?.tagName === 'P') plan.nextElementSibling.innerHTML = '<span class="simLegend"><span><i style="--dot:#278f8c"></i>Moving · room colours</span><span><i style="--dot:#cb9638"></i>Waiting</span><span><i style="--dot:#477f4e"></i>Assembled</span><span><i style="--dot:#ca583e"></i>Blocked</span></span><span class="simMapHint">White rings: teachers · purple teacher uniforms in 3D</span>';
  el('hopeAirChart')?.insertAdjacentHTML('beforebegin', '<div class="simSectionLabel">CONCENTRATION OVER TIME</div>');
})(window);
