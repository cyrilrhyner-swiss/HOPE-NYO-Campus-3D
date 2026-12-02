/* Separate garden sport and woodland learning proposal; outside HOPE funding. */
(function(){'use strict';
 const api=window.hopeTDOutdoor;if(!api)return;
 window.hopeSimulationSessions?.register('td-outdoor',{isOpen:()=>api.get().enabled,close:api.close});
 const stationInfo=[
  ['count','1 · Count & balance','Follow numbered ground markers, count steps and balance on low logs.'],
  ['leaves','2 · Leaves & shapes','Match ground shapes and compare the leaves found nearby.'],
  ['soil','3 · Soil explorers','Investigate soil, texture and roots in a small exploration bed.'],
  ['worms','4 · Worm farm','Watch worms turn plant scraps into compost. How can compost help our garden?'],
  ['birds','5 · Birds & wildlife','Watch quietly from the path. Which birds visit the birdhouses and nearby trees?'],
  ['crops','6 · Herbs & salad','Compare herb leaves, plant salad seedlings and record their growth. Water gently at the soil.'],
  ['table','7 · Outdoor classroom','Gather at the table and benches to examine leaves and seeds, sow pots and record what you discover.']
 ];
 const section=document.createElement('section');section.id='tdOutdoorSection';section.setAttribute('aria-labelledby','tdOutdoorTitle');
 section.innerHTML=`<div class="td-eyebrow">SEPARATE PROPOSAL</div><h2 id="tdOutdoorTitle">TD Ldt Rwanda - separate proposed extension</h2><p>A 20 × 12 m football pitch in the garden, and a forest garden for growing, discovering nature and learning together.</p><p class="td-financing">HOPE will not finance these additions.</p><button id="tdOutdoorOpen" type="button">Explore proposed outdoor areas ↗</button>`;
 document.querySelector('.left-bottom').after(section);
 const panel=document.createElement('section');panel.id='tdOutdoorPanel';panel.hidden=true;panel.setAttribute('aria-labelledby','tdOutdoorPanelTitle');
 panel.innerHTML=`<div class="td-panel-head"><span class="td-eyebrow">SEPARATE PROPOSAL</span><button id="tdOutdoorClose" type="button" aria-label="Close separate proposed extension">×</button></div><h2 id="tdOutdoorPanelTitle">TD Ldt Rwanda - separate proposed extension</h2><p class="td-financing">HOPE will not finance these additions.</p><p><strong>Garden:</strong> 20 × 12 m football pitch.<br><strong>Forest:</strong> nature stations, birdhouses, a learning table and small herb and salad beds.</p><div class="td-buttons"><button id="tdOutdoor3d" type="button" aria-pressed="true">3D overview</button><button id="tdOutdoorPlan" type="button" aria-pressed="false">Top view</button><button id="tdOutdoorPitch" type="button" aria-pressed="false">Garden pitch</button><button id="tdOutdoorForest" type="button" aria-pressed="false">Forest learning</button></div><details class="td-stations" id="tdStationDetails"><summary>Explore the seven learning areas</summary>${stationInfo.map(([id,title,desc])=>`<button id="tdStation-${id}" type="button" aria-pressed="false"><strong>${title}</strong><span>${desc}</span></button>`).join('')}</details><p id="tdStationCaption" class="td-station-caption" hidden></p><div class="td-buttons"><button id="tdOutdoorClean" type="button" aria-pressed="false">Clean screenshot view</button><button id="tdOutdoorSave" type="button">Save labelled PNG</button></div><p class="td-note">Follow the cycle: seeds → plants → harvest → scraps → worms and compost → soil. Small signs guide activities at each station.</p><p class="td-note" id="tdTreeProposal">Four modelled trees are proposed for removal to create small growing and learning pockets. The surrounding woodland is retained.</p><p class="td-note">Concept layout. Confirm tree selection, sunlight and clearances on site.</p>`;
 document.getElementById('main').appendChild(panel);
 const banner=document.createElement('div');banner.id='tdOutdoorBanner';banner.hidden=true;banner.innerHTML='<strong>TD Ldt Rwanda - separate proposed extension</strong><span>HOPE will not finance these additions.</span><small id="tdBannerContext">20 × 12 m garden pitch · Forest garden & nature classroom</small>';
 document.getElementById('main').appendChild(banner);
 const toolbar=document.createElement('div');toolbar.id='tdOutdoorToolbar';toolbar.hidden=true;toolbar.innerHTML='<button type="button" id="tdClean3d">Overview</button><button type="button" id="tdCleanPlan">Top view</button><button type="button" id="tdCleanPitch">Garden pitch</button><button type="button" id="tdCleanForest">Forest learning</button><button type="button" id="tdCleanSave">Save PNG</button><button type="button" id="tdCleanBack">Controls</button>';
 document.getElementById('main').appendChild(toolbar);
 // A focused phone viewer: the model stays visible and places open on demand.
 const mobile=document.createElement('div');mobile.id='tdMobileControls';mobile.hidden=true;
 mobile.innerHTML=`<div id="tdMobileHeader"><div><strong>TD Ldt Rwanda · proposal</strong><span>HOPE will not finance these additions.</span></div><button id="tdMobileExit" type="button" aria-label="Return to the campus">×</button></div><div id="tdMobileContext" aria-live="polite"></div><section id="tdMobileSheet" aria-labelledby="tdMobileSheetTitle" hidden><div class="td-mobile-sheet-head"><h2 id="tdMobileSheetTitle">Explore the proposal</h2><button type="button" id="tdMobileSheetClose" aria-label="Hide Explore menu">×</button></div><div class="td-mobile-stations">${stationInfo.map(([id,title])=>`<button type="button" id="tdMobileStation-${id}" aria-pressed="false">${title.replace(/^\d+ · /,'')}</button>`).join('')}</div><div class="td-mobile-extras"><button type="button" id="tdMobileOverview">Whole proposal</button><button type="button" id="tdMobilePlan">Top view</button><button type="button" id="tdMobileSave">Save image</button></div><div id="tdMobileDownload" role="status"></div><p class="td-mobile-note">Separate concept. Four modelled trees are proposed for removal; confirm positions on site.</p></section><nav id="tdMobileBar" aria-label="Proposal views"><button id="tdMobileForest" type="button" aria-pressed="false">Forest</button><button id="tdMobilePitch" type="button" aria-pressed="false">Football</button><button id="tdMobilePlaces" type="button" aria-expanded="false" aria-controls="tdMobileSheet">Explore</button></nav>`;
 document.getElementById('main').appendChild(mobile);
 const el=id=>document.getElementById(id);
 const narrow=()=>window.innerWidth<=700||(window.innerWidth<=1000&&window.innerHeight<=500);
 let mobileSheetOpen=false,wasEnabled=false,mobileLayout=false;
 const selectMobile=mode=>{mobileSheetOpen=false;api.setView(mode);el('tdMobilePlaces').focus?.();};
 el('tdMobilePlaces').onclick=()=>{mobileSheetOpen=!mobileSheetOpen;sync(api.get());};
 el('tdMobileSheetClose').onclick=()=>{mobileSheetOpen=false;sync(api.get());el('tdMobilePlaces').focus?.();};
 el('tdMobileExit').onclick=()=>api.close();
 el('tdMobileForest').onclick=()=>selectMobile('forest');el('tdMobilePitch').onclick=()=>selectMobile('pitch');
 el('tdMobileOverview').onclick=()=>selectMobile('3d');el('tdMobilePlan').onclick=()=>selectMobile('plan');
 for(const [id]of stationInfo)el('tdMobileStation-'+id).onclick=()=>selectMobile('station:'+id);
 el('tdMobileSave').onclick=()=>api.save();
 el('view').addEventListener('pointerdown',()=>{if(mobileLayout&&mobileSheetOpen){mobileSheetOpen=false;sync(api.get());}});

 el('tdOutdoorOpen').onclick=()=>api.open(narrow()?'forest':'3d');el('tdOutdoorClose').onclick=()=>api.close();
 for(const [suffix,mode]of [['3d','3d'],['Plan','plan'],['Pitch','pitch'],['Forest','forest']])for(const prefix of ['tdOutdoor','tdClean'])el(prefix+suffix).onclick=()=>api.setView(mode);
 for(const [id]of stationInfo)el('tdStation-'+id).onclick=()=>api.setView('station:'+id);
 for(const id of ['tdOutdoorSave','tdCleanSave'])el(id).onclick=()=>api.save();
 el('tdOutdoorClean').onclick=()=>api.clean(true);el('tdCleanBack').onclick=()=>api.clean(false);
 const sync=s=>{
  const phone=s.enabled&&narrow(),layoutChanged=phone!==mobileLayout;
  if(!s.enabled||!wasEnabled||layoutChanged)mobileSheetOpen=false;
  wasEnabled=s.enabled;mobileLayout=phone;
  document.body.classList.toggle('td-outdoor-mobile',phone);el('main').classList.toggle('td-outdoor-mobile',phone);
  mobile.hidden=!phone;el('tdMobileSheet').hidden=!phone||!mobileSheetOpen;
  el('tdMobilePlaces').setAttribute('aria-expanded',String(phone&&mobileSheetOpen));
  el('tdMobileForest').setAttribute('aria-pressed',String(s.mode==='forest'||s.mode.startsWith('station:')));el('tdMobilePitch').setAttribute('aria-pressed',String(s.mode==='pitch'));
  for(const [id]of stationInfo)el('tdMobileStation-'+id).setAttribute('aria-pressed',String(s.mode==='station:'+id));
  const phoneStation=stationInfo.find(([id])=>s.mode==='station:'+id);
  el('tdMobileContext').textContent=phoneStation?phoneStation[1].replace(/^\d+ · /,''):s.mode==='pitch'?'Football · 20 × 12 m':s.mode==='forest'?'Forest garden & nature learning':s.mode==='plan'?'Top view':'Whole proposal';
  panel.hidden=!s.enabled||s.clean||phone;banner.hidden=!s.enabled||phone;toolbar.hidden=!s.enabled||!s.clean||phone;el('tdOutdoorOpen').setAttribute('aria-expanded',String(s.enabled));
  for(const [suffix,mode]of [['3d','3d'],['Plan','plan'],['Pitch','pitch'],['Forest','forest']])el('tdOutdoor'+suffix).setAttribute('aria-pressed',String(s.mode===mode));
  for(const [id]of stationInfo)el('tdStation-'+id).setAttribute('aria-pressed',String(s.mode==='station:'+id));
  const vegetation=window.hopeTDVegetation?.getReport();if(s.enabled)el('tdTreeProposal').textContent=vegetation?.enabled?'This proposal shows four modelled trees removed for small growing and learning pockets. The surrounding woodland is retained.':'Four trees are proposed for removal, but this view currently retains them. Confirm the tree selection on site.';
  const station=stationInfo.find(([id])=>s.mode==='station:'+id);el('tdStationCaption').hidden=!station;if(station)el('tdStationCaption').textContent=station[1]+': '+station[2];
  if(!phone&&(s.mode==='forest'||station))el('tdStationDetails').open=true;
  el('tdBannerContext').textContent=station?station[1]:s.mode==='pitch'?'Garden · 20 × 12 m football pitch':s.mode==='forest'?'Forest · Grow, observe wildlife and learn together':'20 × 12 m garden pitch · Forest garden & nature classroom';
  document.getElementById('main').classList.toggle('td-outdoor-active',s.enabled);
  if(layoutChanged)window.dispatchEvent(new Event('resize'));
 };api.subscribe(sync);sync(api.get());
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&api.get().enabled){if(mobileSheetOpen){mobileSheetOpen=false;sync(api.get());el('tdMobilePlaces').focus?.();return;}if(api.get().clean)api.clean(false);else api.close();}});
 for(const selector of ['[data-workspace]','#showCurrent','#showWith','#tourPlay','#compareTool','#resetView','#focusExtension','#planView'])document.querySelectorAll(selector).forEach(button=>button.addEventListener('click',()=>{if(api.get().enabled)api.close();},true));
 const normalExport=el('savePng').onclick;el('savePng').onclick=()=>api.get().enabled?api.save():normalExport?.();
 window.addEventListener('resize',()=>{mobileSheetOpen=false;sync(api.get());});
 const q=new URLSearchParams(location.search);if(q.get('outdoor')==='td')api.open(q.get('view')||(narrow()?'forest':'3d'));
})();
