/* Equal photo/model frames; presentation only, never changes a saved camera. */
(function(root){
'use strict';
function geometry(width,height,aspect,orientation='side-by-side'){
 const W=Math.max(240,Number(width)||240),H=Math.max(200,Number(height)||200),A=Math.max(.1,Number(aspect)||1),gap=12;
 const sidebar=W>=900||(W>=640&&H<600),panelW=sidebar?(W>=1000?238:190):W-2*gap;
 const panelH=sidebar?H-2*gap:Math.min(220,Math.max(150,H*.28));
 const areaW=sidebar?W-panelW-3*gap:W-2*gap,areaH=sidebar?H-74:H-panelH-84;
 if(orientation==='stacked'){
  const rowGap=42,cellH=Math.max(1,(areaH-rowGap)/2),w=Math.max(1,Math.min(areaW,cellH*A)),h=w/A;
  const x=gap+(areaW-w)/2,y=36+(Math.max(1,areaH)-2*h-rowGap)/2;
  return {sidebar,model:{x,y,w,h},photo:{x,y:y+h+rowGap,w,h},panel:{x:sidebar?W-panelW-gap:gap,y:sidebar?gap:H-panelH-gap,w:panelW,h:panelH}};
 }
 const cellW=(areaW-gap)/2,w=Math.max(1,Math.min(cellW,Math.max(1,areaH)*A)),h=w/A;
 const y=36+(Math.max(1,areaH)-h)/2,left=gap+(cellW-w)/2;
 return {sidebar,model:{x:left,y,w,h},photo:{x:gap+cellW+gap+(cellW-w)/2,y,w,h},panel:{x:sidebar?W-panelW-gap:gap,y:sidebar?gap:H-panelH-gap,w:panelW,h:panelH}};
}
root.HopePhotoLayoutMath={geometry};
const doc=root.document,scene=root.hopePhotoLayoutScene,main=doc?.getElementById('main'),panel=doc?.getElementById('photoComparePanel'),image=doc?.getElementById('compareImage');
if(!scene||!main||!panel||!image||doc.getElementById('hopePhotoEqualViews'))return;
const figure=image.parentElement,originalParent=figure.parentElement,originalNext=figure.nextSibling,originalId=figure.id,moved=[],sections=[],disclosures=[];
let enabled=false,active=false,orientation='side-by-side';
const make=(tag,text,id)=>{const el=doc.createElement(tag);if(text)el.textContent=text;if(id)el.id=id;return el;};
const toggle=make('button','Equal side-by-side','hopePhotoEqualViews');toggle.type='button';toggle.setAttribute('aria-pressed','false');toggle.title='Give the original photo and 3D model identical frame sizes';
panel.querySelector('.compare-heading').after(toggle);
const stackToggle=make('button','Stack views','hopePhotoStackViews');stackToggle.type='button';stackToggle.hidden=true;stackToggle.setAttribute('aria-pressed','false');stackToggle.title='Switch between equal side-by-side and vertically stacked views';toggle.after(stackToggle);
const label=make('div','3D model','hopePhotoModelLabel');label.hidden=true;main.appendChild(label);
function wrap(title,items){
 const nodes=items.map(q=>panel.querySelector(q)).filter(Boolean);if(!nodes.length)return;
 const details=make('details'),summary=make('summary',title);details.className='hopePhotoSection';details.appendChild(summary);panel.appendChild(details);sections.push(details);
 for(const node of nodes){const marker=make('span');marker.hidden=true;node.before(marker);moved.push({node,marker});details.appendChild(node);}
}
function arrange(){
 if(active)return;active=true;main.classList.add('hope-photo-paired');figure.id='hopePhotoReferenceFrame';main.appendChild(figure);label.hidden=false;
 wrap('Photo folders',['#v32PhotoFolderBox','#v32PhotoEvidenceNote']);
 wrap('Review & save',['.v27-review-actions','#v39SuggestedBox','#v27ReviewHelp','#v27ReviewStatus']);
 wrap('Lens angle',['#v27AnglePresets']);
 // Existing movement, advanced and checklist panels are already disclosures.
 for(const el of panel.querySelectorAll('details')){if(!sections.includes(el))disclosures.push({el,open:el.open});el.open=false;}
}
function restore(){
 if(!active)return;active=false;main.classList.remove('hope-photo-paired','hope-photo-paired-bottom');label.hidden=true;
 if(originalNext?.parentNode===originalParent)originalParent.insertBefore(figure,originalNext);else originalParent.appendChild(figure);
 if(originalId)figure.id=originalId;else figure.removeAttribute('id');
 for(const {node,marker} of moved.splice(0)){marker.before(node);marker.remove();}
 for(const el of sections.splice(0))el.remove();
 for(const {el,open}of disclosures.splice(0))el.open=open;
}
function setVars(name,rect){for(const [key,value]of Object.entries(rect))main.style.setProperty('--hope-photo-'+name+'-'+key,value+'px');}
root.hopePhotoCompareLayout={
 getFrame(width,height,aspect){if(!enabled){restore();return null;}arrange();const layout=geometry(width,height,aspect,orientation);main.classList.toggle('hope-photo-paired-bottom',!layout.sidebar);setVars('reference',layout.photo);setVars('controls',layout.panel);setVars('model',layout.model);return layout;},
 setEnabled(value){enabled=!!value;toggle.setAttribute('aria-pressed',String(enabled));toggle.textContent=enabled?'Return to standard layout':'Equal side-by-side';stackToggle.hidden=!enabled;if(!enabled)restore();scene.refresh();return enabled;},
 setOrientation(value){orientation=value==='stacked'?'stacked':'side-by-side';stackToggle.setAttribute('aria-pressed',String(orientation==='stacked'));stackToggle.textContent=orientation==='stacked'?'Place side by side':'Stack views';if(enabled)scene.refresh();return orientation;},
 isEnabled:()=>enabled,
 close(){restore();},
 get:()=>({enabled,active,orientation})
};
toggle.addEventListener('click',()=>root.hopePhotoCompareLayout.setEnabled(!enabled));
stackToggle.addEventListener('click',()=>root.hopePhotoCompareLayout.setOrientation(orientation==='stacked'?'side-by-side':'stacked'));
})(typeof window!=='undefined'?window:globalThis);
