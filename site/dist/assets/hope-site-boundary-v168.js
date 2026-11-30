(function(root){
 'use strict';
 const doc=root.document,main=doc.getElementById('main'),geometry=root.hopeBoundaryGeometry,nav=root.hopeCampusNavigation;
 if(!main||!geometry||!nav)return;
 const definition=geometry.get(),points=definition.points,ns='http://www.w3.org/2000/svg';
 function node(name,attrs,parent){const el=doc.createElementNS(ns,name);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,String(v));parent.appendChild(el);return el;}
 const svg=node('svg',{id:'hopeSiteBoundaryOverlay','aria-hidden':'true'},main);
 const halo=node('path',{fill:'none',stroke:'#fff','stroke-width':4,'stroke-opacity':'.9','stroke-linejoin':'round'},svg);
 const path=node('path',{fill:'none',stroke:'#d34736','stroke-width':2,'stroke-linejoin':'round'},svg);
 const dots=points.map((_,i)=>({dot:node('circle',{r:3,fill:'#fff',stroke:'#c23e30','stroke-width':1.4},svg),label:node('text',{'font-size':12,'font-weight':700,fill:'#a92d23',stroke:'#fff','stroke-width':3,'paint-order':'stroke'},svg)}));
 let enabled=false;
 dots.forEach((p,i)=>p.label.textContent=String(i));
 function get(){return {enabled,schematic:true,points:points.map(p=>[...p]),upi:definition.upi,officialUrl:definition.officialUrl};}
 function position(){
  const mode=nav.get().navigation;
  const visible=enabled&&mode!=='walk'&&mode!=='fly'&&!main.classList.contains('comparing')&&!main.classList.contains('v15-photo-frame')&&!doc.body.classList.contains('simExperienceOpen');
  svg.style.display=visible?'block':'none';if(!visible)return;
  const width=main.clientWidth,height=main.clientHeight;svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
  const p=points.map(([x,z])=>geometry.projectPoint([x,.05,z]));let value='';
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];if(a&&b)value+=`M${a.x.toFixed(2)},${a.y.toFixed(2)}L${b.x.toFixed(2)},${b.y.toFixed(2)}`;
   const show=a&&a.x>5&&a.y>5&&a.x<width-18&&a.y<height-18;
   dots[i].dot.style.display=dots[i].label.style.display=show?'':'none';
   if(a){dots[i].dot.setAttribute('cx',a.x);dots[i].dot.setAttribute('cy',a.y);dots[i].label.setAttribute('x',a.x+7);dots[i].label.setAttribute('y',a.y-6);}
  });halo.setAttribute('d',value);path.setAttribute('d',value);
 }
 function setEnabled(value){enabled=!!value;const input=doc.getElementById('hopeBoundaryVisible');if(input)input.checked=enabled;position();nav.refresh();return get();}
 function overview(){
  root.HOPEGuidedVisit?.stop({restore:false});root.HOPESimpleViewer?.closePanel();
  const project=nav.get().project;nav.project(project==='outdoor'?'existing':project);nav.clearSelection();setEnabled(true);
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  return nav.transition({yaw:-Math.PI/2,el:Math.PI/2-.003,dist:Math.max(x1-x0,z1-z0)*(root.innerWidth<700?2.25:1.5),t:[(x0+x1)/2,0,(z0+z1)/2]});
 }
 function entranceView(){
  root.HOPEGuidedVisit?.stop({restore:false});root.HOPESimpleViewer?.closePanel();
  const project=nav.get().project;nav.project(project==='outdoor'?'existing':project);nav.clearSelection();
  const e=definition.entrance,dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],len=Math.hypot(dx,dz);
  return nav.transition({yaw:Math.atan2(dz/len,-dx/len),el:.16,dist:15,t:[e.center[0],1.0,e.center[1]]});
 }
 function menu(){
  const entrance=definition.entrance,photo=entrance.photoEstimates;
  const gateMeasurements=`<p class="hope-small"><strong>Photo estimates</strong><br><span>Clear gate width</span> · <strong>${photo.clearWidth} m</strong><br><span>Gate pier to Block B corner</span> · <strong>≈ ${photo.pierToBlockB} m</strong><br><span>Gate pier to Block B corner in the model</span> · <strong>≈ ${entrance.modelPierToBlockB.toFixed(1)} m</strong></p>`;
  return `<section class="hope-boundary-menu" aria-label="Site boundary"><div class="hope-section-label">SITE BOUNDARY</div><label class="hope-boundary-switch"><input id="hopeBoundaryVisible" type="checkbox" ${enabled?'checked':''}><span>Show planning boundary</span></label><p class="hope-small">The red line is an approximate planning reference based on the adjusted parcel plan. The blue fence and gate follow the campus photos and marked views.</p><button type="button" class="hope-action" data-boundary-view><strong>Planning boundary overview</strong><span>View the whole outline from above</span></button><button type="button" class="hope-action" data-boundary-entrance><strong>Entrance view</strong><span>Two photo-informed concrete piers</span></button>${gateMeasurements}<a class="hope-source-link" href="https://landinformation.lands.rw/" target="_blank" rel="noopener noreferrer">Official parcel lookup ↗</a><div class="hope-boundary-upi"><span>UPI: <strong>5/03/10/01/774</strong></span><button type="button" data-boundary-copy>Copy UPI</button></div><p class="hope-small" data-boundary-copy-status aria-live="polite"></p></section>`;}
 doc.addEventListener('change',e=>{if(e.target.id==='hopeBoundaryVisible')setEnabled(e.target.checked);});
 doc.addEventListener('click',async e=>{
  if(e.target.closest?.('[data-boundary-view]'))overview();
  if(e.target.closest?.('[data-boundary-entrance]'))entranceView();
  if(e.target.closest?.('[data-boundary-copy]')){const status=doc.querySelector('[data-boundary-copy-status]');try{await root.navigator.clipboard.writeText(definition.upi);if(status)status.textContent='UPI copied';}catch{if(status)status.textContent='UPI: '+definition.upi;}}
 });
 root.hopeSiteBoundary={get,setEnabled,overview,entranceView,position,menu};
 root.addEventListener('resize',position);new MutationObserver(position).observe(main,{attributes:true,attributeFilter:['class']});
 new MutationObserver(position).observe(doc.body,{attributes:true,attributeFilter:['class']});
 position();
})(window);
