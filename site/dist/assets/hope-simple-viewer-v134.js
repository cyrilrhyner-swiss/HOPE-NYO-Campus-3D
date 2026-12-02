/* A single, compact viewer interface over the existing scene APIs. */
(function(){'use strict';
 const api=window.hopeCampusNavigation,doc=document;if(!api||doc.getElementById('hopeSimpleHeader'))return;
 const el=id=>doc.getElementById(id),main=el('main');let panel=null,returnFocus=null,mode='views';
 let qualityChangedByVisitor=false;
 const paths={views:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',photos:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01',simulations:'M9 3h6M10 3v6L5 18q-1 3 2 3h10q3 0 2-3l-5-9V3M8 15h8',documents:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',more:'M5 12h.01M12 12h.01M19 12h.01',reset:'M4 5v6h6M4 11a8 8 0 1 1 1 7',share:'M14 3h7v7M21 3l-11 11M9 5H4v16h16v-5'};
 paths.mission='M12 21S3 15 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 7-9 13-9 13Z';
 paths.construction='M3 21h18M5 21V10l7-6 7 6v11M9 21v-7h6v7M12 1v3';
 const icon=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
 const qualityOptions='<option value="low">Fast</option><option value="high">Full quality</option><option value="auto">Automatic</option><option value="balanced">Balanced</option>';
 const header=doc.createElement('div');header.id='hopeSimpleHeader';header.innerHTML=`<div class="hope-header-inner"><div class="hope-simple-brand"><span class="hope-brand-mark">H</span><div><strong>NYO School</strong><span>Ngarama, Rwanda</span></div></div><nav class="hope-projects" aria-label="Choose a project"><button type="button" data-project="existing">Existing school</button><button type="button" data-project="hope">HOPE extension</button><button type="button" data-project="outdoor" title="TC LTD Rwanda outdoor extension idea">TC LTD Rwanda <span class="hope-project-note">(not part of HOPE)</span></button></nav><div class="hope-header-actions"><label class="hope-header-quality"><span>Quality</span><select id="hopeHeaderQuality" aria-label="Rendering quality">${qualityOptions}</select></label><button type="button" id="hopeSimpleReset" title="Reset view">${icon('reset')}<span>Reset</span></button><button type="button" id="hopeSimpleShare" aria-label="Share this view" title="Share this view">${icon('share')}</button></div></div><div class="hope-view-context"><p id="hopeSimpleContext" aria-live="polite"></p><button id="hopeCompareExtension" type="button" hidden></button></div>`;
 const toolbar=doc.createElement('nav');toolbar.id='hopeSimpleToolbar';toolbar.setAttribute('aria-label','Campus tools');toolbar.innerHTML=[['views','Explore'],['mission','Our mission'],['construction','Construction'],['simulations','Engineering'],['more','More']].map(([key,title])=>`<button type="button" data-panel="${key}" aria-controls="hopeSimplePanel" aria-expanded="false">${icon(key)}<span>${title}</span></button>`).join('');
 const sheet=doc.createElement('section');sheet.id='hopeSimplePanel';sheet.hidden=true;sheet.setAttribute('aria-labelledby','hopeSimplePanelTitle');sheet.innerHTML='<div class="hope-sheet-head"><h2 id="hopeSimplePanelTitle"></h2><button type="button" id="hopeSimplePanelClose" aria-label="Close menu">×</button></div><div id="hopeSimplePanelContent"></div>';
 const closeLegacy=doc.createElement('button');closeLegacy.id='hopeSimpleLegacyClose';closeLegacy.hidden=true;closeLegacy.type='button';closeLegacy.textContent='Done';closeLegacy.setAttribute('aria-label','Close advanced tools');
 const quick=doc.createElement('div');quick.id='hopeQuickControls';quick.setAttribute('role','group');quick.setAttribute('aria-label','Navigation and model tools');
 quick.innerHTML=`<div class="hope-quick-row"><label for="hopeNavigationMode">Move</label><select id="hopeNavigationMode" aria-label="Navigation mode"><option value="orbit">Orbit</option><option value="walk">Walk</option><option value="fly">Fly</option><option value="pan">Pan</option><option value="select">Select</option></select><button type="button" id="hopeQuickRoofs" aria-pressed="false">Hide roofs</button></div>
 <div class="hope-quick-row hope-quick-tools">
  <button type="button" id="hopeQuickMeasure" aria-controls="cadMeasurePanel" aria-pressed="false" title="Measure the distance between two points">Measure</button>
  <button type="button" id="hopeQuickSection" aria-controls="cadCutPanel" aria-pressed="false" title="Cut through the model with a section plane">Section</button>
 </div>`;
 main.appendChild(quick);
 const actions = header.querySelector('.hope-header-actions');
 window.hopeLanguage?.mount(actions, actions.firstChild);
 doc.body.append(header,toolbar,sheet,closeLegacy);doc.body.classList.add('hope-simple');main.classList.add('panels-closed');
 // Localised labels change how much canvas space the header and quick tools need.
 if (typeof ResizeObserver === 'function') {
  const observer = new ResizeObserver(() => {
   if (quick.offsetHeight) main.style.setProperty('--hope-quick-bottom', (quick.offsetTop + quick.offsetHeight) + 'px');
   const height = header.offsetHeight;
   if (!height) return;
   const value = height + 'px';
   if (doc.body.style.getPropertyValue('--hope-header-height') === value) return;
   doc.body.style.setProperty('--hope-header-height', value);
   if (window.hopePhotoLayoutScene?.isOpen()) window.hopePhotoLayoutScene.refresh();
  });
  observer.observe(header);
  observer.observe(quick);
 }
 const projects={existing:'Existing school · Current campus',hope:'HOPE · Three additional classrooms proposed for 2027',outdoor:'TC LTD Rwanda · Outdoor extension idea. HOPE will not finance these additions.'};
 const action=(name,title,sub='')=>`<button type="button" class="hope-action" data-action="${name}"><strong>${title}</strong>${sub?`<span>${sub}</span>`:''}</button>`;
 const stations=[['count','Count & balance'],['leaves','Leaves & shapes'],['soil','Soil explorers'],['worms','Worm farm'],['birds','Birds & wildlife'],['crops','Herbs & salad'],['table','Outdoor classroom']];
 function syncQuality(){
  const selection=window.hopeAdaptiveQuality?.get().mode||window.hopeRenderPreference||'low';
  el('hopeHeaderQuality').value=selection;
  const introPlaying=window.hopeConstructionIntro?.get().active;
  const rendered=qualityChangedByVisitor||!introPlaying?window.hopeRenderStats:null;
  const context=el('hopeSimpleContext');
  const message=rendered?.detailLoading?'Loading model detail…':rendered?.detailError?'Some detail could not load. Select Fast, then Full quality to retry.':projects[api.get().project];
  if((window.hopeLanguage?.sourceText(context) ?? context.textContent)!==message)context.textContent=message;
 }
 function syncInspection(){
  const {measuring,cutting,panel:tool}=api.inspection();
  const measure=el('hopeQuickMeasure'),section=el('hopeQuickSection');
  measure.setAttribute('aria-pressed',String(measuring));
  measure.setAttribute('aria-expanded',String(tool==='measure'));
  section.setAttribute('aria-pressed',String(cutting));
  section.setAttribute('aria-expanded',String(tool==='cut'));
 }
 function sync(){
  syncInspection();
  const s=api.get();
  const compare=el('hopeCompareExtension');
  compare.hidden=s.cameraKey!=='extension'||s.project==='outdoor'||s.navigation!=='orbit'||!!window.hopeConstructionIntro?.get().active;
  if(!compare.hidden){
   const label=s.project==='hope'?'Show school today':'Show planned classrooms';
   if((window.hopeLanguage?.sourceText(compare) ?? compare.textContent)!==label)compare.textContent=label;
  }
  header.dataset.project=s.project;syncQuality();
  header.querySelectorAll('[data-project]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.project===s.project));b.setAttribute('aria-current',b.dataset.project===s.project?'true':'false');});
  toolbar.querySelectorAll('[data-panel]').forEach(button=>{
   button.setAttribute('aria-expanded',String(button.dataset.panel===panel));
   button.classList.toggle('hope-mode-selected',button.dataset.panel===mode);
  });
  doc.body.classList.toggle('hope-outdoor-selected',s.project==='outdoor');
  el('hopeSimpleRoofs')?.setAttribute('aria-pressed',String(!s.roofs));
  const replay=el('hopeSimpleReplayIntro');
  if(replay)replay.hidden=!window.hopeConstructionIntro?.canReplay?.();
  el('hopeNavigationMode').value=s.navigation;
  const roofs=el('hopeQuickRoofs'),roofLabel=s.roofs?'Hide roofs':'Show roofs';
  if((window.hopeLanguage?.sourceText(roofs) ?? roofs.textContent)!==roofLabel)roofs.textContent=roofLabel;
  roofs.setAttribute('aria-pressed',String(!s.roofs));
  api.refreshLabels?.();
 }
 function closePanel(focus=false){
  panel=null;sheet.hidden=true;doc.body.classList.remove('hope-menu-open');sync();
  if(focus){
   const target=returnFocus?.isConnected===false?toolbar.querySelector('[data-panel="'+mode+'"]'):returnFocus;
   target?.focus();
  }
 }
 function closeAdvanced(){doc.body.classList.remove('hope-advanced-inspect','hope-advanced-export');closeLegacy.hidden=true;api.closeWorkspace();}
 function yieldTour(){window.hopeProgressiveLoading?.cancelPending?.();window.hopeSchoolTour?.stop();window.HOPEGuidedVisit?.stop({restore:false});}
 function documents(){
  const d=window.HOPEDocuments;if(!d)return '<p>The project document is loading.</p>';
  return `<p class="hope-sheet-intro">${d.description}</p><a class="hope-primary-action" href="${d.href}" hreflang="${d.language}" data-hope-project-pdf download="${d.downloadName}">Download project PDF <span>↓</span></a><p class="hope-small"><span>${d.pages} pages</span> · <span data-hope-project-pdf-size translate="no">${d.sizeLabel}</span><br>Outdoor section dated ${d.revision}</p><p class="hope-funding-note"><strong>Outdoor drawings:</strong> This older PDF shows the previous 20 × 12 m pitch. The current separate proposal has a 40 × 20 m pitch; its location and clearances need survey verification.</p><div class="hope-section-label">OPEN A DRAWING</div><div class="hope-drawing-links">${d.sections.map(s=>`<a href="${s.href}" hreflang="${d.language}" data-hope-project-pdf="${s.page}" target="_blank" rel="noopener"><span>${s.title}</span><small>p. ${s.page}${s.endPage?'–'+s.endPage:''} ↗</small></a>`).join('')}</div><p class="hope-funding-note">HOPE will not finance the separate TC LTD Rwanda additions.</p><details><summary>Earlier source files</summary><p class="hope-small">Historical references; their revisions differ from the current PDF.</p>${d.sourceRecords.map(s=>`<a class="hope-source-link" href="${s.href}" target="_blank" rel="noopener">${s.title} ↗</a>`).join('')}</details>`;
 }
 function viewContent(){
  const outdoor=api.get().project==='outdoor';
  if(outdoor)return `<p class="hope-sheet-intro">Football in the garden. Growing and nature activities among the trees.</p><div class="hope-action-grid">${action('td:forest','Forest learning','Seven places to explore')}${action('td:pitch','Garden football','40 × 20 m playing area')}${action('td:3d','Whole proposal')}${action('td:plan','Top view')}</div><div class="hope-section-label">LEARNING AREAS</div><div class="hope-station-grid">${stations.map(([id,title],i)=>action('td:station:'+id,(i+1)+' · '+title)).join('')}</div><p class="hope-funding-note">TC LTD Rwanda extension idea.<br>HOPE will not finance these additions.</p>${action('extended-tour','Start extended visit','Include the outdoor proposal')}`;
  return `<button type="button" class="hope-primary-action" data-action="tour">Start school tour</button><div class="hope-action-grid hope-explore-shortcuts"><button type="button" class="hope-action" data-panel="photos"><strong>Original school photos</strong><span>Compare the model with the real school</span></button>${action('guide','School guide','Find an answer about the campus')}</div><p class="hope-sheet-intro">Choose a place, then drag to look around or pinch to zoom.</p><div class="hope-action-grid">${action('view:overview','Whole campus','See how the school fits together')}${action('view:extension','New classrooms','HOPE’s 2027 proposal')}${action('view:nurseryInside','Inside a classroom','Existing nursery')}${action('view:plan','Site plan','View from above')}${action('view:tank','Rainwater system','Tanks and roof connections')}${action('view:garden','Garden','Existing growing area')}</div><div class="hope-small-controls"><button type="button" id="hopeSimpleReplayIntro" data-action="replay-intro" hidden>Replay intro</button><button type="button" id="hopeSimpleRoofs" data-action="roofs" aria-pressed="${!api.get().roofs}">Look under roofs</button><button type="button" data-action="doors">Open / close doors</button></div>`;
 }
 function projectLink(label){
  const language=window.hopeLanguage?.get()||'en';
  return `<a class="hope-primary-action" data-hope-language-link href="project.html?lang=${encodeURIComponent(language)}">${label}</a>`;
 }
 function missionContent(){
  return `<p class="hope-sheet-intro">Three classrooms, with 46 planned places each, would give 138 more children a place to learn.</p><div class="hope-action-grid">${action('view:extension','See the planned classrooms','Compare with the school today')}${action('support-expansion','What your donation supports','Furniture, classrooms and services')}</div>${projectLink('Share the project overview')}<p class="hope-sheet-intro">Cyril personally covers HOPE’s administrative costs. 100% of donations support project work.</p><a class="hope-primary-action" href="https://www.hopeducation.org/" target="_blank" rel="noopener noreferrer">Support HOPE</a>`;
 }
 function constructionContent(){
  return `<p class="hope-sheet-intro">Explore the planned building sequence and the quantities behind it.</p><button type="button" class="hope-primary-action" data-action="sim:construction">Open the construction timeline</button><div class="hope-action-grid">${action('materials','Materials and costs','Explore quantities and their source')}${action('milestones','Construction diary','Dated notes saved on this device')}${action('view:extension','See the planned classrooms')}${action('documents','Plans and drawings')}</div><p class="hope-small">The animation shows a proposed sequence. Site progress comes from dated records.</p>`;
 }
 function engineeringContent(){
  return `<div class="hope-action-grid">${action('sim:airflow','CO₂ and ventilation','Occupancy, openings and lesson length')}${action('sim:rain','Rainwater','Collection, storage and consumption')}${action('sim:evacuation','Evacuation','Occupancy and available exits')}${action('sim:sun','Sun and shadows','Date, time and solar exposure')}${action('performance:solar','Solar and battery','Production, demand and storage')}${action('performance:thermal','Indoor temperature','Heat gains and ventilation')}${action('performance:daylight','Daylight','Compare measured light levels')}${action('performance:acoustics','Room acoustics','Estimate reverberation')}</div><div class="hope-section-label">MODEL TOOLS</div><div class="hope-action-grid">${action('sim:lighting','Electric lighting')}${action('advanced:inspect','Measurements and sections')}${action('documents','Plans and drawings')}${action('sim:living','School activity')}</div>`;
 }
 function openPhotos(){
  yieldTour();closePanel();closeAdvanced();
  window.hopeProgressiveLoading.requestAction('Preparing Photos',()=>{
   if(api.get().project==='outdoor')api.project('existing');
   window.hopePhotoReview?.openGallery?.();sync();
  },'photos');
 }
 function openStudy(topic){
  yieldTour();closePanel();closeAdvanced();
  window.hopeProgressiveLoading.requestAction('Preparing building studies',
   ()=>window.hopeBuildingPerformance?.open(topic),'simulations');
 }
 function openImmersive(){
  yieldTour();closePanel();closeAdvanced();
  window.hopeProgressiveLoading.requestAction('Preparing immersive visit',
   ()=>window.hopeImmersive?.open(),'immersive');
 }
 function moreContent(){return `${window.hopeSiteBoundary?.menu?.()||''}`+`${/^https?:$/.test(location.protocol)?'<a class="hope-primary-action" data-hope-language-link href="project.html?lang='+encodeURIComponent(window.hopeLanguage?.get() || 'en')+'">Project overview <span>↗</span></a><p class="hope-small">A simple page to share or print.</p><a class="hope-source-link" href="arbeitsfortschritt.html" hreflang="de" target="_blank" rel="noopener">Model progress (German)</a>':''}<div class="hope-action-grid">${action('guide','School guide','Find an answer about the campus')}${action('immersive','Visit in VR or AR','Headset visit or tabletop model')}${action('share','Share this view','Open the same camera and settings')}${action('photos','Original school photos','Compare the model with the real school')}${action('documents','Plans and drawings')}${action('advanced:inspect','Advanced model tools','Layers, measurements and sections')}${action('advanced:export','Export & model notes','Images, details and source notes')}${action('save','Save this view','Download a labelled image')}${action('help','Touch & keyboard help','Moving around the model')}</div><label class="hope-quality-label">Visual quality<select id="hopeSimpleQuality">${qualityOptions}</select></label><p class="hope-small">Fast opens a lighter model. Full quality adds detailed trees, materials and shadows. This device remembers your choice.</p><details><summary>Technical information</summary><p class="hope-small">Photo-informed campus model. Building and tree positions are illustrative where measurements are unavailable.</p><p class="hope-small">Campus model: R28 working geometry. Classroom proposal: R37 basis. Technical drawings retain their individual issue dates.</p><button type="button" data-action="model-info">View model information</button></details>`;}
 function openPanel(key,trigger){
  if(panel===key){closePanel(true);return;}
  if(['views','mission','construction','simulations'].includes(key))mode=key;
  closeAdvanced();
  const source=trigger||doc.activeElement;
  if(!source?.closest?.('#hopeSimplePanel'))returnFocus=source;
  else if(!returnFocus)returnFocus=toolbar.querySelector('[data-panel="'+mode+'"]');
  panel=key;sheet.hidden=false;doc.body.classList.add('hope-menu-open');
  el('hopeSimplePanelTitle').textContent={views:'Explore the school',mission:'Our mission',construction:'Construction',simulations:'Engineering',documents:'Project documents',more:'More options'}[key]||key;
  const content={views:viewContent,mission:missionContent,construction:constructionContent,simulations:engineeringContent,documents,more:moreContent};
  el('hopeSimplePanelContent').innerHTML=(content[key]||moreContent)();
  const q=el('hopeSimpleQuality');if(q)q.value=window.hopeAdaptiveQuality?.get().mode||window.hopeRenderPreference||'low';
  sheet.scrollTop=0;sync();el('hopeSimplePanelClose').focus();
 }
 function project(choice){yieldTour();closePanel();closeAdvanced();api.project(choice);sync();}
 header.querySelectorAll('[data-project]').forEach(b=>b.addEventListener('click',()=>project(b.dataset.project)));
 toolbar.addEventListener('click',e=>{const b=e.target.closest('[data-panel]');if(!b)return;const key=b.dataset.panel;
  if(key==='photos'){openPhotos();return;}
  yieldTour();openPanel(key,b);
 });
 sheet.addEventListener('click',e=>{
  if(e.target.closest('[data-panel="photos"]')){openPhotos();return;}
  const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
  if(a==='tour'||a==='extended-tour'){closePanel();closeAdvanced();if(a==='tour')window.hopeSchoolTour?.start({autoplay:false});else window.HOPEGuidedVisit?.start();return;}
  yieldTour();
  if(a.startsWith('td:')){closePanel();window.hopeTDOutdoor.setView(a.slice(3));}
  else if(a.startsWith('view:')){
   const key=a.slice(5);closePanel();
   if(!window.hopeConstructionIntro?.get().active){
    if(key==='extension'&&api.get().project==='existing')api.project('hope');
    else if(key==='nurseryInside'&&api.get().project!=='existing')api.project('existing');
   }
   api.view(key);
  }
  else if(a==='replay-intro'){
   const intro=window.hopeConstructionIntro;
   if(!intro?.canReplay?.())return;
   closePanel(true);closeAdvanced();api.project('existing');intro.replay();
  }
  else if(a.startsWith('advanced:')){const key=a.slice(9);closePanel();doc.body.classList.add('hope-advanced-'+key);closeLegacy.hidden=false;api.workspace(key);}
  else if(a==='documents'){openPanel('documents',b);}
  else if(a==='photos'){openPhotos();}
  else if(a.startsWith('sim:')){closePanel();closeAdvanced();window.hopeProgressiveLoading.openSimulation(a.slice(4));}
  else if(a.startsWith('performance:')){openStudy(a.slice(12));}
  else if(a==='materials'||a==='milestones'){
   closePanel();closeAdvanced();
   window.hopeProgressiveLoading.requestAction('Preparing construction tools',()=>{
    if(a==='materials')window.hopeMaterialExplorer?.open();
    else window.hopeConstructionControls?.openDiary?.();
   },'simulations');
  }
  else if(a==='guide'){closePanel();closeAdvanced();window.hopeSchoolGuide?.open();}
  else if(a==='immersive'){openImmersive();}
  else if(a==='share'){el('hopeSimpleShare').click();}
  else if(a==='support-expansion'){closePanel();closeAdvanced();window.hopeProgressiveLoading.openExpansion();}
  else if(a==='roofs'){api.setRoofs(!api.get().roofs);sync();}
  else if(a==='doors'){el('classroomDoorsTool').click();}
  else if(a==='save'){closePanel();el('savePng').click();}
  else if(a==='help'){closePanel();el('v8Help').click();}
  else if(a==='model-info'){el('v8Info').click();}
  sync();
 });
 function chooseQuality(e){
  qualityChangedByVisitor=true;
  if(window.hopeAdaptiveQuality)window.hopeAdaptiveQuality.choose(e.target.value);
  syncQuality();
 }
 el('hopeHeaderQuality').addEventListener('change',chooseQuality);
 window.addEventListener('hope:quality-change',syncQuality);
 sheet.addEventListener('change',e=>{if(e.target.id==='hopeSimpleQuality')chooseQuality(e);});
 el('hopeNavigationMode').addEventListener('change',e=>{const mode=e.target.value;yieldTour();closePanel();closeAdvanced();api.navigate(mode);sync();el('view').tabIndex=-1;el('view').focus({preventScroll:true});});
 el('hopeQuickRoofs').onclick=()=>{yieldTour();api.setRoofs(!api.get().roofs);sync();if(['walk','fly'].includes(api.get().navigation))el('view').focus({preventScroll:true});};
 function prepareInspection(){
  yieldTour();closePanel();closeAdvanced();window.HOPEBuildingInfo?.hide();
 }
 el('hopeQuickMeasure').onclick=()=>{
  prepareInspection();api.toggleMeasure();
  if(api.inspection().measuring){el('view').tabIndex=-1;el('view').focus({preventScroll:true});}
 };
 el('hopeQuickSection').onclick=()=>{
  prepareInspection();api.toggleSection();
  if(api.inspection().panel==='cut')el('cadCutAxis').focus({preventScroll:true});
 };
 for(const [close,trigger] of [['cadCloseMeasure','hopeQuickMeasure'],['cadCloseCut','hopeQuickSection'],['cadCutOff','hopeQuickSection']]){
  el(close).addEventListener('click',()=>el(trigger).focus({preventScroll:true}));
 }
 // Dismiss the active inspection tool before other Escape shortcuts.
 window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||doc.pointerLockElement||e.target?.closest?.('dialog,[role="dialog"]'))return;
  const state=api.inspection();
  if(!state.measuring&&state.panel!=='cut')return;
  e.preventDefault();e.stopImmediatePropagation();
  el(state.measuring?'cadCloseMeasure':'cadCloseCut').click();
 },true);
 // Escape leaves free movement before the proposal's own Escape handler runs.
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!window.hopeSchoolTour?.get().active&&['walk','fly'].includes(api.get().navigation)&&!e.target?.closest?.('input,select,textarea,dialog,[role="dialog"]')){e.preventDefault();e.stopImmediatePropagation();api.navigate('orbit');sync();}},true);
 el('hopeSimplePanelClose').onclick=()=>closePanel(true);closeLegacy.onclick=()=>{closeAdvanced();toolbar.querySelector('[data-panel="more"]').focus();};
 el('hopeSimpleReset').onclick=()=>{yieldTour();closePanel();closeAdvanced();if(api.get().project==='outdoor')window.hopeTDOutdoor.setView(window.innerWidth<=700?'forest':'3d');else{api.clearSelection();api.view('overview');}sync();};
 el('hopeCompareExtension').onclick=()=>{
  if(api.compareExtension()){
   window.HOPEBuildingInfo?.hide();
   sync();
  }
 };
 el('hopeSimpleShare').onclick=()=>{closePanel();el('hopeShareView')?.click();};
 el('view').addEventListener('pointerdown',()=>{if(panel)closePanel();},true);
 for(const node of [header,toolbar,sheet,closeLegacy,quick])for(const type of ['keydown','keyup'])node.addEventListener(type,e=>{e.stopPropagation();if(type==='keydown'&&e.key==='Escape'){closePanel(true);closeAdvanced();}});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape'){if(panel){e.preventDefault();closePanel(true);}closeAdvanced();}},true);
 window.addEventListener('hope:tour-change',e=>{if(e.detail?.active){closePanel();closeAdvanced();}sync();});
 window.hopeTDOutdoor?.subscribe(()=>{if(panel==='views')el('hopeSimplePanelContent').innerHTML=viewContent();sync();});
 const observer=new MutationObserver(()=>{sync();});observer.observe(main,{attributes:true,attributeFilter:['class','data-panel']});
 for(const node of [el('navBar'),el('v50ViewTools')])if(node)observer.observe(node,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
 doc.addEventListener('change',e=>{if(e.target?.closest?.('#controlPanel'))sync();});
 window.addEventListener('resize',()=>{closePanel();sync();});
 // The previous compact TD controls are superseded by the same navigation on all projects.
 window.HOPESimpleViewer={get:()=>({panel,mode,project:api.get().project}),openPanel,closePanel,openPhotos,openStudy,project,sync,syncInspection};
 sync();window.dispatchEvent(new Event('resize'));
 const entry=new URLSearchParams(location.search);
 const extensionEntry=entry.get('view')==='extension'&&!location.hash&&!['outdoor','align','tour'].some(key=>entry.has(key));
 if(extensionEntry)project('hope');
 else if(!window.hopeConstructionIntro?.start()&&!location.hash&&!entry.has('outdoor'))api.view('overview');
 if(!location.hash&&!['outdoor','align','tour'].some(key=>entry.has(key))){
  const requestedMode={explore:'views',mission:'mission',construction:'construction',engineering:'simulations'}[entry.get('mode')];
  if(requestedMode)openPanel(requestedMode);
 }
})();
