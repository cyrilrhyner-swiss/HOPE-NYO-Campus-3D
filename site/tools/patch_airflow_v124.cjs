'use strict';
// Guarded scene-only patch; parent integrates it with other v124 scene changes.
const fs=require('node:fs'),path=require('node:path');
function patch(html){
 const start=html.indexOf('(function installAirflowScene(){'),end=html.indexOf('// Optional project-scope explorer.',start);
 if(start<0||end<start)throw Error('Missing airflow scene block');
 let source=html.slice(start,end);
 if(source.includes('// V124: permanent ventilation and connected room-volume traces.'))return html;
 const replace=(from,to)=>{if(source.split(from).length!==2)throw Error('Airflow patch anchor mismatch: '+from.slice(0,100));source=source.replace(from,to);};
 const a=source.indexOf(' // These are conceptual traces,'),b=source.indexOf(' // Smooth Bezier traces',a);
 if(a<0||b<a)throw Error('Missing airflow paths');
 source=source.slice(0,a)+String.raw` // V124: permanent ventilation and connected room-volume traces.
 // Conceptual exchange paths only; the curves are not calculated air velocities.
 function backgroundFlowPaths(reverse=false){
  const r=data().rooms[roomIndex];return [...paths(reverse),...doorVentPaths(reverse)].map(([a,b],index)=>{
   const at=t=>a.map((v,k)=>v+(b[k]-v)*t),c=at(.32),d=at(.68);
   c[1]=Math.max(r.floorY+1.5,Math.min(a[1],b[1])-.65);d[1]=Math.max(r.floorY+1.65,Math.min(a[1],b[1])-.5);
   return {kind:'background',vent:index<2?'window':'door',points:[a,c,d,b]};
  });
 }
 function openingFlowPaths(reverse=false){
  const r=data().rooms[roomIndex],[back,front]=selectedOpenings;
  const at=(q,along,height,offset)=>{const a=q.aperture,p=a.plane+(q.side||1)*offset,v=a.lo+(a.hi-a.lo)*along,y=a.bottom+(a.top-a.bottom)*height;return q.axis==='z'?[v,y,p]:[p,y,v];};
  const depth=q=>Math.min(2.6,(q.axis==='z'?r.z1-r.z0:r.x1-r.x0)*.43);
  const connect=(a,b,kind)=>({kind,from:a.id,to:b.id,points:[at(a,.45,.48,.12),at(a,.45,.38,-depth(a)),at(b,.55,.67,-depth(b)),at(b,.55,.58,.12)]});
  let flows=[];
  if(back.length&&front.length){for(let i=0;i<Math.max(back.length,front.length);i++)flows.push(connect(back[i%back.length],front[i%front.length],'cross'));}
  else {
   const side=[...back,...front].sort((a,b)=>a.aperture.lo-b.aperture.lo);
   if(side.length>1)for(let i=0;i<side.length-1;i++)flows.push(connect(side[i],side[i+1],'same-side'));
   else if(side.length){const q=side[0];flows.push({kind:'local',from:q.id,to:q.id,points:[at(q,.25,.35,.12),at(q,.2,.4,-depth(q)),at(q,.8,.72,-depth(q)),at(q,.75,.7,.12)]});}
  }
  if(reverse)flows=flows.map(f=>({...f,from:f.to,to:f.from,points:f.points.slice().reverse()}));return flows;
 }
 function volumeFlowPaths(reverse=false){
  const r=data().rooms[roomIndex];return openingFlowPaths(reverse).flatMap(flow=>[-1,1].map(side=>({...flow,kind:'volume',sourceKind:flow.kind,points:flow.points.map((p,i)=>[p[0],Math.max(r.floorY+.7,Math.min(r.floorY+r.meanHeight-.35,p[1]+side*(i===0||i===3?.12:.48))),p[2]])})));
 }
`+source.slice(b);
 replace('const flows=openingFlowPaths(reverse).map(flow=>{','const flows=[...backgroundFlowPaths(reverse),...openingFlowPaths(reverse),...volumeFlowPaths(reverse)].map(flow=>{');
 replace("['HOPE-AIRFLOW-GUIDES','#7da5a3',.28]","['HOPE-AIRFLOW-GUIDES','#7da5a3',.22],['HOPE-AIRFLOW-BACKGROUND','#7fb8b9',.48]");
 const pa=source.indexOf(' function paint(seconds,ach,reverse,visible=true){'),pb=source.indexOf(' // Runtime-only swung sash previews',pa);
 if(pa<0||pb<pa)throw Error('Missing airflow paint block');
 source=source.slice(0,pa)+String.raw` function paint(seconds,ach,reverse,visible=true){const raw=[[],[],[],[]];if(visible&&ach>0)for(const [lane,flow]of smoothFlows(reverse).entries()){
   const subtle=flow.kind==='background',volume=flow.kind==='volume',count=subtle?2:volume?3:5;
   raw[subtle?3:2].push(...v17TubeRaw(flow.points,subtle?.006:volume?.008:.012,4));
   for(let k=0;k<count;k++){const rate=subtle?.065:.12,t=(k/count+seconds*rate+lane*.07)%1,tail=Math.max(0,t-Math.min(.18,.65/flow.length)),pts=Array.from({length:5},(_,i)=>flow.at(tail+(t-tail)*i/4)),head=flow.at(t),before=flow.at(Math.max(0,t-.015)),ahead=flow.at(Math.min(1,t+.015)),target=raw[subtle?3:t<.5?0:1];
    if(t-tail>.001)target.push(...v17TubeRaw(pts,subtle?.018:volume?.025:.042,5));target.push(...arrowHead(head,v17VecSub(ahead,before),subtle?.16:volume?.21:.27,subtle?.055:volume?.075:.105));}
  }for(let i=0;i<4;i++)updateFlowMesh(i,raw[i]);v8LastDrawKey='';v8Wake();}
`+source.slice(pb);
 replace('selectRoom,paths,doorVentPaths,openingFlowPaths,smoothFlows,paint','selectRoom,paths,doorVentPaths,backgroundFlowPaths,openingFlowPaths,volumeFlowPaths,smoothFlows,paint');
 return html.slice(0,start)+source+html.slice(end);
}
module.exports={patch};
if(require.main===module){const file=path.join(__dirname,'../dist/index.html');fs.writeFileSync(file,patch(fs.readFileSync(file,'utf8')));console.log('Prepared permanent, connected and room-volume airflow traces.');}
