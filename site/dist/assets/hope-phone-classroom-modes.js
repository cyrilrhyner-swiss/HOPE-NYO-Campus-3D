/* Quick phone controls use the simulation's own inputs, buttons and live readings. */
(() => {
  'use strict';
  const doc = document, body = doc.body;
  const byId = id => doc.getElementById(id);
  const modes = [];
  function add(parent, tag, className, text) {
    const item = doc.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    parent.appendChild(item);
    return item;
  }
  function mode(panelId, name) {
    const panel = byId(panelId);
    if (!panel || panel.querySelector('.hopePhoneQuickControls')) return null;
    const group = add(panel, 'section', 'hopePhoneQuickControls phoneModeQuick');
    group.setAttribute('aria-label', name+' quick controls');
    const live = add(group,'div','phoneModeStatus');
    const grid = add(group,'div','phoneModeGrid');
    const items = [];
    // A fixed placeholder makes the original label/control order reversible on
    // resize, mode switch and full settings, without re-creating native listeners.
    function slot(id, destination) {
      const source = byId(id);
      if (!source) return;
      const marker = doc.createComment('phone control '+id);
      source.before(marker);
      items.push({source,marker,destination});
    }
    function field(id, caption) {
      const label = add(grid,'label','phoneModeField');
      add(label,'span','phoneModeCaption',caption);
      slot(id,label);
    }
    function button(id) { slot(id,grid); }
    function metric(id, label) {
      const wrap = add(live,'span','phoneModeMetric');
      slot(id,wrap);
      if (label) add(wrap,'small','phoneModeMetricUnit',label);
    }
    function menu(caption, choices, actionLabel='Change view…') {
      const label = add(grid,'label','phoneModeField');
      add(label,'span','phoneModeCaption',caption);
      const select = add(label,'select');
      const prompt = add(select,'option','',actionLabel);
      prompt.value = '';
      prompt.disabled = true;
      choices.forEach(([title,selector]) => {
        const option = add(select,'option','',title);
        option.value = selector;
      });
      select.value = '';
      select.addEventListener('change',() => {
        if (!select.value) return;
        const source = panel.querySelector(select.value);
        if (source && !source.disabled) source.click();
        select.value = '';
      });
      return select;
    }
    const entry = {panel,items,active:false};
    modes.push(entry);
    return {field,button,metric,menu,grid,live,slot};
  }
  const air = mode('hopeAirPanel','Airflow');
  if (air) {
    air.metric('hopeAirPPM');
    air.metric('hopeAirTime');
    air.metric('hopeAirOpeningCount');
    const lesson = add(air.grid,'div','phoneAirLesson');
    air.slot('hopeAirLessonStart',lesson);
    const scrub = add(lesson,'label','phoneModeField phoneLessonSeek');
    add(scrub,'span','phoneModeCaption','Lesson time');
    air.slot('hopeAirLessonSeek',scrub);
    air.menu('Classroom view',[
      ['Desk height','#hopeAirDeskView'],['Overhead','#hopeAirOverheadView']
    ]);
    const openings = air.menu('Opening preset',[
      ['Close windows & doors','#hopeAirPreset_closed'],['One rear window · doors closed','#hopeAirPreset_one'],
      ['Two same-side · doors closed','#hopeAirPreset_same'],['Two opposite · doors closed','#hopeAirPreset_cross'],
      ['Four windows · keep door settings','#hopeAirOpenAll']
    ],'Choose openings…');
    const doors = air.menu('Doors',[
      ['Rear door','#hopeAirDoor0'],['Courtyard door','#hopeAirDoor1']
    ],'Both closed');
    function labelOpenings() {
      const windows = [0,1,2,3].map(i => byId('hopeAirWindow'+i)?.getAttribute('aria-pressed') === 'true');
      const count = windows.filter(Boolean).length;
      const wording = count === 0 ? 'Windows closed' : count === 2 ?
        (windows.slice(0,2).some(Boolean) && windows.slice(2).some(Boolean) ? 'Two opposite' : 'Two same-side') :
        count === 1 ? 'One window' : count+' windows';
      if(openings.options[0].textContent !== wording) openings.options[0].textContent = wording;
      const rear = byId('hopeAirDoor0')?.getAttribute('aria-pressed') === 'true';
      const courtyard = byId('hopeAirDoor1')?.getAttribute('aria-pressed') === 'true';
      const doorLabel = rear && courtyard ? 'Both open' : rear ? 'Rear open' : courtyard ? 'Courtyard open' : 'Both closed';
      if (doors.options[0].textContent !== doorLabel) doors.options[0].textContent = doorLabel;
      for (const option of Array.from(doors.options).slice(1)) {
        const source = byId(option.value.slice(1));
        const open = source.getAttribute('aria-pressed') === 'true';
        const label = (open?'Close ':'Open ')+(source.id === 'hopeAirDoor0'?'rear':'courtyard')+' door';
        if (option.textContent !== label) option.textContent = label;
      }
    }
    const openingState = new MutationObserver(labelOpenings);
    for (const id of ['hopeAirDoor0','hopeAirDoor1','hopeAirWindow0','hopeAirWindow1','hopeAirWindow2','hopeAirWindow3']) {
      const node = byId(id);
      if (node) openingState.observe(node,{attributes:true,attributeFilter:['aria-pressed']});
    }
    labelOpenings();
  }
  const evacuation = mode('hopeEvacPanel','Evacuation');
  if (evacuation) {
    evacuation.metric('hopeEvacArrived','assembled');
    evacuation.metric('hopeEvacWaiting','waiting');
    evacuation.metric('hopeEvacElapsed');
    evacuation.field('hopeEvacPreset','Population');
    evacuation.field('hopeEvacExits','Exit preset');
    evacuation.field('hopeEvacSpeed','Speed');
    evacuation.button('hopeEvacReset');
  }
  const living = mode('hopeLivingPanel','Living School');
  if (living) {
    living.slot('hopeLivingActivitySummary',living.live);
    living.field('hopeLivingScenario','School scenario');
    living.field('hopeLivingActivity','Activity');
    living.field('hopeLivingZone','Area');
    living.button('hopeLivingRestart');
  }
  const construction = mode('hopeConstructionPanel','Construction');
  if (construction) {
    construction.metric('hopeConstructionPhase');
    construction.metric('hopeConstructionPercent');
    construction.button('hopeConstructionPrevious');
    construction.button('hopeConstructionNext');
    construction.field('hopeConstructionProgress','Timeline');
    construction.menu('Camera',[
      ['Aerial','[data-construction-camera="aerial"]'],['Front','[data-construction-camera="front"]'],
      ['Side','[data-construction-camera="side"]'],['Wall art','[data-construction-camera="graffiti"]'],
      ['Inside','[data-construction-camera="interior"]']
    ]);
  }
  // Keep the same live notice readable when the evacuation panel is minimized.
  const doorNotice=byId('hopeEvacDoorPreviewStatus'),stage=byId('main');
  const noticeHome=doorNotice && doc.createComment('evacuation door preview status');
  if(doorNotice)doorNotice.before(noticeHome);
  function sync() {
    const quick = body.classList.contains('hopePhoneSim') && body.dataset.hopePhoneSheet === 'quick';
    if(doorNotice && evacuation){
      const panel=byId('hopeEvacPanel');
      const stageOnly=!panel.hidden && body.classList.contains('hopePhoneSim') && body.dataset.hopePhoneSheet==='model';
      const target=stageOnly&&stage ? stage : quick&&!panel.hidden ? evacuation.live : null;
      if(target && doorNotice.parentNode!==target)target.appendChild(doorNotice);
      else if(!target && doorNotice.parentNode!==noticeHome.parentNode)noticeHome.after(doorNotice);
    }
    for (const mode of modes) {
      const active = quick && !mode.panel.hidden;
      if (mode.active === active) continue;
      mode.active = active;
      for (const {source,marker,destination} of mode.items) {
        if (active) destination.appendChild(source);
        else marker.after(source);
      }
    }
  }
  const observer = new MutationObserver(sync);
  observer.observe(body,{attributes:true,attributeFilter:['class','data-hope-phone-sheet']});
  for (const {panel} of modes) observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
  sync();
})();
