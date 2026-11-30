/* Keep budget references in the usable 3D viewport, including side sheets. */
(function(root){
'use strict';
function freeArea(viewport,model,panel,dock){
 const margin=12,base={left:Math.max(margin,model?.left||0),top:Math.max(70,model?.top||0)+margin,right:Math.min(viewport.w-margin,model?.right||viewport.w),bottom:Math.min(viewport.h-margin,model?.bottom||viewport.h)};
 let spaces=[base];
 for(const obstacle of [panel,dock].filter(Boolean)){
  const b={left:obstacle.left-margin,top:obstacle.top-margin,right:obstacle.right+margin,bottom:obstacle.bottom+margin};
  spaces=spaces.flatMap(a=>b.right<=a.left||b.left>=a.right||b.bottom<=a.top||b.top>=a.bottom?[a]:[{...a,right:Math.min(a.right,b.left)},{...a,left:Math.max(a.left,b.right)},{...a,bottom:Math.min(a.bottom,b.top)},{...a,top:Math.max(a.top,b.bottom)}]).filter(a=>a.right-a.left>=140&&a.bottom-a.top>=80);
 }
 return spaces.sort((a,b)=>(b.right-b.left)*(b.bottom-b.top)-(a.right-a.left)*(a.bottom-a.top))[0]||null;
}
root.HopeModelPriceLayout={freeArea};
const doc=root.document;if(!doc||!root.hopeSupportScene)return;const node=doc.createElement('div');node.id='hopeModelPriceLabel';node.hidden=true;doc.body.appendChild(node);
node.setAttribute('aria-label','Selected project budget item');
let key='';
function rect(id){const element=doc.getElementById(id);if(!element||element.hidden)return null;const box=element.getBoundingClientRect();return box.width>0&&box.height>0?box:null;}
function showInclusions(){
 const panel=doc.getElementById('hopeSupportPanel'),details=doc.getElementById('hopeSupportInclusions');if(!panel||panel.hidden||!details)return;
 // Forward the existing control actions so their labels and mobile state stay in sync.
 if(doc.body.classList.contains('hopePhoneSim'))doc.getElementById('hopePhoneDock')?.querySelector('[data-sheet="expanded"]')?.click();
 if(panel.classList.contains('simMobileMinimized'))panel.querySelector('.simMinimizedReturn')?.click();
 if(panel.classList.contains('simMobileCollapsed'))panel.querySelector('.simMobileToggle')?.click();
 details.open=true;details.querySelector('summary')?.focus?.({preventScroll:true});
 details.scrollIntoView?.({block:'nearest',behavior:root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function update(){
 const points=root.hopeSupportScene?.projectPriceLabels?.()||[],panel=doc.getElementById('hopeSupportPanel');
 if(!points.length||!panel||panel.hidden){node.hidden=true;return;}
 const phone=doc.body.classList.contains('hopePhoneSim');
 if(phone&&doc.body.dataset.hopePhoneSheet!=='model'){node.hidden=true;return;}
 const model=rect('main'),canvas=phone?rect('view'):null;
 const area=freeArea({w:root.innerWidth,h:root.innerHeight},canvas||model,rect('hopeSupportPanel'),rect('hopeSimSceneCaption'));
 if(!area){node.hidden=true;return;}
 // Choose an actual highlighted room visible from this camera, not a fixed CL01 anchor.
 const center={x:(area.left+area.right)/2,y:(area.top+area.bottom)/2},candidates=points.filter(p=>p.z>=.1&&Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>canvas?{...p,x:p.x+canvas.left,y:p.y+canvas.top}:p);
 const p=candidates.sort((a,b)=>Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y))[0];
 if(!p){node.hidden=true;return;}
 const item=root.hopeSupportSchool?.selection?.(),value=item?[item.price,item.label,item.quantityText]:['Price to confirm','Project scope',''];
 const next=JSON.stringify(value);if(next!==key){key=next;node.replaceChildren();const tag=doc.createElement('small');tag.textContent='BOQ REFERENCE';const name=doc.createElement('b');name.textContent=value[1];const title=doc.createElement('strong');title.textContent=value[0];const note=doc.createElement('span');note.textContent=value[2];const scope=doc.createElement('button');scope.type='button';scope.textContent='Delivery & installation →';scope.addEventListener('click',showInclusions);node.append(tag,name,title,note,scope);}
 node.dataset.compact=String(area.bottom-area.top<170);
 node.style.maxWidth=Math.min(240,area.right-area.left)+'px';node.hidden=false;
 let box=node.getBoundingClientRect();
 if(box.height>area.bottom-area.top){node.dataset.compact='true';box=node.getBoundingClientRect();}
 if(box.height>area.bottom-area.top){node.hidden=true;return;}
 const half=Math.min(box.width,area.right-area.left)/2,height=box.height;
 const x=Math.max(area.left+half,Math.min(area.right-half,p.x)),y=Math.max(area.top+height,Math.min(area.bottom,p.y-14));
 node.dataset.detached=String(Math.abs(x-p.x)>40||Math.abs(y-(p.y-14))>40);
 node.style.left=x+'px';node.style.top=y+'px';
}
const supportPanel=doc.getElementById('hopeSupportPanel');if(supportPanel){new MutationObserver(update).observe(supportPanel,{attributes:true,attributeFilter:['hidden','class'],subtree:true,childList:true});if(root.ResizeObserver)new root.ResizeObserver(update).observe(supportPanel);}
root.addEventListener('resize',update);root.addEventListener('hope-phone-viewport',update);root.hopeModelPriceLabels={update,showInclusions};
})(typeof window!=='undefined'?window:globalThis);
