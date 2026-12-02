'use strict';
// Executes the actual focus helper, independently of the large model startup.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8'),start=html.indexOf(' focusTarget(target,options={}){'),end=html.indexOf('\n get:()=>',start);assert(start>0&&end>start);
const box=[23.85,.7,48.65,14.2],rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
const outlet=[22.37,3.54,7.78],inlet=[18.14,2.48,4.50],collectorBox=[inlet[0],inlet[2],outlet[0],outlet[2]],tank=[17.1,3.4,19.7,5.8],catchment=[tank[0],box[1],box[2],box[3]];
for(const layout of [{w:1363,h:742,caption:[22,68,670,140],panel:[945,70,1349,720],pane:{left:12,top:90,right:935,bottom:730}},{w:390,h:786,panel:[8,516,382,836],pane:{left:12,top:12,right:378,bottom:448}}]){
 const {w,h}=layout,panel={hidden:false,classList:{contains:()=>false},getBoundingClientRect:()=>rect(...layout.panel)};
 const c={console,Math,Number,Array,meshes:[],cam:{yaw:0,el:1,dist:90,t:[35,0,25]},dest:null,nav:{keys:new Set(),velocity:[],vertical:0},canvas:{clientWidth:w,clientHeight:h,getBoundingClientRect:()=>rect(0,58,w,58+h)},document:{getElementById:id=>id==='hopeRainPanel'?panel:null},stopV8Tour(){},resetStick(){},resetLookStick(){},resetWalkJump(){},setNavigationMode(){},setActiveView(){},updateNavReadout(){},redrawNow(){},v8Wake(){},v21UsesStandardPhotoProjection:()=>false};
 const caption=layout.caption&&{hidden:false,getBoundingClientRect:()=>rect(...layout.caption)};
 const tourDock={hidden:false,getBoundingClientRect:()=>rect(12,80,356,170)};
 c.document.getElementById=id=>({
  hopeRainPanel:panel,hopeSunPanel:panel,hopeSimSceneCaption:caption,hopeSchoolTourSimulationDock:tourDock
 })[id]||null;
 vm.createContext(c);vm.runInContext(html.slice(html.indexOf("function hopePhoneSimulationActive()"),html.indexOf("function cameraMatrix(){")),c);
 c.window=c;c.innerWidth=w;c.innerHeight=h+58;c.matchMedia=()=>({matches:false});c.hopeR28Proposal={getData:()=>({rooms:[box],bounds:box,roof:box,veranda:box})};
 c.hopeRainPhysicalRoutes={routes:[{id:'R28-RT01-COLLECTOR-ESTIMATED',tank:'RT01',points:[outlet,inlet]}]};
 c.hopeR28Existing={bounds:()=>({rt01:tank})};
 vm.runInContext('window.focus=({'+html.slice(start,end)+'}).focusTarget;',c);
 const collectorAndTank=[tank[0],tank[1],collectorBox[2],tank[3]];
 for(const [target,bounds,options] of [
  ['new',box,{panelId:'hopeRainPanel'}],['collector',collectorAndTank,{panelId:'hopeRainPanel'}],
  ['new',catchment,{panelId:'hopeRainPanel',collectorTank:'RT01'}],
  ['new',box,{panelId:'hopeSunPanel',sunVeranda:true}]
 ]){
  assert(c.focus(target,options));
  const cam=c.cam,r=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],up=[-Math.sin(cam.yaw)*Math.sin(cam.el),Math.cos(cam.el),-Math.cos(cam.yaw)*Math.sin(cam.el)],eye=[Math.sin(cam.yaw)*Math.cos(cam.el),Math.sin(cam.el),Math.cos(cam.yaw)*Math.cos(cam.el)],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),halfV=Math.tan(46*Math.PI/360),halfH=halfV*w/h;
  const pane=options.collectorTank||options.sunVeranda?{...layout.pane,top:120}:layout.pane;
  if(options.sunVeranda)assert.equal(cam.yaw,-.27,'sunlight uses the front of the veranda');
  for(const x of [bounds[0],bounds[2]])for(const y of [0,5])for(const z of [bounds[1],bounds[3]]){const q=[x-cam.t[0],y-cam.t[1],z-cam.t[2]],depth=cam.dist-dot(q,eye),px=(1-dot(q,r)/(halfH*depth))*w/2,py=(1-dot(q,up)/(halfV*depth))*h/2;assert(px>=pane.left&&px<=pane.right&&py>=pane.top&&py<=pane.bottom,target+' stays clear of simulation and tour controls: '+JSON.stringify({px,py,pane}));}
 }
 c.performance={now:()=>100000};c.v8LastTick=0;assert(c.focus('new',{panelId:'hopeRainPanel',animate:true,rainFocus:true,transitionRate:1.4}));assert.equal(c.v8LastTick,100000,'Rain starts from current time instead of consuming an idle gap');
}
console.log('PASS: rain’s roof-to-RT01 framing and the sun veranda angle stay clear of desktop and phone controls.');
