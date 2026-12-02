(function(root){
'use strict';
const doc=root.document,node=doc.createElement('div');node.id='hopeModelPriceLabel';node.hidden=true;doc.body.appendChild(node);
const rates={desks:['RWF 75,000','per pupil desk · BOQ reference'],teacher:['RWF 79,747','teacher table + chair · BOQ reference'],boards:['Price to confirm','Blackboards · installed rate unavailable'],shelves:['Price to confirm','Bookshelves & contents · illustrative']};
let key='';
function update(){
 const p=root.hopeSupportScene?.projectPriceLabels?.()[0];
 if(!p||p.z<.1||!Number.isFinite(p.x)||!Number.isFinite(p.y)){node.hidden=true;return;}
 const viewport={w:root.innerWidth,h:root.innerHeight},panel=doc.getElementById('hopeSupportPanel').getBoundingClientRect();
 // The model remains visible to the left on desktop and above the sheet on phones.
 const mobile=viewport.w<=700,area={left:12,top:85,right:mobile?viewport.w-12:Math.min(viewport.w-12,panel.left-16),bottom:mobile?panel.top-12:viewport.h-85};
 if(area.right-area.left<140||area.bottom-area.top<65){node.hidden=true;return;}
 const value=p.topic==='classrooms'?['RWF 62.2 million','Three classrooms · BOQ reference']:p.topic==='furniture'?(rates[p.item]||['Price to confirm','Installed rate unavailable']):['Water & lighting','Scope and installed price to confirm'];
 const next=JSON.stringify(value);if(next!==key){key=next;node.replaceChildren();const title=doc.createElement('strong');title.textContent=value[0];const note=doc.createElement('span');note.textContent=value[1];node.append(title,note);}
 node.style.maxWidth=Math.min(240,area.right-area.left)+'px';node.hidden=false;
 const box=node.getBoundingClientRect(),half=Math.min(box.width,area.right-area.left)/2,height=Math.min(box.height,area.bottom-area.top);
 const x=Math.max(area.left+half,Math.min(area.right-half,p.x)),y=Math.max(area.top+height,Math.min(area.bottom,p.y-14));
 node.dataset.detached=String(Math.abs(x-p.x)>40||Math.abs(y-(p.y-14))>40);
 node.style.left=x+'px';node.style.top=y+'px';
}
new MutationObserver(update).observe(doc.getElementById('hopeSupportPanel'),{attributes:true,attributeFilter:['hidden'],subtree:true,childList:true});
root.addEventListener('resize',update);root.hopeModelPriceLabels={update};
})(window);
