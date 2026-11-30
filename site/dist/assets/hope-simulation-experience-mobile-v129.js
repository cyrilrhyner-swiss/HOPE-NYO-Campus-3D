/* Presentation only: keep the original simulation controls, state and calculations. */
(function(root){
 'use strict';
 const doc=root.document,el=id=>doc.getElementById(id);
 if(!doc||el('hopeSimulationExperience'))return;
 const sourceText=node=>node?(root.hopeLanguage?.sourceText(node)??node.textContent):'';
 const marker=doc.createElement('meta');marker.id='hopeSimulationExperience';doc.head.appendChild(marker);
 const svg=body=>'<svg viewBox="0 0 240 130" fill="none" aria-hidden="true">'+body+'</svg>';
 const drawings={
  desks:'<path d="m40 55 110-27 54 32-109 30Z" fill="#d9b68b" stroke="#9c7551" stroke-width="2"/><path d="M40 55v42m55-8v26m109-55v39m-54-71v26" stroke="#92684c" stroke-width="5"/><path d="m59 93 105-26 23 14-105 27Z" fill="#cb9d6e" stroke="#9c7551" stroke-width="2"/><path d="M82 108v14m105-41v22" stroke="#92684c" stroke-width="4"/>',
  teacher:'<path d="m35 51 93-23 57 32-95 26Z" fill="#d9b68b" stroke="#9c7551" stroke-width="2"/><path d="M35 51v49m55-14v33m95-59v48" stroke="#92684c" stroke-width="5"/><path d="M159 83V46l29-8 14 8v38l-30 9Z" fill="#a88361" stroke="#77583f" stroke-width="2"/><path d="m159 83 14 10 29-9-12-10Z" fill="#cba178"/><path d="M173 93v24m29-33v25" stroke="#77583f" stroke-width="4"/>',
  boards:'<path d="m37 30 155-12 17 8v84l-158 9-14-8Z" fill="#a07d55"/><path d="m47 38 151-11v74L47 110Z" fill="#315b4a"/><path d="m67 61 89-7m-89 20 67-5m-67 19 106-8" stroke="#d9e4c8" stroke-width="3" stroke-linecap="round"/><path d="m51 116 158-10 8 6-158 10Z" fill="#c7a67b"/>',
  shelves:'<path d="m63 20 110-8 15 9v96l-111 7-14-9Z" fill="#b68e62" stroke="#8d6b49" stroke-width="2"/><path d="m74 30 103-7v83l-103 6Z" fill="#7f6047"/><path d="m74 57 103-7m-103 35 103-7" stroke="#d4ae7f" stroke-width="6"/><path d="m84 31 6 22m6-23 5 22m7-24 5 23m12-25 3 24m8-25 5 24m10-25 5 23" stroke="#739685" stroke-width="7"/><path d="m87 66 4 15m7-17 3 16m10-17 5 17m15-18 4 16m15-18 3 17" stroke="#c7a252" stroke-width="8"/><path d="m145 92 18-1v13l-18 2Z" fill="#6799a1"/><path d="m148 91-2-10m9 9 1-13m4 12 5-10" stroke="#e0c879" stroke-width="3"/>',
  classrooms:'<path d="m35 68 83-35 91 33-83 36Z" fill="#dbc6a8"/><path d="M35 68V34l83-25v24M209 66V32L118 9" stroke="#bca88b" stroke-width="5"/><path d="m49 40 20-6v24l-20 7Zm32-10 20-6v24l-20 7Z" fill="#9dc9d1" stroke="#3c798a" stroke-width="3"/><path d="m142 28 41 15v22l-41-14Z" fill="#315b4a"/><path d="m69 73 36-14 27 10-37 15Zm57 20 34-14 24 9-35 16Z" fill="#b48b60" stroke="#8e6b47" stroke-width="2"/><path d="M69 73v15m26-4v14m31-5v17m23-6v15" stroke="#8e6b47" stroke-width="3"/>',
  services:'<path d="M51 68V37c0-13 45-13 45 0v31c0 13-45 13-45 0Z" fill="#98babe" stroke="#507c82" stroke-width="2"/><ellipse cx="73.5" cy="37" rx="22.5" ry="9" fill="#bed4d0" stroke="#507c82" stroke-width="2"/><path d="M96 57h28v27h24" stroke="#568ba6" stroke-width="5" stroke-linejoin="round"/><path d="M155 27h30m-15 0v16" stroke="#8f784f" stroke-width="3"/><path d="m151 58 10-16h18l10 16Z" fill="#d0af61"/><ellipse cx="170" cy="61" rx="14" ry="5" fill="#fae5a6"/><path d="m164 75-10 19m16-17v24m7-26 10 18" stroke="#e5c777" stroke-width="3" stroke-linecap="round"/>'
 };
 // Give the school model more room while a simulation is open; the toggle is reversible.
 const caption=doc.createElement('aside');caption.id='hopeSimSceneCaption';caption.hidden=true;
 caption.innerHTML='<div><span class="simSceneEyebrow">EXPLORE IN 3D</span><strong></strong><span class="simSceneHint"></span><span class="simSceneAirLegend" hidden><span><i style="color:#32aabe">➜</i> Incoming</span><span><i style="color:#e7a35e">➜</i> Outgoing</span></span></div><nav class="simViewControls" aria-label="Move the 3D view" title="Drag to rotate; choose Pan to move. Two fingers move and zoom."><button type="button" data-sim-view-mode="orbit" aria-pressed="true" title="Drag to rotate the model">Orbit</button><button type="button" data-sim-view-mode="pan" aria-pressed="false" title="Drag to move the model across the screen">Pan</button><button type="button" data-sim-zoom="-1" aria-label="Zoom out">−</button><button type="button" data-sim-zoom="1" aria-label="Zoom in">+</button><select aria-label="Fit the 3D view" title="Fit a view or show the model tools"><option value="">Views</option><option value="campus">Campus</option><option value="classroom">Classroom</option><option value="assembly">Assembly</option><option value="tools">Show model tools</option></select><small>Drag to rotate · two fingers to move &amp; zoom</small></nav><button class="simModelToolsButton" type="button" aria-pressed="false" title="Show the full model tools">Tools</button>';
 doc.body.appendChild(caption);
 const tools=caption.querySelector('.simModelToolsButton');
 const viewControls=caption.querySelector('.simViewControls');
 function syncTools(){const shown=doc.body.classList.contains('simModelToolsVisible');tools.setAttribute('aria-pressed',String(shown));tools.textContent=shown?'Hide tools':'Tools';tools.setAttribute('aria-label',shown?'Hide model tools':'Show model tools');viewControls.querySelector('[value="tools"]').textContent=shown?'Hide model tools':'Show model tools';}
 function toggleTools(){doc.body.classList.toggle('simModelToolsVisible');syncTools();}
 tools.addEventListener('click',toggleTools);
 // Keep keyboard navigation inside camera controls, including the native Views menu.
 // The core capture-phase keyup still clears any movement held before focus arrived.
 for(const type of ['keydown','keyup'])caption.addEventListener(type,event=>event.stopPropagation());
 function syncViewMode(){const mode=root.hopeSimulationView?.get?.().mode||'orbit';for(const b of viewControls.querySelectorAll('[data-sim-view-mode]'))b.setAttribute('aria-pressed',String(b.dataset.simViewMode===mode));viewControls.querySelector('small').textContent=mode==='pan'?'Drag to move · two fingers to move & zoom':'Drag to rotate · two fingers to move & zoom';}
 root.addEventListener?.('hope-simulation-view-change',syncViewMode);
 for(const b of viewControls.querySelectorAll('[data-sim-view-mode]'))b.addEventListener('click',()=>{root.hopeSimulationView?.setMode?.(b.dataset.simViewMode);syncViewMode();});
 for(const b of viewControls.querySelectorAll('[data-sim-zoom]'))b.addEventListener('click',()=>root.hopeSimulationView?.zoom?.(Number(b.dataset.simZoom)));
 viewControls.querySelector('select').addEventListener('change',event=>{if(event.target.value==='tools')toggleTools();else root.hopeSimulationView?.setPreset?.(event.target.value);event.target.value='';syncViewMode();});
 const panels=[['hopeSunPanel','Simulation studio','Choose an experience to begin.'],['hopeEvacPanel','Evacuation','Follow the pupils to the assembly square.'],['hopeAirPanel','Airflow & CO₂','Tap windows and doors to compare openings.'],['hopeConstructionPanel','Construction','Explore the building, one phase at a time.'],['hopeLivingPanel','Living school','See the courtyard come to life.'],['hopeRainPanel','Rainwater','Follow rainfall from the roof to the tanks.'],['hopeLightPanel','Lighting','Explore daylight and classroom lighting.'],['hopeSupportPanel','Support our school','Take a closer look at the proposed classrooms.']];
 let activeId='';
 // Minimize the controls without losing the quickest way to pause the model.
 // Each compact button forwards one click to the original simulation control.
 const playbackIds={hopeEvacPanel:'hopeEvacPlay',hopeAirPanel:'hopeAirPlay',hopeConstructionPanel:'hopeConstructionPlay',hopeLivingPanel:'hopeLivingPlay',hopeSunPanel:'hopeSunPlay'};
 const playbackSource=panel=>playbackIds[panel.id]?el(playbackIds[panel.id]):panel.id==='hopeRainPanel'?panel.querySelector('[data-act="pause"]'):null;
 function syncMinimizedPlayback(panel,title){
  const button=panel.querySelector('.simMinimizedPlayback');if(!button)return;
  const source=playbackSource(panel),available=!!source&&(panel.id!=='hopeSunPanel'||!!el('hopeSolarControls')?.open);
  button.hidden=!available;if(!available)return;
  const sourceLabel=(window.hopeLanguage?.sourceText(source) ?? source.textContent).trim(),paused=/pause/i.test(sourceLabel),label=/preparing/i.test(sourceLabel)?'Preparing…':paused?'Pause':/replay/i.test(sourceLabel)?'Replay':/resume/i.test(sourceLabel)||panel.id==='hopeRainPanel'?'Resume':'Play';
  if(sourceText(button)!==label)button.textContent=label;
  if(button.disabled!==!!source.disabled)button.disabled=!!source.disabled;
  if(button.getAttribute('aria-label')!==label+' '+title)button.setAttribute('aria-label',label+' '+title);
  if(button.getAttribute('aria-pressed')!==String(paused))button.setAttribute('aria-pressed',String(paused));
 }

 // On phones a full-height controls panel covers the model. Keep playback visible
 // in a compact sheet and let the user expand the same controls when needed.
 function mobileToggle(panel,title){
  const nav=panel.querySelector('.simNavigation')||(panel.id==='hopeSunPanel'&&panel.querySelector('.simHubHero'));if(!nav)return;
  const back=nav.querySelector('.simBack,.simSolarBack');if(back){back.dataset.compactLabel='← Sims';back.setAttribute('aria-label','All simulations');back.setAttribute('title','All simulations');}
  let button=nav.querySelector('.simMobileToggle');
  if(!button){button=doc.createElement('button');button.type='button';button.className='simMobileToggle';button.setAttribute('aria-controls',panel.id);nav.appendChild(button);
   button.addEventListener('click',()=>{panel.classList.toggle('simMobileCollapsed');panel.scrollTop=0;updateMobileToggle(panel,button,title);});}
  let minimize=nav.querySelector('.simMobileMinimize');
  if(!minimize){minimize=doc.createElement('button');minimize.type='button';minimize.className='simMobileMinimize';minimize.textContent='See model';minimize.setAttribute('aria-label','Minimize '+title+' controls to see the model');nav.appendChild(minimize);minimize.addEventListener('click',()=>{panel.classList.add('simMobileMinimized');doc.body.classList.add('simSheetMinimized');});}
  let restore=panel.querySelector('.simMinimizedReturn');
  if(!restore){restore=doc.createElement('button');restore.type='button';restore.className='simMinimizedReturn';restore.setAttribute('aria-controls',panel.id);panel.appendChild(restore);restore.addEventListener('click',()=>{panel.classList.remove('simMobileMinimized');doc.body.classList.remove('simSheetMinimized');});}
  restore.textContent='Show controls · '+title;
  let playback=panel.querySelector('.simMinimizedPlayback');
  if(!playback){playback=doc.createElement('button');playback.type='button';playback.className='simMinimizedPlayback';panel.appendChild(playback);playback.addEventListener('click',()=>{const source=playbackSource(panel);if(source&&!source.disabled)source.click();syncMinimizedPlayback(panel,title);});}
  const source=playbackSource(panel);if(source&&!observedPlayback.has(source)){observedPlayback.add(source);playbackObserver.observe(source,{attributes:true,attributeFilter:['disabled','aria-pressed'],childList:true,characterData:true,subtree:true});}
  syncMinimizedPlayback(panel,title);
  updateMobileToggle(panel,button,title);
 }
 function updateMobileToggle(panel,button,title){const open=!panel.classList.contains('simMobileCollapsed');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',(open?'Hide':'Show')+' '+title+' controls');button.textContent=open?'Less':'Controls';}
 function syncScene(){const active=panels.find(([id])=>el(id)&&!el(id).hidden),inspecting=!!active&&(active[0]!=='hopeSunPanel'||!!el('hopeSolarControls')?.open);doc.body.classList.toggle('simExperienceOpen',!!active);doc.body.classList.toggle('simInspectActive',inspecting);caption.hidden=!active;if(!active){doc.body.classList.remove('simModelToolsVisible','simSheetMinimized');syncTools();activeId='';return;}const panel=el(active[0]);if(active[0]!==activeId){doc.body.classList.remove('simModelToolsVisible','simSheetMinimized');for(const [id]of panels)el(id)?.classList.remove('simMobileMinimized');syncTools();activeId=active[0];if(activeId!=='hopeSunPanel')panel.classList.add('simMobileCollapsed');syncViewMode();}if(activeId!=='hopeSunPanel')mobileToggle(panel,active[1]);caption.querySelector('strong').textContent=active[0]==='hopeSunPanel'&&inspecting?'Sun & shadow':active[1];caption.querySelector('.simSceneHint').textContent=active[2];caption.querySelector('.simSceneAirLegend').hidden=active[0]!=='hopeAirPanel';}
 const observedPlayback=new WeakSet();
 const playbackObserver=new MutationObserver(()=>{for(const [id,title]of panels){const panel=el(id);if(panel)syncMinimizedPlayback(panel,title);}});
 const panelObserver=new MutationObserver(syncScene);for(const [id]of panels)if(el(id))panelObserver.observe(el(id),{attributes:true,attributeFilter:['hidden']});syncScene();
 // The rain panel can rebuild its header after a selection.
 if(el('hopeRainPanel'))new MutationObserver(syncScene).observe(el('hopeRainPanel'),{childList:true});
 const solar=el('hopeSolarControls'),hub=el('hopeSunPanel');
 if(solar&&hub){
  const quick=doc.createElement('div');quick.className='simMobileQuick simMobileSolar';quick.setAttribute('aria-label','Quick sun and shadow controls');
  quick.innerHTML='<div class="simMobileReading"><strong>Sun &amp; shadow</strong><output aria-label="Time in Rwanda"></output></div><label class="simSolarTime">Time in Rwanda<input type="range" step="1" aria-label="Time in Rwanda"></label><div class="simSolarActions"><button type="button">Play day</button><span></span></div>';
  hub.querySelector('.simHubHero')?.after(quick);
  const sync=()=>{const state=root.hopeSunSimulation?.get?.();if(!state)return;const slider=quick.querySelector('input');slider.min=Math.ceil(state.sunrise);slider.max=Math.floor(state.sunset);slider.value=state.minutes;quick.querySelector('output').textContent=sourceText(el('hopeSunTime'));const play=quick.querySelector('button');play.textContent=state.playing?'Pause':'Play day';play.setAttribute('aria-pressed',String(!!state.playing));quick.querySelector('.simSolarActions span').textContent=state.enabled?'Ngarama · '+state.date:'Press Play or move time';};
  quick.querySelector('button').addEventListener('click',()=>{el('hopeSunPlay')?.click();sync();});
  quick.querySelector('input').addEventListener('input',event=>{const minutes=Number(event.target.value);root.hopeSunSimulation?.pause?.();root.hopeSunSimulation?.set?.({enabled:true,minutes});sync();});
  root.hopeSunSimulation?.subscribe?.(sync);sync();
  const solarBack=doc.createElement('button');solarBack.type='button';solarBack.className='simSolarBack';solarBack.textContent='← All simulations';solarBack.dataset.compactLabel='← Sims';solarBack.setAttribute('aria-label','All simulations');solarBack.setAttribute('title','All simulations');const solarNav=doc.createElement('div');solarNav.className='simNavigation simSolarNavigation';solarNav.appendChild(solarBack);hub.querySelector('.simHubHero')?.prepend(solarNav);
  function solarMode(){hub.classList.toggle('simSolarActive',solar.open);hub.classList.toggle('simMobileCollapsed',solar.open);hub.scrollTop=0;const heading=hub.querySelector('h2');if(heading)heading.textContent=solar.open?'Sun & shadow':'Simulations';mobileToggle(hub,'Sun & shadow');sync();syncScene();}
  solarBack.addEventListener('click',()=>{root.hopeSunSimulation?.pause?.();solar.open=false;solarMode();});
  solar.addEventListener('toggle',solarMode);
 }
 // A schematic room plan uses the very same four window / two door buttons.
 const air=el('hopeAirPanel');
 if(air){
  const first=air.querySelector('.openingCaption'),plan=doc.createElement('div');plan.className='simAirPlan';
  plan.innerHTML='<div class="simPlanHeading"><strong>Open the classroom</strong><span>Tap a window or door</span></div><span class="simPlanSide">REAR SIDE</span><div class="simPlanOpenings simRearOpenings"></div><div class="simPlanRoom">'+svg('<path d="M29 99V31h181v68Z" stroke="#d7e2d5" stroke-width="3" stroke-dasharray="5 5"/><path d="M53 50h40v13H53Zm0 30h40v13H53Zm94-30h40v13h-40Zm0 30h40v13h-40Z" fill="#d8c6a8"/><path d="M53 63v7m40-7v7m54-7v7m40-7v7M53 93v7m40-7v7m54-7v7m40-7v7" stroke="#b7a17e" stroke-width="2"/><path d="M113 45h14v49h-14Z" fill="#e6efeb"/>')+'<span>Schematic opening layout</span></div><div class="simPlanOpenings simCourtOpenings"></div><span class="simPlanSide">COURTYARD SIDE</span><div class="simPlanActions"></div>';
  first?.before(plan);
  for(const [selector,ids]of [['.simRearOpenings',['hopeAirWindow0','hopeAirDoor0','hopeAirWindow1']],['.simCourtOpenings',['hopeAirWindow2','hopeAirDoor1','hopeAirWindow3']],['.simPlanActions',['hopeAirOpenAll','hopeAirCloseAll']]])for(const id of ids){const button=el(id);if(button){button.dataset.openingKind=id.includes('Window')?'window':'door';plan.querySelector(selector).appendChild(button);}}
  air.querySelectorAll('.openingCaption,.openingGrid').forEach(node=>node.remove());
  const setup=doc.createElement('div');setup.className='simAirSetup';const occupants=el('hopeAirOccupants')?.closest('label'),activity=el('hopeAirActivity')?.closest('label');if(occupants&&activity){occupants.before(setup);setup.append(occupants,activity);}
  const views=doc.createElement('details');views.className='simSceneOptions';views.innerHTML='<summary>3D display options</summary>';const direction=el('hopeAirDirection')?.closest('label');if(direction){direction.before(views);for(const id of ['hopeAirDirection','hopeAirParticles','hopeAirCutaway']){const row=el(id)?.closest('label');if(row)views.appendChild(row);}}
  // Mobile shortcuts operate the real opening buttons, so the calculation and
  // visual scene continue from the current CO₂ value while playback is running.
  const quick=doc.createElement('div');quick.className='simMobileQuick simMobileAir';quick.setAttribute('aria-label','Quick airflow controls');
  quick.innerHTML='<div class="simMobileReading"><strong></strong><span></span></div><div class="simMobileWindowRow"><button type="button" class="simWindowMinus" aria-label="Close one window">−</button><span role="status" aria-live="polite"></span><button type="button" class="simWindowPlus" aria-label="Open one window">+</button></div><div class="simMobileDoorRow"><button type="button" class="simDoorRear"></button><button type="button" class="simDoorCourtyard"></button></div><small class="simMobileAirBasis"></small>';
  air.querySelector('.simPlayback')?.after(quick);
  const windowOrder=[0,2,1,3];
  const syncQuick=()=>{
   quick.querySelector('strong').textContent=sourceText(el('hopeAirPPM'))||'420 ppm';
   quick.querySelector('.simMobileAirBasis').textContent=sourceText(el('hopeAirSource'))||'Modelled CO₂ · illustrative ventilation assumptions';
   quick.querySelector('.simMobileReading span').textContent=sourceText(el('hopeAirTime'))||'0.0 min';
   const windows=windowOrder.map(i=>el('hopeAirWindow'+i).getAttribute('aria-pressed')==='true');
   quick.querySelector('.simMobileWindowRow span').textContent=windows.filter(Boolean).length+' of 4 windows open';
   quick.querySelector('.simWindowMinus').disabled=!windows.some(Boolean);
   quick.querySelector('.simWindowPlus').disabled=windows.every(Boolean);
   for(const [n,name]of [[0,'Rear'],[1,'Courtyard']]){const button=quick.querySelector(n?'.simDoorCourtyard':'.simDoorRear'),open=el('hopeAirDoor'+n).getAttribute('aria-pressed')==='true';button.textContent=name+' door '+(open?'open':'closed');button.setAttribute('aria-pressed',String(open));}
  };
  quick.querySelector('.simWindowPlus').addEventListener('click',()=>{const i=windowOrder.find(i=>el('hopeAirWindow'+i).getAttribute('aria-pressed')!=='true');if(i!==undefined)el('hopeAirWindow'+i).click();syncQuick();});
  quick.querySelector('.simWindowMinus').addEventListener('click',()=>{const i=[...windowOrder].reverse().find(i=>el('hopeAirWindow'+i).getAttribute('aria-pressed')==='true');if(i!==undefined)el('hopeAirWindow'+i).click();syncQuick();});
  for(const [n,selector]of [[0,'.simDoorRear'],[1,'.simDoorCourtyard']])quick.querySelector(selector).addEventListener('click',()=>{el('hopeAirDoor'+n).click();syncQuick();});
  const observed=[el('hopeAirPPM'),el('hopeAirTime'),el('hopeAirSource'),...windowOrder.map(i=>el('hopeAirWindow'+i)),el('hopeAirDoor0'),el('hopeAirDoor1')];
  const quickObserver=new MutationObserver(syncQuick);for(const node of observed.filter(Boolean))quickObserver.observe(node,{attributes:true,attributeFilter:['aria-pressed'],childList:true,characterData:true,subtree:true});syncQuick();
 }
 const light=el('hopeLightPanel');
 if(light){
  const quick=doc.createElement('div');quick.className='simMobileQuick simMobileLight';quick.setAttribute('aria-label','Quick lighting controls');
  quick.innerHTML='<div class="simMobileLightModes"><button type="button" data-quick-light="normal">Day</button><button type="button" data-quick-light="dim">Evening</button><button type="button" data-quick-light="dark">Night</button></div><div class="simMobileLightPower"><button type="button" data-quick-power="1">Lights on</button><button type="button" data-quick-power="0">Lights off</button></div>';
  light.querySelector('.simHeader')?.after(quick);
  const sync=()=>{for(const [attribute,original]of [['data-quick-light','data-light'],['data-quick-power','data-power']])for(const button of quick.querySelectorAll('['+attribute+']')){const source=light.querySelector('['+original+'="'+button.getAttribute(attribute)+'"]');button.setAttribute('aria-pressed',source?.getAttribute('aria-pressed')||'false');}};
  quick.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;const attribute=button.hasAttribute('data-quick-light')?'data-light':'data-power',value=button.getAttribute(attribute==='data-light'?'data-quick-light':'data-quick-power');light.querySelector('['+attribute+'="'+value+'"]').click();sync();});
  const observer=new MutationObserver(sync);for(const source of light.querySelectorAll('[data-light],[data-power]'))observer.observe(source,{attributes:true,attributeFilter:['aria-pressed']});sync();
 }
 // Keep population labels and their real selectors visible beside playback.
 for(const id of ['hopeEvacPreset','hopeLivingScenario']){const row=el(id)?.closest?.('label');row?.classList.add('simMobileQuick','simMobileScenario');}
 // The assembly indicator derives from the existing arrival count, not elapsed time.
 const arrivals=el('hopeEvacArrived');
 if(arrivals){const card=doc.createElement('div');card.className='simAssemblyProgress';card.innerHTML='<div><strong>Assembly progress</strong><output>0%</output></div><progress max="100" value="0" aria-label="People at the assembly point"></progress><span class="simAssemblyDetail"></span>';el('hopeEvacPanel').querySelector('.simEvacStats')?.after(card);const sync=()=>{const [done,total]=(sourceText(arrivals).match(/\d+/g)||['0','0']).map(Number),percent=total?Math.floor(100*done/total):0;card.querySelector('output').textContent=percent+'%';card.querySelector('progress').value=percent;card.querySelector('.simAssemblyDetail').textContent=done+' / '+total+' assembled · '+(sourceText(el('hopeEvacElapsed'))||'0 s');};const observer=new MutationObserver(sync);for(const node of [arrivals,el('hopeEvacElapsed')].filter(Boolean))observer.observe(node,{childList:true,characterData:true,subtree:true});sync();}
 // Attendance cards read the actual rendered population.
 const living=el('hopeLivingPanel'),status=el('hopeLivingStatus');
 if(living&&status){const counts=doc.createElement('div');counts.className='simAttendance';counts.innerHTML='<div><strong>0</strong><span>Children</span></div><div><strong>0</strong><span>Teachers</span></div><div><strong>0</strong><span>Visitors</span></div>';living.querySelector('.simPlayback')?.after(counts);function sync(){const agents=root.hopeLivingSchool?.get?.().model?.agents||[],values=[agents.filter(a=>!a.teacher&&!a.visitor).length,agents.filter(a=>a.teacher).length,agents.filter(a=>a.visitor).length];counts.querySelectorAll('strong').forEach((node,i)=>{const value=String(values[i]);if(node.textContent!==value)node.textContent=value;});}new MutationObserver(sync).observe(status,{childList:true,characterData:true,subtree:true});sync();}
 const support=el('hopeSupportPanel');
 if(support){
  for(const button of support.querySelectorAll('[data-support-item]')){const key=button.dataset.supportItem,title=sourceText(button).replace(/^[^A-Za-z]+/,'');button.replaceChildren();const art=doc.createElement('span');art.className='simFurnitureArt';art.innerHTML=svg(drawings[key]);const label=doc.createElement('span');label.textContent=title;button.append(art,label);}
  const art=doc.createElement('div');art.className='simSupportArt';art.innerHTML=svg(drawings.classrooms);support.querySelector('.supportTopics')?.before(art);
  function sync(){const topic=support.querySelector('[data-support-topic][aria-pressed="true"]')?.dataset.supportTopic||'classrooms',item=support.querySelector('[data-support-item][aria-pressed="true"]')?.dataset.supportItem||'desks',key=topic==='furniture'?item:topic;if(art.dataset.art!==key){art.dataset.art=key;art.innerHTML=svg(drawings[key]||drawings.classrooms);}}
  support.addEventListener('click',sync);new MutationObserver(sync).observe(support,{attributes:true,attributeFilter:['hidden']});sync();
  // Phone shortcuts trigger the original controls; no separate price calculation.
  const quick=doc.createElement('div');quick.className='simMobileQuick simMobileSupport';quick.setAttribute('aria-label','Quick support explorer');
  quick.innerHTML='<div class="simQuickTopics"><button type="button" data-quick-support="classrooms">Classrooms</button><button type="button" data-quick-support="furniture">Furniture</button><button type="button" data-quick-support="services">Water &amp; light</button></div><label class="simQuickSupportItem">Furniture<select aria-label="Furniture to explore"></select></label><label class="simQuickSupportService">Budget item<select aria-label="Water or lighting item"></select></label><div class="simQuickPrice"><span></span><strong></strong><small></small></div><a class="simQuickSupportLink" target="_blank" rel="noopener noreferrer">Support HOPE</a>';
  support.querySelector('.simHeader')?.after(quick);
  const itemSelect=quick.querySelector('.simQuickSupportItem select'),serviceSelect=quick.querySelector('.simQuickSupportService select');
  for(const source of support.querySelectorAll('[data-support-item]')){const option=doc.createElement('option');option.value=source.dataset.supportItem;option.textContent=sourceText(source).trim();itemSelect.appendChild(option);}
  for(const source of el('hopeSupportService')?.options||[]){const option=doc.createElement('option');option.value=source.value;option.textContent=sourceText(source);serviceSelect.appendChild(option);}
  const originalLink=support.querySelector('.supportLink');if(originalLink)quick.querySelector('a').href=originalLink.href;
  const setText=(node,value)=>{if(sourceText(node)!==value)node.textContent=value;};
  const syncQuick=()=>{const topic=support.querySelector('[data-support-topic][aria-pressed="true"]')?.dataset.supportTopic||'classrooms';for(const button of quick.querySelectorAll('[data-quick-support]'))button.setAttribute('aria-pressed',String(button.dataset.quickSupport===topic));quick.querySelector('.simQuickSupportItem').hidden=topic!=='furniture';quick.querySelector('.simQuickSupportService').hidden=topic!=='services';itemSelect.value=support.querySelector('[data-support-item][aria-pressed="true"]')?.dataset.supportItem||'desks';serviceSelect.value=el('hopeSupportService')?.value||'gutters';setText(quick.querySelector('.simQuickPrice span'),topic==='classrooms'?'Planning budget':sourceText(el('hopeSupportSelectionTitle'))||'Project reference');setText(quick.querySelector('.simQuickPrice strong'),sourceText(el('hopeSupportPrice'))||'Price to confirm');setText(quick.querySelector('.simQuickPrice small'),(sourceText(support.querySelector('.supportBudgetTag'))||'Reference estimate')+' · scope in Show controls');};
  quick.addEventListener('click',event=>{const button=event.target.closest('[data-quick-support]');if(button)support.querySelector('[data-support-topic="'+button.dataset.quickSupport+'"]').click();syncQuick();});
  itemSelect.addEventListener('change',()=>{support.querySelector('[data-support-item="'+itemSelect.value+'"]')?.click();syncQuick();});
  serviceSelect.addEventListener('change',()=>{const source=el('hopeSupportService');if(source){source.value=serviceSelect.value;source.dispatchEvent(new Event('change',{bubbles:true}));}syncQuick();});
  const observer=new MutationObserver(syncQuick);for(const node of [el('hopeSupportSelectionTitle'),el('hopeSupportPrice'),support.querySelector('.supportBudgetTag'),...support.querySelectorAll('[data-support-topic],[data-support-item]')].filter(Boolean))observer.observe(node,{attributes:true,attributeFilter:['aria-pressed'],childList:true,characterData:true,subtree:true});
  support.addEventListener('change',syncQuick);syncQuick();

 }
})(window);
