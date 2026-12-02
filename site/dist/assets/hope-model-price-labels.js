(function(root){
'use strict';
const doc=root.document;if(!doc||!root.hopeSupportScene)return;const node=doc.createElement('div');node.id='hopeModelPriceLabel';node.hidden=true;doc.body.appendChild(node);
node.setAttribute('aria-label','Selected project budget item');
let key='';
function update(){
 const p=root.hopeSupportScene?.projectPriceLabels?.()[0];
 if(!p||p.z<.1||!Number.isFinite(p.x)||!Number.isFinite(p.y)){node.hidden=true;return;}
 const viewport={w:root.innerWidth,h:root.innerHeight},panel=doc.getElementById('hopeSupportPanel').getBoundingClientRect();
 // The model remains visible to the left on desktop and above the sheet on phones.
 const mobile=viewport.w<=700,area={left:12,top:85,right:mobile?viewport.w-12:Math.min(viewport.w-12,panel.left-16),bottom:mobile?panel.top-12:viewport.h-85};
 if(area.right-area.left<140||area.bottom-area.top<80){node.hidden=true;return;}
 const item=root.hopeSupportSchool?.selection?.(),value=item?[item.price,item.label,item.quantityText]:['Price to confirm','Project scope',''];
 const next=JSON.stringify(value);if(next!==key){key=next;node.replaceChildren();const tag=doc.createElement('small');tag.textContent='BOQ REFERENCE';const name=doc.createElement('b');name.textContent=value[1];const title=doc.createElement('strong');title.textContent=value[0];const note=doc.createElement('span');note.textContent=value[2];const scope=doc.createElement('button');scope.type='button';scope.textContent='Delivery & installation →';scope.addEventListener('click',()=>{const details=doc.getElementById('hopeSupportInclusions');if(details){details.open=true;details.scrollIntoView?.({block:'nearest',behavior:root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});details.querySelector('summary')?.focus?.();}});node.append(tag,name,title,note,scope);}
 node.dataset.compact=String(area.bottom-area.top<155);
 node.style.maxWidth=Math.min(240,area.right-area.left)+'px';node.hidden=false;
 const box=node.getBoundingClientRect(),half=Math.min(box.width,area.right-area.left)/2,height=Math.min(box.height,area.bottom-area.top);
 const x=Math.max(area.left+half,Math.min(area.right-half,p.x)),y=Math.max(area.top+height,Math.min(area.bottom,p.y-14));
 node.dataset.detached=String(Math.abs(x-p.x)>40||Math.abs(y-(p.y-14))>40);
 node.style.left=x+'px';node.style.top=y+'px';
}
const supportPanel=doc.getElementById('hopeSupportPanel');if(supportPanel)new MutationObserver(update).observe(supportPanel,{attributes:true,attributeFilter:['hidden'],subtree:true,childList:true});
root.addEventListener('resize',update);root.hopeModelPriceLabels={update};
})(window);
