/* Compact, state-driven explanations of the existing environment simulations. */
(function installEnvironmentVisuals(root) {
  'use strict';
  const doc = root.document;
  if (!doc || root.hopeEnvironmentVisuals) return;
  const cleanups = [];
  const el = id => doc.getElementById(id);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const number = value => Math.round(Number(value) || 0).toLocaleString('en');
  const clock = minutes => { const n = Math.round(Number(minutes) || 0); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  const svg = (body, label, extra = '') => '<svg viewBox="0 0 320 132" role="img" aria-label="' + label + '" ' + extra + '>' + body + '</svg>';
  function afterHeading(panel, widget) {
    const heading = panel.querySelector('.simHeader') || panel.querySelector('h2');
    if (heading) heading.after(widget); else panel.prepend(widget);
  }
  function card(className) {
    const node = doc.createElement('div'); node.className = 'hopeEnvVisual ' + className;
    return node;
  }
  function paint(node, signature, html) {
    if (node.dataset.envSignature === signature) return;
    node.dataset.envSignature = signature;
    node.innerHTML = html;
  }
  // Observe real controls/outputs, while excluding our own presentation changes.
  // There are no timers, animation loops or scene mutations in this file.
  function watch(panel, getWidget, update) {
    const observer = new root.MutationObserver(records => {
      const widget = getWidget();
      const external = records.some(record => {
        if (widget && (record.target === widget || widget.contains(record.target))) return false;
        if (record.type === 'childList') {
          const nodes = [...record.addedNodes, ...record.removedNodes];
          if (nodes.length && nodes.every(node => node === widget)) return false;
        }
        return true;
      });
      if (external) update();
    });
    observer.observe(panel, {subtree:true, childList:true, attributes:true, attributeFilter:['value','hidden','aria-pressed']});
    cleanups.push(() => observer.disconnect());
  }

  const lightPanel = el('hopeLightPanel');
  if (lightPanel && root.hopeVisualLight?.get) {
    const widget = card('envLightVisual');
    afterHeading(lightPanel, widget);
    function updateLight() {
      const state = root.hopeVisualLight.get();
      const count = [2,4,6].includes(Number(state.settings?.count)) ? Number(state.settings.count) : 2;
      const dimmer = clamp(state.settings?.dimmer, 0, 1);
      const lampLumens = Number(state.settings?.lumens) || 0;
      const roomPowers = state.roomLights || [];
      const targets = {all:roomPowers.map((_,i)=>i),new:[6,7,8],A:[0,1,2,10],B:[3,4,5,9],other:[11,12,13,14]};
      const ids = targets[el('hopeLightTarget')?.value] || targets.all;
      const lit = ids.filter(i => roomPowers[i] > 0).length;
      const anyOn = lit > 0, mixed = lit > 0 && lit < ids.length;
      const intensity = anyOn ? dimmer : 0;
      const columns = count / 2;
      const positions = [];
      for (let row = 0; row < 2; row++) for (let col = 0; col < columns; col++) positions.push([48 + 224 * (col + .5) / columns, 36 + row * 43]);
      const design=state.settings?.layout==='design',boards=!!state.settings?.boards,veranda=!!state.settings?.veranda;
      const signature = [count, dimmer, lampLumens, lit, ids.length,design,boards,veranda].join('/');
      const dots = positions.map(([x,y]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="25" ry="15" fill="#e4af45" opacity="' + (intensity * .15).toFixed(3) + '"/><rect x="' + (x-14) + '" y="' + (y-3) + '" width="28" height="6" rx="3" fill="' + (intensity ? '#e8be6c' : '#c8cabc') + '" stroke="#a88b58" stroke-width=".8"/><path d="M' + (x-6) + ' ' + (y+8) + 'v5m6-4v6m6-7v5" stroke="#be8a30" stroke-width="1.1" opacity="' + intensity.toFixed(3) + '"/>').join('');
      const auxiliary=design?'<rect x="278" y="48" width="5" height="35" rx="2" fill="'+(boards?'#e8be6c':'#b6bfb3')+'"/>'+[90,160,230].map(x=>'<circle cx="'+x+'" cy="125" r="3" fill="'+(veranda?'#e8be6c':'#b6bfb3')+'"/>').join(''):'';
      const layout = svg('<rect x="29" y="13" width="262" height="103" rx="13" fill="#fffdf5" stroke="#dfd7bb"/><path d="M144 116h32M144 116v-8a32 32 0 0 1 32 8" fill="none" stroke="#c2bda7"/>' + dots+auxiliary, 'Schematic classroom lamp layout with ' + count + ' lamps. Brightness follows the current dimmer.');
      paint(widget, signature, '<div class="envVisualEyebrow">'+(design?'NEW CLASSROOM · CURRENT DESIGN':'CLASSROOM COMPARISON')+'</div>' + layout + '<div class="envVisualNumbers"><strong>' + count + ' lamps <span>× ' + number(lampLumens) + ' lm</span></strong><span class="envVisualPill">' + Math.round(dimmer*100) + '% dimmer</span></div><div class="envVisualCaption">' + (mixed ? 'Selected rooms: mixed on / off.' : anyOn ? 'Selected rooms: lights on.' : 'Selected rooms: lights off.') + ' '+(design?'4 general lights per new room; existing rooms retain 2. Board and veranda circuits are separate. ':'')+'Layout/output illustrative · no lux calculation.</div>');
    }
    updateLight(); watch(lightPanel, () => widget, updateLight);
  }

  const rainPanel = el('hopeRainPanel');
  if (rainPanel && root.HopeRainModel?.getAnimationState) {
    let widget;
    function updateRain() {
      const scenarios = [...rainPanel.querySelectorAll('[data-rain-scenario]')];
      if (!scenarios.length) return;
      if (!widget || !rainPanel.contains(widget)) { widget = card('envRainVisual'); afterHeading(rainPanel, widget); }
      const state = root.HopeRainModel.getAnimationState();
      const progress = clamp(state.eventProgress, 0, 1);
      const tanks = scenarios.map(node => {
        const result=root.HopeRainModel.storageResult?.(node.dataset.rainScenario,state.rainAmount,progress,state.variant);
        if(result)return {id:node.dataset.rainScenario,capacity:result.capacity,filled:result.stored,overflow:result.excess};
        const capacity = Math.max(0, Number(node.dataset.capacity) || 0);
        const volume = Math.max(0, Number(node.dataset.potential) || 0) * progress;
        return {id:node.dataset.rainScenario, capacity, filled:Math.min(capacity,volume), overflow:Math.max(0,volume-capacity)};
      });
      const signature = [state.rainAmount, progress.toFixed(4), state.variant, ...tanks.map(t => [t.id,t.capacity,Math.round(t.filled),Math.round(t.overflow)].join(':'))].join('/');
      const columns = tanks.map(tank => {
        const ratio = tank.capacity > 0 ? tank.filled / tank.capacity : 0;
        const id = String(tank.id).replace('RT0','RT-0');
        return '<div class="envTank"><div class="envTankName">' + id + '</div><div class="envTankBody" aria-hidden="true"><div class="envTankWater" style="height:' + (ratio*100).toFixed(2) + '%"></div><span>' + Math.round(ratio*100) + '%</span></div><strong>' + number(tank.filled) + ' <span>L</span></strong><small>' + (tank.overflow > .5 ? number(tank.overflow) + ' L potential excess' : 'of ' + number(tank.capacity) + ' L assumed capacity') + '</small></div>';
      }).join('');
      paint(widget, signature, '<div class="envVisualEyebrow">RAIN → ROOF → STORAGE</div><div class="envTankGrid">' + columns + '</div><div class="envVisualCaption">Potential storage from the selected starting levels and water use. Catchments and connections unverified.</div>');
    }
    updateRain(); watch(rainPanel, () => widget, updateRain);
  }

  const sunControls = el('hopeSolarControls') || doc.querySelector('#hopeSunPanel .solarControls');
  if (sunControls && root.hopeSunSimulation?.subscribe && root.HopeSolarMath?.position) {
    const widget = card('envSunVisual');
    const summary = sunControls.querySelector('summary');
    if (summary) summary.after(widget); else sunControls.prepend(widget);
    let curveKey = '', path = '';
    function updateSun(state) {
      if (!state || state.error) { widget.hidden = true; return; }
      const start = Number(state.sunrise), end = Number(state.sunset);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) { widget.hidden = true; return; }
      widget.hidden = false;
      const x = minutes => 25 + 270 * clamp((minutes-start)/(end-start),0,1);
      const y = altitude => 103 - clamp(altitude,0,90) / 90 * 76;
      const key = [state.date,state.latitude,state.longitude,state.timeZone,start,end].join('/');
      if (key !== curveKey) {
        const points = [];
        for (let i=0;i<=48;i++) {
          const minutes = start + (end-start)*i/48;
          const point = root.HopeSolarMath.position({date:state.date,minutes,latitude:state.latitude,longitude:state.longitude,timeZone:state.timeZone});
          points.push((i?'L':'M') + x(minutes).toFixed(2) + ' ' + y(point.altitude).toFixed(2));
        }
        path = points.join(' '); curveKey = key;
      }
      const xx=x(state.minutes), yy=y(state.altitude);
      const chart = svg('<path d="M25 103H295" stroke="#e2dac6"/><path d="M25 65H295" stroke="#e9e2d3" stroke-dasharray="3 5"/><path d="' + path + ' L295 103H25Z" fill="#f4d391" opacity=".3"/><path d="' + path + '" fill="none" stroke="#c08b38" stroke-width="2.3"/><path d="M' + xx.toFixed(2) + ' ' + yy.toFixed(2) + 'V103" stroke="#c6aa77" stroke-dasharray="3 4"/><circle cx="' + xx.toFixed(2) + '" cy="' + yy.toFixed(2) + '" r="10" fill="#e6b957" opacity=".25"/><circle cx="' + xx.toFixed(2) + '" cy="' + yy.toFixed(2) + '" r="5" fill="#d79c34" stroke="#fff9e9" stroke-width="2"/><text x="25" y="122" fill="#948365" font-size="10">' + clock(start) + '</text><text x="295" y="122" fill="#948365" font-size="10" text-anchor="end">' + clock(end) + '</text><text x="28" y="59" fill="#aa987a" font-size="9">45°</text>', 'Calculated solar altitude from sunrise to sunset, with the current sun position highlighted.');
      paint(widget, [key,state.minutes,state.altitude,state.enabled].join('/'), '<div class="envVisualEyebrow">SUN HEIGHT THROUGH THE DAY</div>' + chart + '<div class="envVisualNumbers"><strong>' + Number(state.altitude).toFixed(1) + '° <span>above horizon</span></strong><span class="envVisualPill">' + clock(state.minutes) + '</span></div><div class="envVisualCaption">Calculated path · ' + (state.enabled?'solar simulation on':'enable solar simulation to apply it to the model') + '.</div>');
    }
    updateSun(root.hopeSunSimulation.get());
    const unsubscribe = root.hopeSunSimulation.subscribe(updateSun); cleanups.push(unsubscribe);
  }
  root.hopeEnvironmentVisuals = {destroy(){cleanups.splice(0).forEach(fn=>fn());doc.querySelectorAll('.hopeEnvVisual').forEach(node=>node.remove());delete root.hopeEnvironmentVisuals;}};
})(window);
