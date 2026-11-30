'use strict';
// Run the actual camera tick: no DOM rendering or model startup is needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8'),src=html.match(/function v8Tick\(now\)\{[\s\S]+?\n\}/)?.[0];assert(src);
function run(fps,rainFocus=true){
 const movement=[],c={Math,JSON,Infinity,cam:{yaw:0,el:.8,dist:80,t:[30,0,25]},dest:{yaw:-1,el:1.08,dist:35,t:[36,1.5,6],transitionRate:1.4,rainFocus},v8Pending:false,v8LastTick:0,comparePanel:{hidden:true},nav:{mode:'walk'},photoNavKeys:new Set(),v8Tour:false,advanceSchoolTourEntrance:()=>false,document:{getElementById:()=>({hidden:false})},clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),mix:(a,b,t)=>a+(b-a)*t,vSub:(a,b)=>a.map((n,i)=>n-b[i]),updateFreeMovement:dt=>movement.push(dt),state:{},section:{},screenW:1363,screenH:742,v8Only:null,v15LensFov:46,v15LensRoll:0,renderQuality:'high',renderStats:{},gl:{},hopeCameraGestureUntil:0,hopeFastPreview:false,active:'',v8LastDrawKey:'',v8LastRender:0,lastCpu:0,draw(){},v8NeedsMotion:()=>true,v8Wake(){}};
 c.window=c;c.matchMedia=()=>({matches:false});vm.createContext(c);vm.runInContext(src,c);
 for(let i=1;i<=3*fps;i++)c.v8Tick(i*1000/fps);
 const atThree=JSON.parse(JSON.stringify(c.cam));
 for(let i=3*fps+1;i<=5*fps;i++)c.v8Tick(i*1000/fps);
 const atFive=JSON.parse(JSON.stringify(c.cam));
 assert(movement.every(dt=>dt>=0&&dt<=.05),'movement keeps the existing 50 ms maximum');
 return {atThree,atFive,context:c};
}
const smooth=run(60),slow=run(2);
for(const time of ['atThree','atFive'])for(const key of ['yaw','el','dist'])assert(Math.abs(smooth[time][key]-slow[time][key])<1e-9,'Rain camera follows elapsed time at '+time+' / '+key);
assert(Math.abs(slow.atThree.dist-35)<1,'new building nearly framed after three seconds at 2 fps');
assert(Math.abs(slow.atFive.dist-35)<.05,'new building framed within five seconds at 2 fps');
const legacy=run(2,false);assert(Math.abs(legacy.atThree.dist-35)>25,'non-Rain camera timing is unchanged');
const c=slow.context,before=c.cam.dist;c.dest={yaw:-1,el:1.08,dist:15,t:[36,1.5,6],transitionRate:1.4,rainFocus:true};c.v8Tick(65000);assert(Math.abs(c.cam.dist-(15+(before-15)*Math.exp(-1.4)))<1e-9,'background-tab gap is capped at one second');
console.log('PASS: Rain camera timing matches at 2/60 fps, approaches target in 3–5 seconds, caps long gaps, and leaves movement/non-Rain timing unchanged.');
