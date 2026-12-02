'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const plan = require('../docs/HOPE-3D-Arbeitspakete.json');
const ledger = require('../docs/qa/photo-positioning-audit-81.json');

const labels = {done: 'Abgeschlossen', waiting: 'Wartet auf Referenz', active: 'Als Nächstes', planned: 'Geplant'};
const packages = plan.phases.flatMap(phase => phase.packages);
const views = ledger.photos.filter(photo => photo.active !== false);
assert(packages.length && plan.phases.every(phase => phase.packages.length));
assert(packages.every(item => Object.hasOwn(labels, item.status)));
assert.equal(new Set(packages.map(item => item.title)).size, packages.length);
assert.equal(views.length, ledger.denominator);
for (const {photo} of [...plan.survey, ...plan.prioritySurvey]) {
  assert(views.some(view => view.key === photo.key), `Unknown active survey view: ${photo.key}`);
  assert(fs.existsSync(path.join(root, 'dist', photo.src)), `Missing survey photo: ${photo.src}`);
  for (const {x, y} of photo.marks || []) {
    assert(Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 100 && y >= 0 && y <= 100, 'Photo marks must be percentages');
  }
}

const escape = value => String(value).replace(/[&<>"]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[char]));
const count = (rows, status) => rows.filter(row => row.status === status).length;
const percent = (done, total) => Math.round(done / total * 100);
const meter = (label, done, total) => `<progress value="${done}" max="${total}" aria-label="${escape(label)}">${done} von ${total}</progress>`;
const done = count(packages, 'done');
const fieldChecks = plan.survey.filter(card => card.fieldStatus === 'open');
for (const item of packages.filter(item => item.reviewKey)) {
  assert(item.checks?.length && item.checks.every(check => check.done), item.title+' needs completed model checks');
  assert(fieldChecks.some(card => card.photo.key === item.reviewKey && card.model?.length), item.title+' needs published model values and field checks');
}
const latest = plan.latestPhoto;
assert(latest?.label && views.some(view => view.key === latest.key), 'Latest comparison needs an active photo and a link label');
const confirmed = count(views, 'good');
const phases = plan.phases.map(phase => {
  const complete = count(phase.packages, 'done');
  const total = phase.packages.length;
  const items = phase.packages.map(item => {
    let label = labels[item.status];
    if (item.checks?.length && ['active', 'waiting'].includes(item.status)) {
      const progress = `${item.checks.filter(check => check.done).length} von ${item.checks.length} geprüft`;
      label = item.status === 'waiting' ? `${progress} · ${label}` : progress;
    }
    if (item.reviewKey) label = 'Modell geprüft · Masse siehe unten';
    return `<li>${escape(item.title)}<span class="state ${item.status}">${label}</span></li>`;
  }).join('\n');
  return `<details class="phase"${phase.packages.some(item => item.status === 'active') ? ' open' : ''}>
<summary>${escape(phase.title)} <span class="phase-count">${complete} von ${total}</span></summary>
${meter(phase.title, complete, total)}
<ul>${items}</ul>
</details>`;
}).join('\n');

const survey = plan.survey.map(({title, photo, checks, note, model}) => {
  const instructions = checks.map(({label, instruction}) =>
    `<dt>${escape(label)}</dt><dd>${escape(instruction)}</dd>`
  ).join('\n');
  const dimensions = (model || []).map(({label, value}) =>
    `<dt>${escape(label)}</dt><dd>${escape(value)}</dd>`
  ).join('\n');
  return `<article class="survey-card">
<h3>${escape(title)}</h3>
<img src="${escape(photo.src)}" width="${photo.width}" height="${photo.height}" alt="${escape(photo.alt)}" loading="lazy" decoding="async">
<a href="./?align=${encodeURIComponent(photo.key)}&amp;lang=de" aria-label="Original mit Modell vergleichen · ${escape(title)}">Original mit Modell vergleichen</a>
${dimensions ? `<dl class="model-dimensions">${dimensions}</dl>` : ''}
<details class="field-checks"><summary>Messpunkte vor Ort</summary>
<dl>${instructions}</dl><p class="survey-note">${escape(note)}</p>
</details>
</article>`;
}).join('\n');

function measurementList(checks, language) {
  return `<dl class="measure-list">${checks.map(check =>
    `<dt>${escape(check.label)}</dt><dd>${escape(check[language])}</dd>`).join('\n')}</dl>`;
}

const prioritySurvey = plan.prioritySurvey.map(({id, title, titleEn, photo, reference, referenceEn, checks, evidence, evidenceEn}) => {
  const comparison = './?align=' + encodeURIComponent(photo.key) + '&amp;lang=';
  return `<article class="survey-card site-measurements" id="${escape(id)}">
<h3>${escape(title)}</h3>
<figure${photo.marks ? ' class="survey-portrait"' : ''}>
<img src="${escape(photo.src)}" width="${photo.width}" height="${photo.height}" alt="${escape(photo.alt)}" loading="lazy" decoding="async">
${(photo.marks || []).map(({label, x, y}) =>
  `<span class="survey-point" style="--point-x:${x}%;--point-y:${y}%" aria-hidden="true"><b>${escape(label)}</b></span>`).join('')}
</figure>
<p>${escape(reference)}</p>
${measurementList(checks, 'de')}
<p class="survey-note">${escape(evidence)}</p>
<a href="${comparison}de">Original mit Modell vergleichen</a>
<details class="field-checks" lang="en"><summary>English field instructions</summary>
<h4>${escape(titleEn)}</h4>
<p>${escape(referenceEn)}</p>
${measurementList(checks, 'en')}
<p class="survey-note">${escape(evidenceEn)}</p>
<a href="${comparison}en">Compare the original photo with the model</a>
</details>
</article>`;
}).join('\n');

const content = `<header><h1>Arbeitsfortschritt</h1><p class="release">HOPE 3D · Runde ${plan.round} · Version ${plan.version}</p></header>
<div class="metrics">
<section class="metric"><h2>Digitales Modell</h2><strong>${percent(done, packages.length)} %</strong>
${meter('Abgeschlossene Modellpakete', done, packages.length)}
<small>${done} von ${packages.length} Modellpaketen abgeschlossen</small>
<small>Messkarten für ${fieldChecks.length} Gebäude mit Dachkanten und Tankabständen.</small>
<a href="#messpunkte">Modellmasse und Messpunkte ansehen</a></section>
<section class="metric"><h2>Fotoabgleich</h2><strong>${percent(confirmed, views.length)} %</strong>
${meter('Bestätigte Fotoansichten', confirmed, views.length)}
<small>${confirmed} von ${views.length} Fotoansichten bei der letzten Sichtprüfung bestätigt</small>
<small>${count(views, 'needs_work')} vorläufige Kamerawinkel · ${count(views, 'unverified')} noch nicht eindeutig zugeordnet</small>
${confirmed < views.length ? '<a href="photo-abgleich.html?lang=de#field-checks">Offene Ansichten vor Ort prüfen</a>' : ''}</section>
</div>
<p class="next"><strong>Aktuelle Runde</strong>${escape(plan.next)} <a href="./?align=${encodeURIComponent(latest.key)}&amp;lang=de">${escape(latest.label)}</a></p>
<section aria-labelledby="messkarten">
<h2 id="messkarten">Messkarten für den Schulbesuch</h2>
<p class="survey-intro">Die markierten Punkte zeigen, wo die Messungen vor Ort anzusetzen sind.</p>
<div class="survey-grid">${prioritySurvey}</div>
</section>
<section aria-labelledby="phases"><h2 id="phases">Etappen</h2>
${phases}
</section>
<section class="survey" aria-labelledby="messpunkte">
<h2 id="messpunkte">Dächer und Regenwassertanks im Modell</h2>
<p class="survey-intro">Die Werte beschreiben die veröffentlichte Geometrie. Beim Nachmessen vor Ort die Endpunkte auf dem Foto markieren und für beide Dachhöhen denselben Höhenbezug wählen.</p>
<div class="survey-grid">${survey}</div>
</section>`;

const page = path.join(root, 'dist', 'arbeitsfortschritt.html');
const html = fs.readFileSync(page, 'utf8');
const slot = /(<!-- Progress content start -->)[\s\S]*?(<!-- Progress content end -->)/;
assert.match(html, slot);
fs.writeFileSync(page, html.replace(slot, (_, start, end) => `${start}\n${content}\n${end}`));
console.log(`Modellpakete ${done}/${packages.length}, offene Feldkontrollen an ${fieldChecks.length} Gebäuden. Fotoabgleich ${confirmed}/${views.length}`);
