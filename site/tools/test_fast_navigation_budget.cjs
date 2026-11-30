'use strict';
// Exercise the production scheduler and pixel budget with an orbit gesture
// stream. Draw timings in this harness are scheduled frames, not device FPS.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const budget=html.match(/function hopeQualityPixelRatio\(software\)\{[\s\S]+?\n\}/)?.[0];
const tick=html.match(/function v8Tick\(now\)\{[\s\S]+?\n\}/)?.[0];
assert(budget&&tick);
for(const backend of ['software','webgl']){
 const software=backend==='software',frames=[];
 let time=0,pending=false;
 const c={
  cam:{yaw:0,el:.2,dist:22,t:[1,1,0]},nav:{mode:'orbit'},state:{},section:{},
  canvas:{clientWidth:430,clientHeight:900},devicePixelRatio:3,screenW:430,screenH:900,
  renderStats:{},renderQuality:'low',gl:software?null:{},renderPresets:{high:{dpr:2}},
  v8Only:false,v8Tour:false,dest:null,active:'',photoNavKeys:new Set(),comparePanel:{hidden:true},
  hopeCameraGestureUntil:0,v8LastDrawKey:'',v8Pending:false,
  advanceSchoolTourEntrance:undefined,
  v8LastTick:0,v8LastRender:-Infinity,lastCpu:0,v15LensFov:46,v15LensRoll:0,
  clamp:(n,min,max)=>Math.max(min,Math.min(max,n)),v8NeedsMotion:()=>false,
  draw(){const pixels=c.hopeQualityPixelRatio(software)**2*430*900;frames.push({time,preview:c.renderStats.interactive,pixels});},
  v8Wake(){pending=true;}
 };
 vm.createContext(c);vm.runInContext(budget+'\n'+tick,c);
 c.v8Tick(0);
 for(let frame=1;frame<=30;frame++){
  time=frame*1000/60;c.cam.yaw+=.01;c.hopeCameraGestureUntil=time+150;
  pending=false;c.v8Tick(time);
 }
 const responses=frames.filter(f=>f.preview);
 assert.equal(responses.length,software?15:30);
 assert(responses.every(f=>f.pixels===frames[0].pixels),'a drag preserves the original sampling grid');
 const lastYaw=c.cam.yaw;
 while(pending&&time<=800){time+=1000/60;pending=false;c.v8Tick(time);}
 assert.equal(pending,false,'the scheduler sleeps once movement ends');
 assert.equal(c.renderStats.interactive,false);
 assert.equal(c.cam.yaw,lastYaw);
 const total=frames.length;c.v8Tick(time+100);
 assert.equal(frames.length,total,'the same pose is not drawn again just to refine its resolution');
 for(const [width,height,dpr,phone] of [[320,300,3,true],[390,650,3,true],[844,390,2,true],[1920,1080,1,false],[3840,2160,2,false]]){
  Object.assign(c.canvas,{clientWidth:width,clientHeight:height});
  c.devicePixelRatio=dpr;c.renderStats.phoneSimulation=phone;
  const settled=c.hopeQualityPixelRatio(software);
  c.renderStats.interactive=true;
  assert.equal(c.hopeQualityPixelRatio(software),settled);
  assert(settled<=dpr);
  assert(width*height*settled**2<=(software?400000:1310720)+.01,'Fast stays bounded on a large display');
  if(width===390)assert(settled>=1,'the phone camera keeps at least one sample per CSS pixel');
  if(width===1920)assert(settled>=(software?.43:.78),'desktop motion maintains a readable canvas');
  c.renderStats.interactive=false;
 }
 c.renderQuality='high';c.cam.yaw+=.05;c.hopeCameraGestureUntil=time+150;c.v8Tick(time+33);
 assert.equal(frames.at(-1).preview,false);
 assert.equal(c.hopeQualityPixelRatio(false),2,'Full quality keeps its independent DPR');
 console.log({backend,scheduledDragFrames:responses.length,stablePixels:Math.round(responses[0].pixels)});
}
