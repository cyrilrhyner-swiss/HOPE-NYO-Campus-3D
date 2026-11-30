/* Phone quick controls delegate to the same rain, lighting, solar and support inputs as the full panel. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const media = window.matchMedia('(max-width:760px), (max-width:1000px) and (max-height:520px)');
  const make = (tag, cls) => Object.assign(document.createElement(tag), {className: cls});
  const sourceText = node => window.hopeLanguage?.sourceText(node) ?? node.textContent;
  const words = (node, text) => { if (sourceText(node) !== text) node.textContent = text; };
  function forward(source, value, event = 'change') {
    source.value = value;
    source.dispatchEvent(new Event(event, {bubbles:true}));
  }
  function select(name, options) {
    const node = make('select', 'phoneEnvInput');
    node.setAttribute('aria-label', name);
    options.forEach(([value, label]) => node.add(new Option(label, value)));
    return node;
  }
  function promote(node, keep) {
    if (!node) return;
    node.classList.add('hopePhoneQuickControls');
    if (keep) node.setAttribute('data-hope-phone-keep', '');
  }

  function install() {
    if (!media.matches) return;
    media.removeEventListener('change', install);

    const rain = byId('hopeRainPanel');
    if (rain) {
      // Choosing an amount, route, or storage input rebuilds the rain panel.
      // Mark the new native controls without observing per-frame tank values.
      function rainControls() {
        const amounts = rain.querySelector('.rainQuickControls');
        const routes = rain.querySelector('[data-act="variantA"]')?.parentElement;
        promote(amounts, true);
        promote(routes, true);
        routes?.classList.add('phoneEnvRainRoutes');
        if (amounts) amounts.setAttribute('aria-label', 'Start a rain event');
      }
      rainControls();
      new MutationObserver(rainControls).observe(rain, {childList:true});
      rain.addEventListener('click', event => {
        const source = event.target.closest('button[data-rain],button[data-act^="variant"],button[data-act="visible"]');
        if (!media.matches || !source || document.activeElement !== source) return;
        const key = source.hasAttribute('data-rain') ? 'data-rain' : 'data-act';
        const value = source.getAttribute(key);
        queueMicrotask(() => {
          if (source.isConnected || document.activeElement !== document.body || rain.hidden) return;
          rain.querySelector('button[' + key + '="' + value + '"]')?.focus({preventScroll:true});
        });
      }, true);
    }

    const light = byId('hopeLightPanel');
    const power = light?.querySelector('.simMobileLightPower');
    const target = byId('hopeLightTarget');
    if (power && target) {
      promote(power.parentElement);
      const control = select('Lighting target', [...target.options].map(option => [option.value, sourceText(option)]));
      power.prepend(control);
      control.addEventListener('change', () => forward(target, control.value));
      const status = make('output', 'phoneEnvReading');
      power.parentElement.append(status);
      const powerOn = light.querySelector('[data-power="1"]');
      const powerOff = light.querySelector('[data-power="0"]');
      const dimmer = byId('hopeDimmerValue');
      function readLight() {
        control.value = target.value;
        const state = powerOn.getAttribute('aria-pressed') === 'true' ? 'Lights on' :
          powerOff.getAttribute('aria-pressed') === 'true' ? 'Lights off' : 'Mixed lights';
        words(status, state + ' · ' + sourceText(dimmer).trim() + ' dimmer');
      }
      const lightChanges = new MutationObserver(readLight);
      for (const button of [powerOn, powerOff]) lightChanges.observe(button, {attributes:true, attributeFilter:['aria-pressed']});
      lightChanges.observe(dimmer, {childList:true});
      target.addEventListener('change', readLight);
      readLight();
    }

    const sun = byId('hopeSunPanel')?.querySelector('.simMobileSolar');
    const solar = window.hopeSunSimulation;
    if (sun && solar) {
      promote(sun);
      const originalDate = byId('hopeSunDate');
      const row = make('div', 'phoneEnvSunDate');
      const day = make('input', 'phoneEnvInput');
      day.type = 'date'; day.min = originalDate.min; day.max = originalDate.max;
      day.setAttribute('aria-label', 'Sun and shadow date');
      day.addEventListener('change', () => {
        if (day.value && day.checkValidity()) forward(originalDate, day.value);
      });
      const angle = make('output', 'phoneEnvReading');
      row.append(day, angle);
      sun.append(row);
      function readSun(state) {
        if (document.activeElement !== day) day.value = state.date;
        const altitude = Math.round(Math.abs(state.altitude));
        words(angle, altitude + '° ' + (state.altitude < 0 ? 'below' : 'above') + ' horizon');
      }
      solar.subscribe(readSun);
      readSun(solar.get());
    }

    const panel = byId('hopeSupportPanel');
    const support = panel?.querySelector('.simMobileSupport');
    if (support) {
      promote(support);
      const topics = [...panel.querySelectorAll('[data-support-topic]')];
      const topic = select('Support topic', topics.map(b => [b.dataset.supportTopic, sourceText(b).trim()]));
      const price = support.querySelector('.simQuickPrice');
      const basis = make('button', 'phoneEnvBudgetBasis');
      basis.type = 'button';
      basis.setAttribute('aria-label', 'Show the budget reference, delivery and installation details');
      basis.addEventListener('click', () => window.hopeModelPriceLabels?.showInclusions());
      price.append(basis);
      const count = byId('hopeSupportCount');
      const placesPerRoom = window.hopeSupportScene.data().nominalPlacesPerRoom;
      const rooms = select('Highlighted classrooms', Array.from({length:Number(count.max) + 1}, (_, i) => [
        String(i), i === 0 ? 'No rooms' : i + (i === 1 ? ' room' : ' rooms') + ' · ' + i * placesPerRoom + ' places'
      ]));
      support.prepend(topic, rooms);
      topic.addEventListener('change', () => topics.find(button => button.dataset.supportTopic === topic.value)?.click());
      rooms.addEventListener('change', () => forward(count, rooms.value, 'input'));
      function readSupport() {
        const selected = topics.find(button => button.getAttribute('aria-pressed') === 'true');
        topic.value = selected?.dataset.supportTopic || 'classrooms';
        rooms.hidden = topic.value !== 'classrooms';
        rooms.value = count.value;
        words(basis, 'Budget details');
      }
      const supportChanges = new MutationObserver(readSupport);
      for (const button of topics) supportChanges.observe(button, {attributes:true, attributeFilter:['aria-pressed']});
      supportChanges.observe(byId('hopeSupportScope'), {childList:true});
      readSupport();
    }
  }
  if (media.matches) install();
  else media.addEventListener('change', install);
})();
