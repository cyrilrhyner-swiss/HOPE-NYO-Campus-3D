// Guarded core-input patch. Run only once on the v120 export; leaves simulation state untouched.
const fs=require('node:fs'),path=require('node:path');
function patch(html){
 if(html.includes('// V121: continuous touch pan')){
  // Upgrade the first integration with pointer-up distance and three-finger handover guards.
  const oldUp=" if(!pointers.has(e.pointerId))return;\n if(e.type==='pointercancel'",newUp=" if(!pointers.has(e.pointerId))return;\n const pt=pointerCoords(e);if(drag&&Math.hypot(pt.x-drag.pt.x,pt.y-drag.pt.y)>4)isMoved=true;\n if(e.type==='pointercancel'";
  const oldHandover=" else if(previous>1){const pt=[...pointers.values()][0];drag={x:pt.x,y:pt.y,pt:{...pt}};isMoved=true;}",newHandover=" else if(previous>1){const vs=[...pointers.values()],pt=vs[0];drag={x:pt.x,y:pt.y,pt:{...pt}};if(vs.length===2)touchDist=Math.hypot(vs[1].x-vs[0].x,vs[1].y-vs[0].y);isMoved=true;}";
  return html.replace(oldUp,newUp).replace(oldHandover,newHandover);
 }
 const start="canvas.addEventListener('pointerdown',e=>{const first=pointers.size===0;";
 const end="canvas.addEventListener('dblclick',e=>{if(nav.mode==='orbit'&&!cadTool.mode)goView('overview')});";
 const a=html.indexOf(start),b=html.indexOf(end,a);
 if(a<0||b<0||html.indexOf(start,a+1)>=0)throw Error('Expected unique v120 pointer-input block');
 const replacement=`// V121: continuous touch pan + pinch, with clean one/two-finger handover.
function panNavigationScreen(dx,dy){
 if(nav.mode==='orbit'){
  const s=cam.dist*.0013,r=navRight(),up=[-Math.sin(cam.yaw)*Math.sin(cam.el),Math.cos(cam.el),-Math.cos(cam.yaw)*Math.sin(cam.el)];
  for(let i=0;i<3;i++)cam.t[i]+=(-dx*r[i]+dy*up[i])*s;
 }else{
  const s=.012*nav.speed,r=navRight();
  if(nav.mode==='walk'){const f=navForward(true);moveNavigationEye((-dx*r[0]-dy*f[0])*s,0,(-dx*r[2]-dy*f[2])*s);}
  else{const up=[-Math.sin(cam.yaw)*Math.sin(cam.el),Math.cos(cam.el),-Math.cos(cam.yaw)*Math.sin(cam.el)];moveNavigationEye((-dx*r[0]+dy*up[0])*s,dy*up[1]*s,(-dx*r[2]+dy*up[2])*s);}
 }
}
canvas.addEventListener('pointerdown',e=>{
 const first=pointers.size===0,pt=pointerCoords(e);
 if(first){isMoved=false;pointerGestureHeld=false;pointerGestureStart=pointerGestureTime(e);}
 else{isMoved=true;pointerGestureHeld=true;}
 pointers.set(e.pointerId,pt);
 drag={x:e.clientX,y:e.clientY,btn:e.button,buttons:e.buttons,prevCamDist:cam.dist,pt};
 if(pointers.size===2){const vs=[...pointers.values()];touchDist=Math.hypot(vs[1].x-vs[0].x,vs[1].y-vs[0].y);}
 dest=null;canvas.setPointerCapture(e.pointerId);canvas.classList.add('drag');
});
canvas.addEventListener('pointermove',e=>{
 if(document.pointerLockElement===canvas||!pointers.has(e.pointerId))return;
 const old=pointers.get(e.pointerId),pt=pointerCoords(e);
 if(pointers.size===2){
  const before=[...pointers.values()],cx=(before[0].x+before[1].x)/2,cy=(before[0].y+before[1].y)/2;
  pointers.set(e.pointerId,pt);const vs=[...pointers.values()],d=Math.hypot(vs[1].x-vs[0].x,vs[1].y-vs[0].y);
  isMoved=true;panNavigationScreen((vs[0].x+vs[1].x)/2-cx,(vs[0].y+vs[1].y)/2-cy);
  if(touchDist>0&&d>1){if(nav.mode==='orbit')cam.dist=clamp(cam.dist*touchDist/d,v15Editing?.15:8,225);else freeDolly((d-touchDist)*.065);}
  touchDist=d;setActiveView('');v8Wake();return;
 }
 pointers.set(e.pointerId,pt);if(!drag||pointers.size!==1)return;
 const dx=pt.x-old.x,dy=pt.y-old.y;
 if(Math.hypot(pt.x-drag.pt.x,pt.y-drag.pt.y)>4)isMoved=true;
 const both=(e.buttons&3)===3;if(both)isMoved=true;
 if(nav.mode!=='orbit'){if(both||v50PointerMode==='pan')panNavigationScreen(dx,dy);else lookFree(dx,dy);v8Wake();return;}
 if(v50PointerMode==='pan'||e.buttons===2||e.buttons===4||both||e.shiftKey)panNavigationScreen(dx,dy);
 else{cam.yaw+=dx*.0062*(v21UsesStandardPhotoProjection()?-1:1);cam.el=clamp(cam.el+dy*.0057,-1.45,1.569);}
 setActiveView('');v8Wake();
});
function pointerUp(e){
 if(!pointers.has(e.pointerId))return;
 const pt=pointerCoords(e);if(drag&&Math.hypot(pt.x-drag.pt.x,pt.y-drag.pt.y)>4)isMoved=true;
 if(e.type==='pointercancel'||e.type==='lostpointercapture')isMoved=true;
 const previous=pointers.size;pointers.delete(e.pointerId);if(pointers.size<2)touchDist=0;
 if(pointers.size===0){pointerGestureHeld=pointerGestureHeld||(pointerGestureStart!==null&&pointerGestureTime(e)-pointerGestureStart>=400);pointerGestureStart=null;drag=null;canvas.classList.remove('drag');}
 else if(previous>1){const vs=[...pointers.values()],pt=vs[0];drag={x:pt.x,y:pt.y,pt:{...pt}};if(vs.length===2)touchDist=Math.hypot(vs[1].x-vs[0].x,vs[1].y-vs[0].y);isMoved=true;}
}
canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);canvas.addEventListener('lostpointercapture',pointerUp);canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{e.preventDefault();dest=null;if(nav.mode==='orbit'){cam.dist=clamp(cam.dist*Math.exp(e.deltaY*.0010),v15Editing?.15:8,230);setActiveView('')}else freeDolly(clamp(-e.deltaY*.028,-4,4));v8Wake();},{passive:false});
canvas.addEventListener('dblclick',e=>{if(nav.mode==='orbit'&&!cadTool.mode)goView('overview')});
// Camera-only controls: no simulation open/reset/play call belongs in this bridge.
window.hopeSimulationView={
 setMode(mode){if(!['orbit','pan'].includes(mode))return;const pose={...cam,t:[...cam.t]};setNavigationMode('orbit');cam=pose;dest=null;savedOrbit=null;v50PointerMode=mode;window.hopeViewTools?.setMode(mode);v8Wake();},
 zoom(direction){dest=null;if(nav.mode==='orbit')cam.dist=clamp(cam.dist*(direction>0?.82:1/.82),v15Editing?.15:8,230);else freeDolly(direction>0?1.4:-1.4);setActiveView('');v8Wake();},
 setPreset(key){
  const base={campus:{yaw:-2.35,el:.86,dist:83,t:[35,0,26]},classroom:{yaw:-2.6,el:1.08,dist:21,t:[36.475,1.4,5.9]},assembly:{yaw:-2.35,el:1.16,dist:35,t:[35,0,23]}}[key];if(!base)return;
  const pose={...base,t:[...base.t]};
  if(key==='classroom'&&window.hopeAirflowScene?.get().open){const s=window.hopeAirflowScene.get(),r=window.hopeAirflowScene.data().rooms[s.roomIndex];if(r)pose.t=[(r.x0+r.x1)/2,1.4,(r.z0+r.z1)/2];}
  stopV8Tour();nav.keys.clear();nav.velocity=[0,0,0];nav.vertical=0;resetStick();resetLookStick();resetWalkJump();setNavigationMode('orbit');cam=pose;dest=null;savedOrbit=null;v50PointerMode='orbit';window.hopeViewTools?.setMode('orbit');setActiveView('');v15LensFov=46;v15LensRoll=0;v21StandardPresetActive=false;updateNavReadout(true);redrawNow();v8Wake();
 },
 get:()=>({mode:v50PointerMode==='pan'?'pan':'orbit'})
};`;
 return html.slice(0,a)+replacement+html.slice(b+end.length);
}
module.exports={patch};
if(require.main===module){const file=process.argv[2]||path.join(__dirname,'../dist/index.html');const html=fs.readFileSync(file,'utf8'),out=patch(html);fs.writeFileSync(file,out);console.log(out===html?'v121 navigation already applied':'Applied v121 navigation core');}
