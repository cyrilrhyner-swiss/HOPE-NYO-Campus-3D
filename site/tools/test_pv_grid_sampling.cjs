'use strict';
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('window.__audit={drawCpu,',`window.__audit={samplePV(mesh,pixelsX,pixelsZ){
 vp=new Float32Array(16);vp[0]=2*pixelsX/canvas.width;vp[9]=2*pixelsZ/canvas.height;vp[15]=1;
 return Array.from(hopePVColor(mesh));
},drawCpu,`.replace(/\n/g,' '));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const parts=a.meshes.filter(mesh=>mesh.hopePVFinish),panes=parts.filter(mesh=>mesh.hopePVPart===0);
assert.equal(panes.length,8);
const near=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,a+' != '+b);
function span(raw,axis,start=0,end=raw.length){
 let lo=Infinity,hi=-Infinity;
 for(let i=start+axis;i<end;i+=6){lo=Math.min(lo,raw[i]);hi=Math.max(hi,raw[i]);}
 return hi-lo;
}
for(const pane of panes){
 const [,x,z]=parts.filter(mesh=>mesh.hopePVFinish===pane.hopePVFinish).sort((a,b)=>a.hopePVPart-b.hopePVPart);
 const frame=a.meshes.find(mesh=>mesh.id===pane.id.replace(/-MODULE$/,'-FRAME'));
 near(span(frame.raw,0),2.24);near(span(frame.raw,2),1.12);
 near(span(pane.raw,0),2.19);near(span(pane.raw,2),1.07);
 assert.equal(x.n,11*6);assert.equal(z.n,5*6);
 for(const [strip,axis] of [[x,0],[z,2]])for(let start=0;start<strip.raw.length;start+=36)near(span(strip.raw,axis,start,start+36),.008);
 const sample=(mesh,px,pz=px)=>a.samplePV(mesh,px,pz);
 // Close-up colors and both original line widths survive. At overview a
 // single hit or miss on a thin triangle gives the same silver area mean.
 for(const mesh of [pane,x,z])sample(mesh,220).forEach((v,i)=>near(v,mesh.col[i]));
 const distant=sample(pane,8),p=pane.hopePVFinish;
 const area=1-(1-p.coverageX)*(1-p.coverageZ);
 distant.forEach((v,i)=>near(v,p.pane[i]*(1-area)+p.silver[i]*area));
 for(const mesh of [x,z])sample(mesh,8).forEach((v,i)=>near(v,distant[i]));
 // From a grazing view only one family may be resolvable.
 const grazing=sample(pane,220,8);
 sample(x,220,8).forEach((v,i)=>near(v,x.col[i]));
 sample(z,220,8).forEach((v,i)=>near(v,grazing[i]));
 let previous=0;
 for(let pixels=5;pixels<200;pixels++){
  const difference=sample(x,pixels)[0]-sample(pane,pixels)[0];
  assert(difference>=previous-1e-6 && difference-previous<.015,'continuous contrast through pixel scale');
  previous=difference;
 }
}
console.log('PASS: 8 PV modules, 128 strips, original close-up dimensions and colors, smooth directional filtering.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
