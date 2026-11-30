/* Indicative low planting in the western strip of the owner-adjusted plan.
 * These are landscaping suggestions, not surveyed plants or identified species. */
(function(root){
 'use strict';
 root.HopeWestPlanting={install(scene){
  const {inside,distanceToFence,pushRuntimeMesh,addTri,tube}=scene;
  const ground=-.235,groups=[],raw=Array.from({length:7},()=>[]);
  const colours=['#736b4b','#526e3e','#69834a','#7f9254','#416442','#6e8b4c','#879c5c'];
  let seed=1691117;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const footprints=(scene.layout?.buildings||[]).map(b=>b.bounds);
  function clear(x,z,r){
   if(!inside(x,z)||distanceToFence(x,z)<r+.65)return false;
   // Keep existing buildings, the T02 approach and its walking route clear.
   if(footprints.some(b=>x>b[0]-r-1.2&&x<b[1]+r+1.2&&z>b[2]-r-1.2&&z<b[3]+r+1.2))return false;
   if(x>47-r&&x<52+r&&z<85.8+r)return false;
   for(let i=0;i<12;i++){const a=i*Math.PI/6;if(!inside(x+Math.cos(a)*r,z+Math.sin(a)*r))return false;}
   return !groups.some(g=>Math.hypot(x-g.x,z-g.z)<r+g.radius+.55);
  }
  // Irregular spacing avoids a hedge-like row while filling the new green edge.
  for(let attempt=0;attempt<1800&&groups.length<40;attempt++){
   const x=-9.6+rnd()*69.0,z=86.35+rnd()*9.3,r=.52+rnd()*.65;
   if(!clear(x,z,r))continue;
   const index=groups.length,kind=index%7===0?'grass':index%4===0?'herbs':'shrub';
   groups.push({x,z,radius:r,height:kind==='shrub'?.48+rnd()*.80:.22+rnd()*.35,kind});
  }
  function triangle(bucket,a,b,c){
   const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
   const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],len=Math.hypot(...n)||1;
   addTri(raw[bucket],a,b,c,n.map(v=>v/len));
  }
  function crown(cx,cz,base,height,rx,rz,bucket){
   const n=6,angle=rnd()*Math.PI*2,lower=[],upper=[];
   for(let i=0;i<n;i++){
    const a=angle+i*Math.PI*2/n,w=.84+rnd()*.21;
    lower.push([cx+Math.cos(a)*rx*w,base+height*(.22+rnd()*.10),cz+Math.sin(a)*rz*w]);
    upper.push([cx+Math.cos(a+.13)*rx*w*.72,base+height*(.70+rnd()*.13),cz+Math.sin(a+.13)*rz*w*.72]);
   }
   const bottom=[cx,base+.03,cz],top=[cx+rx*.11,base+height,cz-rz*.06];
   for(let i=0;i<n;i++){const j=(i+1)%n;
    triangle(bucket,bottom,lower[j],lower[i]);
    triangle(bucket,lower[i],lower[j],upper[j]);triangle(bucket,lower[i],upper[j],upper[i]);
    triangle(bucket,upper[i],upper[j],top);
   }
  }
  function blades(g,count){
   for(let i=0;i<count;i++){
    const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*g.radius*.78,cx=g.x+Math.cos(a)*r,cz=g.z+Math.sin(a)*r;
    const dir=rnd()*Math.PI*2,h=.16+rnd()*.30,w=.022+rnd()*.025,dx=Math.cos(dir),dz=Math.sin(dir);
    const base=[cx,ground+.006,cz],left=[cx-dz*w,ground+.025,cz+dx*w],right=[cx+dz*w,ground+.025,cz-dx*w];
    const bend=[cx+dx*h*.25,ground+h*.72,cz+dz*h*.25],tip=[cx+dx*h*.53,ground+h,cz+dz*h*.53];
    const bucket=5+i%2;
    triangle(bucket,left,right,bend);triangle(bucket,bend,[tip[0]-dz*w*.25,tip[1],tip[2]+dx*w*.25],tip);
   }
  }
  for(let index=0;index<groups.length;index++){
   const g=groups[index];
   if(g.kind==='grass'){blades(g,18);continue;}
   const lobes=g.kind==='herbs'?3:2+index%2;
   for(let j=0;j<lobes;j++){
    const a=j*Math.PI*2/lobes+rnd()*.5,offset=g.radius*.23,cx=g.x+Math.cos(a)*offset,cz=g.z+Math.sin(a)*offset;
    const h=g.height*(.68+rnd()*.32),r=g.radius*(.44+rnd()*.12),bucket=1+(index+j)%4;
    tube(raw[0],[cx,ground,cz],[cx,ground+h*.58,cz],g.kind==='herbs'?.012:.023,4);
    crown(cx,cz,ground+h*.18,h*.82,r,r*(.82+rnd()*.20),bucket);
   }
   blades(g,4+index%4);
  }
  const meshes=[];
  for(let i=0;i<raw.length;i++)if(raw[i].length){
   const m=pushRuntimeMesh('HOPE-WEST-PLANTING-'+i,'landscape',colours[i],1,raw[i],false,false);
   m.v8Material=i===0?2:5;m.hopeWestPlanting=true;meshes.push(m);
  }
  return {groups:groups.length,centres:groups.map(g=>({...g})),batches:meshes.length,vertices:raw.reduce((n,a)=>n+a.length/6,0),estimated:true};
 }};
})(typeof window!=='undefined'?window:globalThis);
