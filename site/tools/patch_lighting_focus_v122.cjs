'use strict';
// Camera framing is intentionally separate from lamp/door/settings actions.
const fs=require('node:fs'),path=require('node:path');
function patch(html){
 if(!html.includes('function v122InspectZoomMax(')){
  const anchor='// Camera-only controls: no simulation open/reset/play call belongs in this bridge.';
  if(html.split(anchor).length!==2)throw Error('Expected unique camera-only bridge comment');
  html=html.replace(anchor,"function v122InspectZoomMax(fallback){return document.body?.classList?.contains?.('simInspectActive')?300:fallback;}\n"+anchor);
 }
 for(const [from,to]of [
  ['cam.dist=clamp(cam.dist*touchDist/d,v15Editing?.15:8,225)','cam.dist=clamp(cam.dist*touchDist/d,v15Editing?.15:8,v122InspectZoomMax(225))'],
  ['cam.dist=clamp(cam.dist*Math.exp(e.deltaY*.0010),v15Editing?.15:8,230)','cam.dist=clamp(cam.dist*Math.exp(e.deltaY*.0010),v15Editing?.15:8,v122InspectZoomMax(230))'],
  ['cam.dist=clamp(cam.dist*(direction>0?.82:1/.82),v15Editing?.15:8,230)','cam.dist=clamp(cam.dist*(direction>0?.82:1/.82),v15Editing?.15:8,v122InspectZoomMax(230))']
 ]){
  const phoneHandler=to.replace('v15Editing?.15:8','hopeOrbitZoomMin()');
  if(html.split(from).length===2)html=html.replace(from,to);
  else if(!html.includes(to)&&!html.includes(phoneHandler))throw Error('Expected actual simulation zoom handler: '+from);
 }
 if(!html.includes('// V122: target framing includes the roof and veranda envelope')){
  const anchor=" get:()=>({mode:v50PointerMode==='pan'?'pan':'orbit'})\n};";
  if(html.split(anchor).length!==2)throw Error('Expected unique simulation camera API anchor');
  const method=String.raw` // V122: target framing includes the roof and veranda envelope without changing layers.
 focusTarget(target){
  if(!['all','new','A','B','other'].includes(target))return false;
  const existing=window.hopeEvacuationScene?.existingData?.()||[],proposal=window.hopeR28Proposal?.getData?.()||{},proposed=[...(proposal.rooms||[]),proposal.bounds,proposal.roof,proposal.veranda].filter(Array.isArray),campus=target==='all'||target==='other';
  const boxes=campus?[...existing.map(r=>r.bounds),...proposed,...(window.hopeEvacuationScene?.extraGroups?.()||[]).map(r=>[r.x0,r.z0,r.x1,r.z1])]:target==='new'?proposed:existing.filter(r=>r.block===target).map(r=>r.bounds);
  // These three small edge/gutter meshes include the current existing veranda
  // and eave extents. Read only on explicit View, never on animation frames.
  for(const block of campus?['A','B']:[target])if(block==='A'||block==='B')for(const suffix of ['ROOF-EDGES','VERANDA-EDGES','VERANDA-GUTTER']){const o=meshes.find(o=>o.id==='EX-'+block+'-'+suffix&&!o.r28Retired);if(!o?.raw?.length)continue;const b=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6){b[0]=Math.min(b[0],o.raw[i]);b[1]=Math.min(b[1],o.raw[i+2]);b[2]=Math.max(b[2],o.raw[i]);b[3]=Math.max(b[3],o.raw[i+2]);}if(b[2]>b[0]&&b[3]>b[1])boxes.push(b);}
  if(!Array.isArray(boxes)||!boxes.length||!boxes.every(b=>Array.isArray(b)&&b.length>=4&&b.slice(0,4).every(Number.isFinite)&&b[2]>b[0]&&b[3]>b[1]))return false;
  const x0=Math.min(...boxes.map(b=>b[0]))-1.5,x1=Math.max(...boxes.map(b=>b[2]))+1.5,z0=Math.min(...boxes.map(b=>b[1]))-1.5,z1=Math.max(...boxes.map(b=>b[3]))+1.5;
  const yaw=campus?-2.35:target==='new'?-2.31:-.5,el=campus?.86:1.08,center=[(x0+x1)/2,1.5,(z0+z1)/2],w=canvas.clientWidth||window.innerWidth||1200,h=canvas.clientHeight||window.innerHeight||800,aspect=Math.max(.2,w/h),canvasBox=canvas.getBoundingClientRect(),scaleX=w/(canvasBox.width||w),scaleY=h/(canvasBox.height||h);
  let pane={left:12,top:12,right:w-12,bottom:h-12};
  const mobile=(window.innerWidth||w)<=700||((window.innerWidth||w)<=1000&&(window.innerHeight||h)<=500),relative=node=>{const b=node.getBoundingClientRect();return {left:(b.left-canvasBox.left)*scaleX,top:(b.top-canvasBox.top)*scaleY,right:(b.right-canvasBox.left)*scaleX,bottom:(b.bottom-canvasBox.top)*scaleY};};
  if(mobile){
   const caption=document.getElementById('hopeSimSceneCaption');if(caption&&!caption.hidden){const b=relative(caption);if(b.bottom>0&&b.top<h*.4&&b.bottom<h*.5)pane.top=Math.max(pane.top,b.bottom+8);}
   const panel=document.getElementById('hopeLightPanel');if(panel&&!panel.hidden&&!panel.classList.contains('simMobileMinimized')){const b=relative(panel);if(b.right>pane.left&&b.left<pane.right&&b.bottom>pane.top&&b.top<pane.bottom){const options=[{...pane,right:Math.min(pane.right,b.left-10)},{...pane,left:Math.max(pane.left,b.right+10)},{...pane,bottom:Math.min(pane.bottom,b.top-10)},{...pane,top:Math.max(pane.top,b.bottom+10)}].filter(p=>p.right-p.left>=100&&p.bottom-p.top>=90).sort((a,b)=>(b.right-b.left)*(b.bottom-b.top)-(a.right-a.left)*(a.bottom-a.top));if(options.length)pane=options[0];}}
  }
  const flip=v21UsesStandardPhotoProjection()?1:-1,xLimits=[(pane.left/w*2-1)*flip,(pane.right/w*2-1)*flip].sort((a,b)=>a-b),yLimits=[1-pane.bottom/h*2,1-pane.top/h*2],nx=(xLimits[0]+xLimits[1])/2,ny=(yLimits[0]+yLimits[1])/2;
  const halfV=Math.tan(46*Math.PI/360),halfH=halfV*aspect,r=[Math.cos(yaw),0,-Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(el),Math.cos(el),-Math.cos(yaw)*Math.sin(el)],towardEye=[Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)],dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  let dist=12;
  // Fit real bounds plus a vertical camera envelope into the unoccluded pane.
  for(const x of [x0,x1])for(const y of [0,5])for(const z of [z0,z1]){const q=[x-center[0],y-center[1],z-center[2]],depth=dot(q,towardEye),rx=dot(q,r)/halfH,uy=dot(q,up)/halfV;dist=Math.max(dist,(rx+xLimits[1]*depth)/(xLimits[1]-nx),(-rx-xLimits[0]*depth)/(nx-xLimits[0]),(uy+yLimits[1]*depth)/(yLimits[1]-ny),(-uy-yLimits[0]*depth)/(ny-yLimits[0]));}
  dist=Math.min(campus?300:225,dist*1.10);const t=center.map((n,i)=>n-r[i]*nx*halfH*dist-up[i]*ny*halfV*dist),pose={yaw,el,dist,t};
  stopV8Tour();nav.keys.clear();nav.velocity=[0,0,0];nav.vertical=0;resetStick();resetLookStick();resetWalkJump();setNavigationMode('orbit');cam=pose;dest=null;savedOrbit=null;v50PointerMode='orbit';window.hopeViewTools?.setMode('orbit');setActiveView('');v15LensFov=46;v15LensRoll=0;v21StandardPresetActive=false;updateNavReadout(true);redrawNow();v8Wake();return true;
 },
`;
  const previous=[' // V122: target framing fits the visible canvas pane',' // V122: explicit target framing'].find(marker=>html.includes(marker));
  if(previous){const start=html.indexOf(previous),end=html.indexOf(anchor,start);if(start<0||end<start)throw Error('Expected previous v122 target-framing method');html=html.slice(0,start)+method+html.slice(end);}
  else html=html.replace(anchor,method+anchor);
 }
 html=html.replace('dist=Math.min(225,dist*1.10);const t=center.map','dist=Math.min(campus?300:225,dist*1.10);const t=center.map');
 const old="sync();document.getElementById('focusExtension')?.click();state.roofNew=false;redrawNow();}if(b.dataset.circuit)",next="sync();redrawNow();}if(b.dataset.circuit)";
 if(html.includes(old))html=html.replace(old,next);
 else if(!html.includes(next))throw Error('Expected current-design action anchor');
 return html;
}
module.exports={patch};
if(require.main===module){const file=process.argv[2]||path.join(__dirname,'../dist/index.html'),html=fs.readFileSync(file,'utf8'),out=patch(html);fs.writeFileSync(file,out);console.log(out===html?'Lighting focus v122 already installed':'Installed explicit lighting focus v122');}
