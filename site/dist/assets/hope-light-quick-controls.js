/* Targeted lighting/door shortcuts. Uses the existing door leaves and lighting target. */
(function(root){'use strict';
const targetLabels={all:'Whole campus',new:'New block',A:'Block A',B:'Block B',other:'Other rooms'};
function doorKeys(states,target='all',face='all',proposalDoors=[]){
 const values=states&&typeof states==='object'?Object.keys(states):[];
 return values.filter(key=>{
  let building=null,side=null,m;
  if((m=/^([AB])-(front|rear)-\d+$/.exec(key))){building=m[1];side=(m[2]==='front')===(building==='A')?'courtyard':'rear';}
  else if((m=/^teacher-([AB])$/.exec(key)))building=m[1];
  else if((m=/^proposal-(\d+)$/.exec(key))){building='new';side=proposalDoors[Number(m[1])]?.face||null;}
  else if(/^(?:kitchen-|storage-|t01-|t02-)/.test(key))building='other';
  if(!building)return false; // The entrance gate/access covers are not room doors.
  if(target!=='all'&&target!==building)return false;
  return face==='all'||side===face;
 });
}
root.HopeLightDoorTargets={keys:doorKeys,labels:{...targetLabels}};
const doc=root.document,panel=doc?.getElementById('hopeLightPanel'),source=doc?.getElementById('hopeLightTarget'),doors=root.hopeDoorControls;
if(!panel||!source||!doors?.getState||!doors?.setStates||doc.getElementById('hopeLightQuickControls'))return;
const group=doc.createElement('section');group.id='hopeLightQuickControls';group.className='simMobileQuick hopeLightQuickControls';group.setAttribute('aria-label','Lighting target and door controls');
group.innerHTML='<div class="lightQuickTarget"><label for="hopeLightQuickTarget">Control</label><select id="hopeLightQuickTarget" aria-label="Lighting and door target"></select><button type="button" data-light-view>View block</button></div><div class="lightQuickDoors"><button type="button" data-light-doors="open">Open doors</button><button type="button" data-light-doors="close">Close doors</button><button type="button" data-light-sides aria-expanded="false" aria-controls="hopeLightQuickSides">By side</button></div><div class="lightQuickSides" id="hopeLightQuickSides" hidden><button type="button" data-light-door-side="courtyard">Courtyard doors</button><button type="button" data-light-door-side="rear">Rear doors</button></div><output class="lightQuickDoorStatus" aria-live="polite"></output><label class="lightQuickKeep"><input id="hopeLightKeepOnLeave" type="checkbox" aria-describedby="hopeLightLeaveHint"><span>Keep settings when leaving</span></label><span id="hopeLightLeaveHint" class="lightQuickLeaveHint">Off: return to daylight and switch lights off.</span>';
const select=group.querySelector('select'),status=group.querySelector('output');
for(const [value,text]of Object.entries(targetLabels)){const option=doc.createElement('option');option.value=value;option.textContent=text;select.appendChild(option);}
const primary=panel.querySelector('.simMobileLight')||panel.querySelector('.simHeader')||panel.querySelector('h2');if(primary)primary.after(group);else panel.prepend(group);
source.closest?.('label')?.classList.add('hopeLightOriginalTarget');
const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
const attr=(node,key,value)=>{const text=String(value);if(node.getAttribute(key)!==text)node.setAttribute(key,text);};
let sidesExpanded=false;
function currentTarget(){return Object.hasOwn(targetLabels,source.value)?source.value:'all';}
function proposalDoors(){try{return root.hopeR28Proposal?.getData?.().doors||[];}catch(e){return [];}}
function snapshot(){const states=doors.getState(),target=currentTarget(),catalog=proposalDoors(),keys=doorKeys(states,target,'all',catalog);return {target,label:targetLabels[target],keys,states,open:keys.filter(k=>states[k]===true).length,sides:{courtyard:doorKeys(states,target,'courtyard',catalog),rear:doorKeys(states,target,'rear',catalog)}};}
function refresh(){
 const s=snapshot();select.value=s.target;
 const keep=group.querySelector('#hopeLightKeepOnLeave');if(keep)keep.checked=!!root.hopeVisualLight?.get?.().keepOnLeave;
 for(const button of group.querySelectorAll('[data-light-doors]')){const on=button.dataset.lightDoors==='open',pressed=!!s.keys.length&&(on?s.open===s.keys.length:s.open===0);button.disabled=!s.keys.length||pressed;attr(button,'aria-pressed',pressed);attr(button,'aria-label',(on?'Open':'Close')+' room doors · '+s.label);}
 for(const button of group.querySelectorAll('[data-light-door-side]')){const key=button.dataset.lightDoorSide,list=s.sides[key],open=list.filter(k=>s.states[k]===true).length,name=key==='courtyard'?'Courtyard':'Rear';button.hidden=!list.length;button.disabled=!list.length;attr(button,'aria-pressed',open===list.length&&open>0?'true':open===0?'false':'mixed');setText(button,name+(open===list.length&&open>0?' · open':open===0?' · closed':' · mixed'));attr(button,'aria-label',(open===list.length&&open>0?'Close ':'Open ')+key+' doors · '+s.label);}
 const sideToggle=group.querySelector('[data-light-sides]'),hasSides=!!(s.sides.courtyard.length||s.sides.rear.length),sides=group.querySelector('.lightQuickSides');sideToggle.hidden=!hasSides;attr(sideToggle,'aria-expanded',sidesExpanded&&hasSides);sides.hidden=!sidesExpanded||!hasSides;
 const view=group.querySelector('[data-light-view]'),campus=s.target==='all'||s.target==='other',viewLabel=s.target==='other'?'View campus for Other rooms':'View '+s.label;setText(view,'View');attr(view,'aria-label',viewLabel);attr(view,'title',viewLabel);view.disabled=!root.hopeSimulationView?.focusTarget;
 setText(status,s.keys.length?s.open+' / '+s.keys.length+' room doors open · '+s.label:'No controlled room doors in this target');
 // Keep existing compact light switches explicit when a preset changes the target.
 for(const b of panel.querySelectorAll('[data-quick-power]')){const verb=b.dataset.quickPower==='1'?'on':'off';setText(b,'Lights '+verb);attr(b,'aria-label',s.label+' lights '+verb);attr(b,'title',s.label+' lights '+verb);}
 return s;
}
function setTarget(value){if(!Object.hasOwn(targetLabels,value))return false;source.value=value;source.dispatchEvent(new root.Event('change',{bubbles:true}));refresh();return true;}
function setDoors(open,face='all'){if(typeof open!=='boolean'||!['all','courtyard','rear'].includes(face))return false;const s=snapshot(),keys=face==='all'?s.keys:s.sides[face];if(keys.length)doors.setStates(Object.fromEntries(keys.map(key=>[key,open])));refresh();return keys.length;}
function toggleSide(face){if(!['courtyard','rear'].includes(face))return false;const s=snapshot(),keys=s.sides[face];return setDoors(!keys.every(key=>s.states[key]===true),face);}
function viewTarget(){const applied=root.hopeSimulationView?.focusTarget?.(currentTarget())||false;if(applied&&root.Event&&root.dispatchEvent)root.dispatchEvent(new root.Event('hope-simulation-view-change'));return applied;}
function toggleSides(){sidesExpanded=!sidesExpanded;refresh();return sidesExpanded;}
select.addEventListener('change',()=>setTarget(select.value));source.addEventListener('change',refresh);
group.querySelector('#hopeLightKeepOnLeave')?.addEventListener('change',event=>{root.hopeVisualLight?.setKeepOnLeave?.(event.target.checked);refresh();});
group.addEventListener('click',event=>{const button=event.target.closest?.('button');if(!button||button.disabled)return;if(button.hasAttribute('data-light-view'))viewTarget();else if(button.hasAttribute('data-light-sides'))toggleSides();else if(button.dataset.lightDoors)setDoors(button.dataset.lightDoors==='open');else if(button.dataset.lightDoorSide)toggleSide(button.dataset.lightDoorSide);});
panel.addEventListener('click',refresh);
if(root.MutationObserver){const observer=new root.MutationObserver(refresh);for(const node of [panel,doc.getElementById('classroomDoorsTool'),...panel.querySelectorAll('[data-power],[data-light-preset]')].filter(Boolean))observer.observe(node,{attributes:true,attributeFilter:node===panel?['hidden']:['aria-pressed']});}
for(const type of ['keydown','keyup'])group.addEventListener(type,event=>event.stopPropagation());
root.hopeLightQuickControls={refresh,setTarget,setDoors,toggleSide,viewTarget,toggleSides,get:()=>{const s=snapshot();return {target:s.target,label:s.label,doorCount:s.keys.length,open:s.open,keys:[...s.keys],sidesExpanded};}};
refresh();
})(typeof window!=='undefined'?window:globalThis);
