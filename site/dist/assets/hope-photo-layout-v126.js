/* Equal photo/model frames; presentation only, never changes a saved camera. */
(function(root){
'use strict';
function geometry(width,height,aspect,orientation='side-by-side',topInset=0){
 const W=Math.max(240,Number(width)||240),H=Math.max(200,Number(height)||200),A=Math.max(.1,Number(aspect)||1);
 const narrow=W<=760||(W<=1000&&H<=430),gap=narrow?8:12;
 const sidebar=W>=900||(W>=640&&H<600),panelW=sidebar?(W>=1000?238:190):W-2*gap;
 const panelH=sidebar?H-2*gap:narrow?Math.min(180,Math.max(108,H*.24)):Math.min(220,Math.max(150,H*.28));
 const panel={x:sidebar?W-panelW-gap:gap,y:sidebar?gap:H-panelH-gap,w:panelW,h:panelH};
 const areaW=sidebar?W-panelW-3*gap:W-2*gap,top=(narrow?27:36)+topInset;
 const areaH=Math.max(1,(sidebar?H-30:panel.y-30)-top),rowGap=narrow?36:42;
 const sideW=Math.max(1,Math.min((areaW-gap)/2,areaH*A));
 const stackW=Math.max(1,Math.min(areaW,Math.max(1,(areaH-rowGap)/2)*A));
 const stacked=orientation==='stacked'||(orientation==='auto'&&stackW>sideW);
 const w=stacked?stackW:sideW,h=w/A;
 const y=top+(areaH-(stacked?2*h+rowGap:h))/2;
 const x=gap+((stacked?areaW:(areaW-gap)/2)-w)/2;
 return {sidebar,orientation:stacked?'stacked':'side-by-side',model:{x,y,w,h},
  photo:{x:stacked?x:x+(areaW+gap)/2,y:stacked?y+h+rowGap:y,w,h},panel};
}
root.HopePhotoLayoutMath={geometry};
const doc=root.document,scene=root.hopePhotoLayoutScene,main=doc?.getElementById('main'),panel=doc?.getElementById('photoComparePanel'),image=doc?.getElementById('compareImage');
if(!scene||!main||!panel||!image||doc.getElementById('hopePhotoEqualViews'))return;
const figure=image.parentElement,originalParent=figure.parentElement,originalNext=figure.nextSibling,originalId=figure.id,moved=[],sections=[],disclosures=[];
let preference=null,enabled=false,active=false,orientation='auto',placement='side-by-side',tourComparison=null;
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
function syncButtons(){
 const enabledText=enabled?'Standard layout':'Compare photo and model';
 const directionText=placement==='stacked'?'Place side by side':'Stack views';
 if((root.hopeLanguage?.sourceText(toggle)??toggle.textContent)!==enabledText)toggle.textContent=enabledText;
 if((root.hopeLanguage?.sourceText(stackToggle)??stackToggle.textContent)!==directionText)stackToggle.textContent=directionText;
 if(toggle.getAttribute('aria-pressed')!==String(enabled))toggle.setAttribute('aria-pressed',String(enabled));
 if(stackToggle.getAttribute('aria-pressed')!==String(placement==='stacked'))stackToggle.setAttribute('aria-pressed',String(placement==='stacked'));
 stackToggle.hidden=!enabled;
}
root.hopePhotoCompareLayout={
 getFrame(width,height,aspect){
  // The main viewport already excludes the phone's project header and toolbar.
  // Fit into its actual size. Reusing the source aspect keeps calibration intact.
  enabled=tourComparison?.enabled??preference??(width<=760||(width<=1000&&height<=430));
  if(!enabled){restore();syncButtons();return null;}
  arrange();
  const layout=geometry(width,height,aspect,tourComparison?.orientation??orientation,doc.body.classList.contains('hope-tour-photo-review')?55:0);
  placement=layout.orientation;syncButtons();
  main.classList.toggle('hope-photo-paired-bottom',!layout.sidebar);
  setVars('reference',layout.photo);setVars('controls',layout.panel);setVars('model',layout.model);return layout;
 },
 beginTourComparison(){tourComparison={enabled:true,orientation:'auto'};},
 setEnabled(value){enabled=!!value;if(tourComparison)tourComparison.enabled=enabled;else preference=enabled;if(!enabled)restore();syncButtons();scene.refresh();return enabled;},
 setOrientation(value){const next=['stacked','side-by-side'].includes(value)?value:'auto';if(tourComparison)tourComparison.orientation=next;else orientation=next;if(enabled)scene.refresh();return next;},
 isEnabled:()=>enabled,
 close(){tourComparison=null;restore();},
 get(){const current=tourComparison?.orientation??orientation;return {enabled,active,orientation:current==='auto'?placement:current};}
};
toggle.addEventListener('click',()=>root.hopePhotoCompareLayout.setEnabled(!enabled));
stackToggle.addEventListener('click',()=>root.hopePhotoCompareLayout.setOrientation(placement==='stacked'?'side-by-side':'stacked'));
})(typeof window!=='undefined'?window:globalThis);
