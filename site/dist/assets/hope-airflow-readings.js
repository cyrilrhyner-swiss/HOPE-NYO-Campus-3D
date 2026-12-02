// Compare an on-site sensor reading with a snapshot from the active classroom timeline.
(() => {
  'use strict';
  const panel = document.getElementById('hopeAirPanel');
  const roomSelect = document.getElementById('hopeAirRoom');
  if (!panel || !roomSelect || document.getElementById('hopeAirReadings')) return;

  const details = document.createElement('details');
  details.id = 'hopeAirReadings';
  details.innerHTML = `
    <summary>Compare on-site CO₂ readings</summary>
    <p class="reading-room"></p>
    <form>
      <p>Match the lesson’s occupants, openings and initial CO₂ to the classroom when you took the reading.</p>
      <label class="airRow">Reading date<input type="date" name="date" required></label>
      <label class="airRow">Lesson minute<input type="number" name="minute" min="0" step="0.1" placeholder="Now"></label>
      <label class="airRow">Sensor reading · ppm<input type="number" name="measured" min="250" max="20000" step="1" required></label>
      <button type="submit">Compare reading</button>
    </form>
    <p class="reading-feedback" role="status" aria-live="polite"></p>
    <table hidden>
      <caption>Measured and modelled CO₂ in ppm when each reading was added</caption>
      <thead><tr><th scope="col">Date / min</th><th scope="col">Sensor</th><th scope="col">Model</th><th scope="col">Sensor − model</th></tr></thead>
      <tbody></tbody>
    </table>
    <button class="reading-clear" type="button" hidden>Clear readings for this room</button>
  `;
  const chart = document.getElementById('hopeAirProgress');
  if (chart) chart.after(details);
  else panel.append(details);
  const css = document.createElement('style');
  css.textContent = `
    #hopeAirReadings [hidden]{display:none!important}
    #hopeAirReadings form button{width:100%}
    #hopeAirReadings .reading-feedback:empty{display:none}
    #hopeAirReadings table{width:100%;border-collapse:collapse;font-size:.76rem;line-height:1.35;font-variant-numeric:tabular-nums}
    #hopeAirReadings caption{text-align:left;padding:.5rem 0}
    #hopeAirReadings th,#hopeAirReadings td{text-align:right;padding:.35rem .15rem;border-bottom:1px solid #ccded5}
    #hopeAirReadings th:first-child,#hopeAirReadings td:first-child{text-align:left}
    #hopeAirReadings td small{display:block;color:#46675d}
    #hopeAirReadings .reading-clear{margin-top:.5rem}
  `;
  document.head.append(css);

  const form = details.querySelector('form');
  const fields = form.elements;
  const table = details.querySelector('table');
  const feedback = details.querySelector('.reading-feedback');
  const clear = details.querySelector('.reading-clear');
  const memory = new Map();
  const prefix = 'hope.airflow.lesson.readings.v1.';
  let activeRoom = '';
  let persistent = true;

  const now = new Date();
  fields.date.value = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function load(room) {
    if (memory.has(room)) return memory.get(room);
    try {
      const raw = localStorage.getItem(prefix + room);
      const rows = raw ? JSON.parse(raw) : [];
      if (Array.isArray(rows)) return rows.filter(row => row && /^\d{4}-\d{2}-\d{2}$/.test(row.date)
        && [row.minute, row.measured, row.model].every(Number.isFinite));
    } catch { persistent = false; }
    return memory.get(room) || [];
  }

  function save(rows) {
    try {
      if (rows.length) localStorage.setItem(prefix + activeRoom, JSON.stringify(rows));
      else localStorage.removeItem(prefix + activeRoom);
      memory.delete(activeRoom);
      persistent = true;
    } catch {
      memory.set(activeRoom, rows);
      persistent = false;
    }
  }

  function renderRows(rows) {
    const body = table.tBodies[0];
    body.replaceChildren();
    for (const row of rows) {
      const tr = body.insertRow();
      const date = tr.insertCell();
      date.textContent = row.date;
      const minute = document.createElement('small');
      minute.textContent = row.minute + ' min';
      date.append(minute);
      const difference = row.measured - row.model;
      for (const value of [row.measured, row.model, (difference > 0 ? '+' : '') + difference]) {
        tr.insertCell().textContent = String(value);
      }
    }
    table.hidden = clear.hidden = !rows.length;
  }

  function syncRoom() {
    if (panel.hidden || !details.open) return;
    const index = roomSelect.selectedIndex;
    const room = index >= 0 && window.hopeAirflowScene?.data().rooms[Number(roomSelect.value)];
    const existing = room && ['A', 'B'].includes(room.building);
    const key = existing ? room.building + '.' + room.id : '';
    if (activeRoom !== key) {
      fields.measured.value = fields.minute.value = '';
      feedback.textContent = '';
    }
    activeRoom = key;
    form.hidden = !existing;
    details.querySelector('.reading-room').textContent = existing
      ? 'Block ' + room.building + ' · ' + room.id + ' · readings stay on this device.'
      : 'Select a classroom in Block A or Block B to compare sensor readings from that room.';
    renderRows(existing ? load(activeRoom) : []);
  }

  details.addEventListener('toggle', syncRoom);
  roomSelect.addEventListener('change', syncRoom);
  new MutationObserver(syncRoom).observe(panel, {attributes: true, attributeFilter: ['hidden']});
  new MutationObserver(syncRoom).observe(roomSelect, {childList: true});
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === prefix + activeRoom) syncRoom();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    syncRoom();
    if (!activeRoom || !form.reportValidity()) return;
    const api = window.hopeAirflowCO2;
    const state = api.get();
    const minute = fields.minute.value === '' ? Math.floor(state.time / 6) / 10 : fields.minute.valueAsNumber;
    const measured = fields.measured.valueAsNumber;
    if (!Number.isFinite(minute) || minute < 0 || minute > state.horizonMinutes) {
      feedback.textContent = 'Choose a minute between 0 and ' + state.horizonMinutes + ' on this timeline.';
      return;
    }
    const calculated = api.ppmAtMinute(minute);
    if (!Number.isFinite(calculated)) {
      feedback.textContent = 'The model does not yet have a value for that minute.';
      return;
    }
    const date = fields.date.value;
    const rows = load(activeRoom).filter(row => row.date !== date || row.minute !== minute);
    rows.push({date, minute, measured, model: Math.round(calculated)});
    rows.sort((a, b) => b.date.localeCompare(a.date) || a.minute - b.minute);
    save(rows);
    renderRows(rows);
    feedback.textContent = 'Recorded at ' + minute + ' min' + (persistent ? ' on this device.' : ' for this session. Device storage is unavailable.');
    fields.measured.value = '';
  });

  clear.addEventListener('click', () => {
    syncRoom();
    if (!activeRoom) return;
    save([]);
    renderRows([]);
    feedback.textContent = 'Readings cleared for this room.';
  });
})();
