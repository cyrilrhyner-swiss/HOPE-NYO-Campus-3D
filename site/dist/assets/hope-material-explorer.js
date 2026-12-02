/* Quantities and calculations use the existing public project reference data. */
(function (root) {
  'use strict';
  const labels = {
  "en": {
    "reviewed": "Reference data reviewed",
    "title": "Quantities & reference costs",
    "intro": "Explore a quantity using the public BOQ unit rates.",
    "item": "Budget item",
    "quantity": "Quantity to explore",
    "unitRate": "Source unit rate",
    "subtotal": "Reference subtotal",
    "planQuantity": "Plan / BOQ quantity",
    "reset": "Use reference quantity",
    "locate": "Locate this item type in 3D",
    "scope": "View source and scope",
    "list": "View the reference quantities",
    "unknown": "Enter a whole quantity of zero or more.",
    "note": "Unit rates come from the original BOQ. Current delivery, installation and supplier prices still need confirmation.",
    "selected": "Selected items subtotal",
    "scopeNote": "This list covers the listed furniture and service items. The overall construction budget is shown under Classrooms.",
    "desks": "Pupil desks",
    "teacher": "Teacher furniture sets",
    "gutters": "Rain gutters",
    "downpipe": "Downpipes",
    "electrical": "Electrical works",
    "lightning": "Lightning protection",
    "handwash": "Handwashing post",
    "deskUnit": "double desks",
    "teacherUnit": "table + chair sets",
    "gutterUnit": "sections of 2.4 m",
    "pipeUnit": "BOQ pieces",
    "packageUnit": "packages",
    "classrooms": "Classroom furniture from the design",
    "sourceQuantity": "Quantity in original BOQ",
    "summary": "Reference item quantities",
    "rate": "Unit rate",
    "cost": "Subtotal",
    "readMore": "Original BOQ references are shown below each item."
  },
  "de": {
    "reviewed": "Referenzdaten geprüft",
    "title": "Mengen und Richtkosten",
    "intro": "Prüfe eine Menge mit den öffentlichen Einheitspreisen der Baukostenliste.",
    "item": "Kostenposition",
    "quantity": "Menge für den Vergleich",
    "unitRate": "Einheitspreis der Quelle",
    "subtotal": "Richtkostensumme",
    "planQuantity": "Plan- / BOQ-Menge",
    "reset": "Referenzmenge verwenden",
    "locate": "Bauteiltyp in 3D ansehen",
    "scope": "Quelle und Umfang ansehen",
    "list": "Referenzmengen ansehen",
    "unknown": "Gib eine ganze Zahl ab null ein.",
    "note": "Die Einheitspreise stammen aus der ursprünglichen Baukostenliste. Aktuelle Liefer-, Montage- und Anbieterpreise sind noch zu bestätigen.",
    "selected": "Zwischensumme dieser Positionen",
    "scopeNote": "Diese Liste umfasst die aufgeführten Möbel- und Installationspositionen. Das Gesamtbaubudget findest du unter Klassenzimmer.",
    "desks": "Schülerpulte",
    "teacher": "Lehrermöbel-Sets",
    "gutters": "Regenrinnen",
    "downpipe": "Fallrohre",
    "electrical": "Elektroinstallation",
    "lightning": "Blitzschutz",
    "handwash": "Handwaschstation",
    "deskUnit": "Doppelpulte",
    "teacherUnit": "Sets aus Tisch und Stuhl",
    "gutterUnit": "Abschnitte zu 2.4 m",
    "pipeUnit": "BOQ-Stücke",
    "packageUnit": "Pakete",
    "classrooms": "Klassenmöbel aus dem Entwurf",
    "sourceQuantity": "Menge der ursprünglichen Baukostenliste",
    "summary": "Mengen der Referenzpositionen",
    "rate": "Einheitspreis",
    "cost": "Zwischensumme",
    "readMore": "Die Original-BOQ-Referenzen stehen unter jeder Position."
  },
  "fr": {
    "reviewed": "Données de référence vérifiées",
    "title": "Quantités et coûts de référence",
    "intro": "Explorez une quantité avec les prix unitaires du devis quantitatif public.",
    "item": "Poste budgétaire",
    "quantity": "Quantité à explorer",
    "unitRate": "Prix unitaire de référence",
    "subtotal": "Sous-total de référence",
    "planQuantity": "Quantité du projet / devis",
    "reset": "Utiliser la quantité de référence",
    "locate": "Repérer ce type d’élément en 3D",
    "scope": "Voir la source et le contenu",
    "list": "Voir les quantités de référence",
    "unknown": "Saisissez un nombre entier positif ou nul.",
    "note": "Les prix unitaires proviennent du devis initial. Les prix actuels de livraison, de pose et des fournisseurs restent à confirmer.",
    "selected": "Sous-total de ces postes",
    "scopeNote": "Cette liste couvre le mobilier et les installations indiqués. Le budget global de construction figure sous Salles de classe.",
    "desks": "Tables des élèves",
    "teacher": "Ensembles de mobilier enseignant",
    "gutters": "Gouttières",
    "downpipe": "Descentes d’eau pluviale",
    "electrical": "Installation électrique",
    "lightning": "Protection contre la foudre",
    "handwash": "Poste de lavage des mains",
    "deskUnit": "tables doubles",
    "teacherUnit": "ensembles table et chaise",
    "gutterUnit": "sections de 2,4 m",
    "pipeUnit": "pièces du devis",
    "packageUnit": "ensembles",
    "classrooms": "Mobilier des classes selon le projet",
    "sourceQuantity": "Quantité du devis initial",
    "summary": "Quantités des postes de référence",
    "rate": "Prix unitaire",
    "cost": "Sous-total",
    "readMore": "Les références du devis initial figurent sous chaque poste."
  },
  "es": {
    "reviewed": "Datos de referencia revisados",
    "title": "Cantidades y costes de referencia",
    "intro": "Explora una cantidad con los precios unitarios del presupuesto público.",
    "item": "Partida presupuestaria",
    "quantity": "Cantidad que explorar",
    "unitRate": "Precio unitario de referencia",
    "subtotal": "Subtotal de referencia",
    "planQuantity": "Cantidad del proyecto / presupuesto",
    "reset": "Usar la cantidad de referencia",
    "locate": "Localizar este tipo de elemento en 3D",
    "scope": "Ver la fuente y el alcance",
    "list": "Ver las cantidades de referencia",
    "unknown": "Introduce un número entero igual o mayor que cero.",
    "note": "Los precios unitarios proceden del presupuesto inicial. Los precios actuales de entrega, instalación y proveedores están pendientes de confirmar.",
    "selected": "Subtotal de estas partidas",
    "scopeNote": "Esta lista incluye el mobiliario y las instalaciones indicados. El presupuesto global de construcción figura en Aulas.",
    "desks": "Pupitres",
    "teacher": "Conjuntos de mobiliario docente",
    "gutters": "Canalones",
    "downpipe": "Bajantes pluviales",
    "electrical": "Instalación eléctrica",
    "lightning": "Protección contra rayos",
    "handwash": "Puesto de lavado de manos",
    "deskUnit": "pupitres dobles",
    "teacherUnit": "conjuntos de mesa y silla",
    "gutterUnit": "tramos de 2,4 m",
    "pipeUnit": "piezas del presupuesto",
    "packageUnit": "paquetes",
    "classrooms": "Mobiliario de las aulas según el diseño",
    "sourceQuantity": "Cantidad del presupuesto inicial",
    "summary": "Cantidades de las partidas de referencia",
    "rate": "Precio unitario",
    "cost": "Subtotal",
    "readMore": "Las referencias del presupuesto inicial aparecen debajo de cada partida."
  }
};
  const definitions = [
    {key:'desks', unit:'deskUnit', topic:'furniture'},
    {key:'teacher', unit:'teacherUnit', topic:'furniture'},
    {key:'gutters', unit:'gutterUnit', topic:'services', quantity:33},
    {key:'downpipe', unit:'pipeUnit', topic:'services', quantity:12},
    {key:'electrical', unit:'packageUnit', topic:'services', quantity:1},
    {key:'lightning', unit:'packageUnit', topic:'services', quantity:1},
    {key:'handwash', unit:'packageUnit', topic:'services', quantity:1}
  ];
  function references(project) {
    if (!project?.items || !project?.facts) return [];
    return definitions.map(definition => {
      const entry = project.items[definition.key];
      const quantity = definition.quantity ?? entry.perRoom * project.facts.expansionRooms;
      return {...definition, quantity, entry, subtotal:entry.amount * quantity};
    });
  }
  function calculate(project, key, quantity) {
    const row = references(project).find(item => item.key === key);
    const amount = Number(quantity);
    if (!row || quantity === '' || !Number.isSafeInteger(amount) || amount < 0) return null;
    const total = row.entry.amount * amount;
    return Number.isFinite(total) ? {key, quantity:amount, unitRate:row.entry.amount, amount:total, source:row.entry.cell} : null;
  }
  root.HopeMaterialQuantities = Object.freeze({references, calculate});
  const doc = root.document, project = root.HopeProjectData;
  if (!doc || !project || root.hopeMaterialExplorer) return;
  const support = doc.getElementById('hopeSupportPanel');
  if (!support) return;
  let currentKey = 'desks', currentQuantity = 69;
  const rows = references(project);
  const language = () => Object.hasOwn(labels, root.hopeLanguage?.get()) ? root.hopeLanguage.get() : 'en';
  const t = key => labels[language()][key];
  const money = value => 'RWF ' + new Intl.NumberFormat(language() === 'de' ? 'de-CH' : language(), {maximumFractionDigits:0}).format(value);
  const el = id => doc.getElementById(id);
  const details = doc.createElement('details');
  details.id = 'hopeMaterialExplorer';
  details.setAttribute('translate', 'no');
  details.innerHTML = '<summary id="hopeMaterialTitle"></summary><p id="hopeMaterialIntro"></p><label class="materialField"><span id="hopeMaterialItemLabel"></span><select id="hopeMaterialItem" aria-labelledby="hopeMaterialItemLabel"></select></label><p id="hopeMaterialReference"></p><label class="materialField"><span id="hopeMaterialQuantityLabel"></span><input type="number" id="hopeMaterialQuantity" min="0" step="1" inputmode="numeric" aria-labelledby="hopeMaterialQuantityLabel" aria-describedby="hopeMaterialUnit"></label><p id="hopeMaterialUnit"></p><button type="button" id="hopeMaterialReset"></button><dl class="materialCalculation"><div><dt id="hopeMaterialRateLabel"></dt><dd id="hopeMaterialRate"></dd></div><div><dt id="hopeMaterialSubtotalLabel"></dt><dd id="hopeMaterialSubtotal" role="status"></dd></div></dl><p id="hopeMaterialSource"></p><p id="hopeMaterialNote"></p><div class="materialActions"><button type="button" id="hopeMaterialLocate"></button><button type="button" id="hopeMaterialScope"></button></div><details class="materialReferences"><summary id="hopeMaterialListTitle"></summary><p id="hopeMaterialListNote"></p><div id="hopeMaterialList"></div><p id="hopeMaterialListTotal"></p><p id="hopeMaterialListScope"></p></details>';
  const place = support.querySelector('.supportPolicy');
  if (place) place.before(details); else support.appendChild(details);
  for (const row of rows) {
    const option = doc.createElement('option'); option.value = row.key; el('hopeMaterialItem').appendChild(option);
  }
  const style = doc.createElement('style');
  style.textContent = `
    #hopeSupportPanel #hopeMaterialExplorer {padding:12px;border:1px solid #b0cbb8;border-radius:10px;background:#edf5ee;margin:14px 0;font-size:14px;}
    #hopeSupportPanel #hopeMaterialExplorer summary {font-size:15px;min-height:30px;font-weight:650;}
    #hopeSupportPanel #hopeMaterialExplorer p {font-size:14px;line-height:1.5;overflow-wrap:anywhere;}
    #hopeSupportPanel #hopeMaterialExplorer .materialField {display:grid;gap:6px;margin:12px 0 4px;}
    #hopeSupportPanel #hopeMaterialExplorer :is(select,input,button) {min-height:44px;font-size:14px;}
    #hopeSupportPanel #hopeMaterialExplorer .materialField :is(select,input) {width:100%;max-width:100%;border:1px solid #a4bcae;border-radius:8px;padding:8px;background:white;color:#173e32;box-sizing:border-box;}
    #hopeSupportPanel .materialCalculation {margin:14px 0;padding:12px;background:white;border-radius:8px;}
    #hopeSupportPanel .materialCalculation>div {display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px 12px;margin:8px 0;}
    #hopeSupportPanel .materialCalculation dd {margin:0;font-weight:700;font-variant-numeric:tabular-nums;}
    #hopeSupportPanel #hopeMaterialSubtotal {font-size:20px;color:#17614b;}
    #hopeSupportPanel .materialActions {display:grid;gap:8px;}
    #hopeSupportPanel #hopeMaterialList article {border-top:1px solid #bbd0c0;padding:12px 0;}
    #hopeSupportPanel #hopeMaterialList article button {font-weight:650;text-align:left;width:100%;}
    #hopeSupportPanel #hopeMaterialList article p {margin:5px 0;}
    #hopeSupportPanel #hopeMaterialSource,#hopeSupportPanel #hopeMaterialReference {color:#52695e;font-size:13px;}
    #hopeSupportPanel #hopeMaterialListTotal {font-weight:650;}
  `;
  doc.head.appendChild(style);
  function renderCalculation() {
    const row = rows.find(item => item.key === currentKey);
    const value = calculate(project, currentKey, currentQuantity);
    el('hopeMaterialRate').textContent = money(row.entry.amount);
    el('hopeMaterialSubtotal').textContent = value ? money(value.amount) : t('unknown');
    el('hopeMaterialQuantity').setAttribute('aria-invalid', String(!value));
    el('hopeMaterialReference').textContent = t('planQuantity') + ' · ' + row.quantity + ' ' + t(row.unit);
    el('hopeMaterialUnit').textContent = t(row.unit);
    const reviewDate = new Intl.DateTimeFormat(language() === 'de' ? 'de-CH' : language(), {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(project.source.reviewed + 'T12:00:00Z'));
    el('hopeMaterialSource').textContent = 'BOQ CLASSROOM · ' + row.entry.cell + ' · ' + t('reviewed') + ' ' + reviewDate;
  }
  function render() {
    details.lang = language() === 'de' ? 'de-CH' : language();
    const fields = {hopeMaterialTitle:'title', hopeMaterialIntro:'intro', hopeMaterialItemLabel:'item', hopeMaterialQuantityLabel:'quantity', hopeMaterialReset:'reset', hopeMaterialRateLabel:'unitRate', hopeMaterialSubtotalLabel:'subtotal', hopeMaterialNote:'note', hopeMaterialLocate:'locate', hopeMaterialScope:'scope', hopeMaterialListTitle:'list', hopeMaterialListNote:'readMore', hopeMaterialListScope:'scopeNote'};
    for (const [id, key] of Object.entries(fields)) el(id).textContent = t(key);
    for (const option of el('hopeMaterialItem').options) option.textContent = t(option.value);
    el('hopeMaterialItem').value = currentKey;
    el('hopeMaterialQuantity').value = currentQuantity;
    const list = el('hopeMaterialList'); list.replaceChildren();
    for (const row of rows) {
      const article = doc.createElement('article');
      const name = doc.createElement('button'); name.type = 'button'; name.textContent = t(row.key);
      name.addEventListener('click', () => {select(row.key); el('hopeMaterialQuantity').focus();});
      const quantity = doc.createElement('p'); quantity.textContent = row.quantity + ' ' + t(row.unit);
      const cost = doc.createElement('p'); cost.textContent = money(row.entry.amount) + ' × ' + row.quantity + ' = ' + money(row.subtotal);
      const source = doc.createElement('p'); source.textContent = 'BOQ CLASSROOM · ' + row.entry.cell;
      article.append(name, quantity, cost, source); list.appendChild(article);
    }
    el('hopeMaterialListTotal').textContent = t('selected') + ' · ' + money(rows.reduce((sum, row) => sum + row.subtotal, 0));
    renderCalculation();
  }
  function select(key) {
    const row = rows.find(item => item.key === key);
    if (!row) return;
    currentKey = key; currentQuantity = row.quantity;
    render();
  }
  function locate() {
    const row = rows.find(item => item.key === currentKey);
    root.hopeSupportSchool.applySettings({topic:row.topic, item:row.topic === 'furniture' ? currentKey : 'desks', service:row.topic === 'services' ? currentKey : 'gutters', count:3, basis:'unit'});
  }
  function open(key = 'desks') {
    root.hopeSupportSchool.openExpansion();
    select(key);
    details.open = true;
    details.scrollIntoView?.({block:'nearest'});
    el('hopeMaterialTitle').focus?.({preventScroll:true});
  }
  el('hopeMaterialItem').addEventListener('change', event => select(event.target.value));
  el('hopeMaterialQuantity').addEventListener('input', event => {currentQuantity = event.target.value; renderCalculation();});
  el('hopeMaterialReset').addEventListener('click', () => select(currentKey));
  el('hopeMaterialLocate').addEventListener('click', () => {locate(); details.open = false; el('hopeSupportSelectionTitle').scrollIntoView?.({block:'nearest'});});
  el('hopeMaterialScope').addEventListener('click', () => {locate(); root.hopeModelPriceLabels?.showInclusions();});
  root.hopeLanguage?.subscribe(render);
  root.hopeMaterialExplorer = Object.freeze({open, get:() => ({open:details.open && !support.hidden, key:currentKey, quantity:currentQuantity, calculation:calculate(project, currentKey, currentQuantity)}), references:() => references(project)});
  select('desks');
})(typeof window === 'undefined' ? globalThis : window);
