/* RT01's widely spaced rings and RT02/03's close corrugations, low shoulder
   and raised mouldings are visible in both May and October. Both quality
   levels share the same estimated shell profiles and retained plan centres. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene||root.hopeTankProfiles)return;
 const full=Math.PI*2;
 const unit=(x,y,z)=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d];};
 const vertex=(p,n)=>[...p,...n];
 const tri=(raw,a,b,c)=>raw.push(...a,...b,...c);
 function revolve(raw,c,profile,segments=60){
  const rings=profile.map(([r,y],j)=>{
   const lo=profile[Math.max(0,j-1)],hi=profile[Math.min(profile.length-1,j+1)],dr=hi[0]-lo[0],dy=hi[1]-lo[1];
   return Array.from({length:segments},(_,i)=>{const a=full*i/segments,x=Math.cos(a),z=Math.sin(a);return vertex([c[0]+r*x,y,c[2]+r*z],unit(x*dy,-dr,z*dy));});
  });
  for(let j=0;j+1<rings.length;j++)for(let i=0;i<segments;i++){
   const k=(i+1)%segments,a=rings[j][i],b=rings[j+1][i],c=rings[j+1][k],d=rings[j][k];
   tri(raw,a,b,c);tri(raw,a,c,d);
  }
 }
 function appendHood(raw,c,angle,top,length,width,height,loop=20,rows=8){
  // Low rounded, radially tapered mouldings rise from the upper shoulder.
  const rings=[];
  for(let j=0;j<=rows;j++){
   const t=j/rows,along=.30+t*length,h=height*(.32+.88*t)*Math.pow(Math.sin(Math.PI*t),.24),w=width*(.60+.40*t)*Math.pow(Math.sin(Math.PI*t),.38);
   const pts=[];
   for(let k=0;k<=loop;k++){
    const q=Math.PI*k/loop,side=w*Math.cos(q),up=h*Math.sin(q);
    const x=Math.cos(angle)*along-Math.sin(angle)*side,z=Math.sin(angle)*along+Math.cos(angle)*side;
    pts.push([c[0]+x,top+.032-.035*t+up,c[2]+z]);
   }
   rings.push(pts);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<loop;k++){
   const a=rings[j][k],b=rings[j+1][k],d=rings[j][k+1],p=rings[j+1][k+1];
   function topTri(p0,p1,p2){
    const u=p1.map((v,i)=>v-p0[i]),v=p2.map((n,i)=>n-p0[i]);let n=unit(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
    if(n[1]<0){n=n.map(x=>-x);[p1,p2]=[p2,p1];}
    tri(raw,vertex(p0,n),vertex(p1,n),vertex(p2,n));
   }
   topTri(a,b,p);topTri(a,p,d);
  }
 }
 // October's two storage views resolve the arched end faces and their dark
 // moulded recesses. RT01 has four flatter rectangular pads in the October
 // end-wall view and May 0057. Their depth and bearings are visual estimates.
 function appendLiftingLug(raw,c,t,a,segments){
  const flat=t.key==='rt01',outer=1.02,inner=flat?.46:.36;
  const width=flat?.144:.172,height=t.height;
  const mid=height*(flat?.53:.47),bore=flat?.035:.043;
  const outline=flat?
   [[-width,-.021],[width,-.021],[width,height*.84],[width*.86,height],
    [-width*.86,height],[-width,height*.84]]:
   [[-width,-.021],[width,-.021],[width,height*.36],
    [width*.91,height*.60],[width*.66,height*.82],[width*.34,height*.95],
    [0,height],[-width*.34,height*.95],[-width*.66,height*.82],
    [-width*.91,height*.60],[-width,height*.36]];
  const rim=outline.map(([x,y])=>Math.atan2(y-mid,x));
  // Match exact arris corners as well as a round bore at either mesh density.
  for(let i=0;i<segments;i++)rim.push(-Math.PI+2*Math.PI*(i+.5)/segments);
  rim.sort((a,b)=>a-b);
  const dx=Math.cos(a),dz=Math.sin(a),point=(d,x,y)=>[c[0]+d*dx-x*dz,t.top+.006+y,c[2]+d*dz+x*dx];
  function face(A,B,C){
   const u=B.map((x,i)=>x-A[i]),v=C.map((x,i)=>x-A[i]);
   const n=unit(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
   tri(raw,vertex(A,n),vertex(B,n),vertex(C,n));
  }
  const quad=(A,B,C,D)=>{face(A,B,C);face(A,C,D);};
  function edge(angle){
   const x=Math.cos(angle),y=Math.sin(angle);
   let r=Infinity;
   for(let i=0;i<outline.length;i++){
    const [sx,sy]=outline[i],[ex,ey]=outline[(i+1)%outline.length];
    const vx=ex-sx,vy=ey-sy,den=x*vy-y*vx;
    if(Math.abs(den)<1e-9)continue;
    const k=(sx*vy-(sy-mid)*vx)/den,u=(sx*y-(sy-mid)*x)/den;
    if(k>=0&&u>=-.00001&&u<=1.00001)r=Math.min(r,k);
   }
   return [r*x,mid+r*y];
  }
  const rows=rim.map(angle=>{
   const [x,y]=edge(angle),co=Math.cos(angle),si=Math.sin(angle);
   return {
    back:point(inner,x*.72,-.013+(y+.021)*.19),
    shoulder:point(outer-.058,x*.985,y*.99),
    lip:point(outer,x*.96,y*.958),
    mouth:point(outer,bore*co,mid+bore*si),
    throat:point(outer-.014,bore*.85*co,mid+bore*.85*si),
    rear:point(outer-.085,bore*.80*co,mid+bore*.80*si)
   };
  });
  const bottom=point(outer-.089,0,mid);
  for(let j=0;j<rows.length;j++){
   const l=rows[j],r=rows[(j+1)%rows.length];
   // Local tangent × vertical points inwards; clockwise faces point out.
   quad(l.lip,r.lip,r.shoulder,l.shoulder);
   quad(l.shoulder,r.shoulder,r.back,l.back);
   quad(l.lip,l.mouth,r.mouth,r.lip);
   quad(l.mouth,l.throat,r.throat,r.mouth);
   quad(l.throat,l.rear,r.rear,r.throat);
   face(l.rear,bottom,r.rear);
  }
 }
 function appendCrown(raw,c,t,detailed){
  for(const a of t.angles){
   if(t.key==='rt03')appendHood(raw,c,a,t.top,.76-t.shoulderInset,.177,t.height,detailed?20:6,detailed?8:4);
   else appendLiftingLug(raw,c,t,a,detailed?20:6);
  }
 }
 // RT03 has a gentle moulded taper. Keep the lower cuff, central lid, seat and
 // top elevation fixed. Use the same side profile for both rendering tiers.
 function taperShell(profile,tank){
  if(!tank.shoulderInset)return;
  const cuff=tank.seat+.18;
  for(const ring of profile){
   const [r,y]=ring;
   if(r>=.8)ring[0]-=tank.shoulderInset*Math.max(0,Math.min(1,(y-cuff)/(tank.top-cuff)));
  }
 }
 const relief=[
  {key:'rt01',seat:.45,top:2.496,first:.15,last:1.90,ribs:11,bulge:.022,width:.034,angles:[-.38,1.19,2.76,4.33],height:.15},
  // The two October storage views place the lugs nearer the two ends of the
  // photographed crown. Their bearings are estimated from both comparisons.
  {key:'rt02',seat:.22,top:2.665,first:.22,last:2.16,ribs:24,bulge:.016,width:.032,angles:[1.56,3.11],height:.235},
  // WA0028 and the October office photo show a ~5% apparent upper/lower
  // width difference. May 0057/0070 corroborate the taper. The inset is a
  // conservative photo estimate accounting for uncertain camera perspective.
  {key:'rt03',seat:.29,top:2.735,first:.23,last:2.17,ribs:24,bulge:.016,width:.032,angles:[.68,3.72],height:.22,shoulderInset:.055}
 ];

 if(relief.some(t=>!scene.entities[t.key]?.pos))return;
 const original=scene.meshes.filter(o=>['tanks-body','tanks-rim','PHOTO-RIBBED-TANK-SHELLS','PHOTO-TANK-LIDS'].includes(o.id)&&!o.hidden);
 if(original.length!==4)return;
 for(const tank of relief){
  const centre=scene.entities[tank.key].pos;
  const profile=[[1.075,tank.seat],[1.099,tank.seat+.038]],raw=[];
  for(let i=0;i<tank.ribs;i++){
   const y=tank.seat+tank.first+(tank.last-tank.first)*i/(tank.ribs-1);
   profile.push([1.099,y-tank.width],[1.099+tank.bulge,y],[1.099,y+tank.width*.8]);
  }
  profile.push([1.10,tank.top-.04],[1.094,tank.top],[1.037,tank.top+.02],
   [.38,tank.top+.047],[.245,tank.top+.049],[.248,tank.top+.089],[.22,tank.top+.10],[0,tank.top+.103]);
  taperShell(profile,tank);
  revolve(raw,centre,profile,20);
  appendCrown(raw,centre,tank,false);
  const o=scene.pushRuntimeMesh('HOPE-PHOTO-'+tank.key.toUpperCase()+'-FAST-MOULDED-TANK','tanks','#171b21',1,raw,false,true);
  o.hopeFastTank=true;o.v8Material=68;
 }
 for(const o of original)o.hopeLegacyTankShell=true;
 root.hopeTankProfiles={relief,revolve,appendCrown,taperShell,detailedReady:false};
 scene.refresh();
})(window);
