// Photo references a and oct26_a_oblique show two loose leaf crowns and
// one narrow upright form above the existing beds at the veranda. The
// silhouettes, dimensions and branches are estimates.
// Keep every source triangle, existing shrub, door approach and walk intact.
(function(root){
 'use strict';
 const s=root.hopePhotoCorrectionScene;
 if(!s||root.hopeACourtPlanting)return;
 const mesh=id=>s.meshes.find(o=>!o.hidden&&o.id===id);
 const grass=mesh('site-P_GRASS')?.raw;
 const tufts=[3,4,5].map(i=>mesh('V12-LAWN-TUFTS-'+i)?.raw);
 if(!grass?.length||tufts.some(a=>!a?.length))return;
 const y0=grass[1],tau=2*Math.PI,golden=Math.PI*(3-Math.sqrt(5));
 const random=i=>{const a=Math.sin(i*17.019+59.9)*49157.72;return a-Math.floor(a);};
 const move=([x,y,z],angle,r,h)=>[x+r*Math.cos(angle),y+h,z+r*Math.sin(angle)];
 const mix=(a,b,t)=>a.map((q,k)=>q+(b[k]-q)*t);
 // Reject individual sprays if their tips extend onto either path. The
 // CAD triangles include the actual sloping ends of each narrow strip.
 const triangles=[];
 for(let j=0;j<grass.length;j+=18){
  const [a,b,c]=[0,6,12].map(k=>[grass[j+k],grass[j+k+2]]);
  const edge=(p,q)=>[q[1]-p[1],p[0]-q[0],p[1]*q[0]-p[0]*q[1]];
  if(Math.abs((a[0]-c[0])*(b[1]-c[1])-(a[1]-c[1])*(b[0]-c[0]))>1e-7)
   triangles.push([edge(a,b),edge(b,c),edge(c,a)]);
 }
 function inside([x,,z]){
  for(const t of triangles){
   let low=Infinity,high=-Infinity;
   for(const [a,b,c] of t){
    const d=x*a+z*b+c;
    if(d<low)low=d;if(d>high)high=d;
   }
   if(low>=-1e-7||high<=1e-7)return true;
  }
  return false;
 }
 // Each three-blade cluster has nine vertices. Use the footprint centre
 // of the closest existing tuft. A changed source must not create a plant
 // in an unexpected place.
 function anchor(x,z){
  let best=.055,point=null;
  for(const raw of tufts)for(let j=0;j+53<raw.length;j+=54){
   let loX=Infinity,hiX=-Infinity,loZ=Infinity,hiZ=-Infinity;
   for(let k=j;k<j+54;k+=6){
    loX=Math.min(loX,raw[k]);hiX=Math.max(hiX,raw[k]);
    loZ=Math.min(loZ,raw[k+2]);hiZ=Math.max(hiZ,raw[k+2]);
   }
   const px=.5*(loX+hiX),pz=.5*(loZ+hiZ),d=Math.hypot(px-x,pz-z);
   if(d<best){best=d;point=[px,y0,pz];}
  }
  return point&&inside(point)?point:null;
 }
 const anchors=[anchor(48.188,29.618),anchor(48.189,26.969),anchor(48.023,20.418)];
 if(anchors.some(p=>!p))return;
 const stems=[],foliage=[[],[],[],[],[]];
 function face(raw,a,b,c){
  const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const d=Math.hypot(...n);
  if(d<1e-9)return;
  const normal=n.map(t=>t/d);
  for(const p of [a,b,c])raw.push(...p,...normal);
 }
 // The folded, tapering blades follow a rising arc and sag at the tip.
 function leaf(p,angle,reach,rise,drop,w,id,tint){
  let previous;
  const rows=[];
  for(let j=0;j<=5;j++){
   const t=j/5,a=angle+(random(id+6)-.5)*.48*t;
   const mid=move(p,a,reach*t,rise*t-drop*t*t);
   const half=j===5?0:w*(.085+Math.pow(Math.sin(Math.PI*t),.73));
   const tilt=.70*(random(id+8)-.5)+.25*Math.sin(t*4+id);
   const left=move(mid,a+Math.PI/2,half,half*(tilt-.24));
   const right=move(mid,a-Math.PI/2,half,-half*(tilt+.24));
   if(!inside(mid)||!inside(left)||!inside(right))return;
   rows.push([left,mid,right]);
  }
  for(const row of rows){
   if(previous)for(let k=0;k<2;k++){
    const raw=foliage[tint+k];
    face(raw,previous[k],row[k],previous[k+1]);face(raw,previous[k+1],row[k],row[k+1]);
   }
   previous=row;
  }
 }
 function crown(root,height,angle,id,scale){
  const trunk=move(root,angle,.042,height*.53),crest=move(trunk,angle+.56,.048,height*.32);
  stems.push(...s.v17TubeRaw([root,trunk,crest],.024*scale,6));
  for(let k=0;k<3;k++){
   const a=angle+golden*k,p=move(crest,a,k?.128*scale:0,k?-(.165+.145*k)*scale:0);
   if(k){
    const foot=move(p,0,0,-.135*scale);
    stems.push(...s.v17TubeRaw([mix(root,trunk,k===1?.78:.55),foot,p],.012*scale,5));
   }
   const count=k?10:19;
   for(let j=0;j<count;j++){
    const seed=id+19*j+440*k,t=(j+.5)/count;
    const start=move(p,0,0,-.135*(1-t)*scale);
    leaf(start,a+j*golden,(.20+.17*(1-t)+.075*random(seed))*scale,
     (.24+.16*t)*scale,(.14+.44*(1-t)+.085*random(seed+1))*scale,
     (.032+random(seed+2)*.022)*scale,seed,t>.72?3:t>.31?2:1);
   }
  }
 }
 function spire(p){
  const h=1.24;
  stems.push(...s.v17TubeRaw([p,move(p,0,0,h*.92)],.018,5));
  let old;
  for(let level=0;level<=11;level++){
   const t=level/11,r=.138*(1-t)+.009;
   const center=move(p,0,0,.09+(h-.12)*t),ring=[];
   for(let i=0;i<10;i++){
    const id=level*13+i,a=i*tau/10+.24*level;
    const edge=move(center,a,r*(.78+.22*random(id)),.04*random(id+5));
    ring.push(edge);
    const fork=move(edge,a,.37*r,.071+.036*random(id+17));
    for(const side of [-1,1]){
     const next=move(edge,a+side*1.23,.42*r,.015);
     face(foliage[+!!(i%3)],edge,next,fork);
    }
   }
   if(old)for(let i=0;i<10;i++){
    const n=(i+1)%10;
    face(foliage[0],old[i],old[n],ring[i]);face(foliage[1],old[n],ring[n],ring[i]);
   }
   old=ring;
  }
 }
 crown(anchors[0],1.42,1.7,44,1);
 spire(anchors[1]);
 crown(anchors[2],1.28,-.97,95,.91);
 const meshes=[];
 function add(name,color,raw,mat){
  const obj=s.pushRuntimeMesh('HOPE-A-BED-PLANT-'+name,'details',color,1,raw,false,false);
  Object.assign(obj,{v8Material:mat,v9Planting:true,hopeACourtPlant:true});
  meshes.push(obj.id);
 }
 add('STEMS','#69533a',stems,6);
 ['#253c21','#365226','#4f6e33','#728d3b','#97a951'].forEach((color,i)=>{
  if(foliage[i].length)add('LEAF-'+i,color,foliage[i],5);
 });
 root.hopeACourtPlanting={anchors,meshes,
  sources:['a','oct26_a_oblique'],estimated:true};
 s.refresh();
})(typeof window==='undefined'?globalThis:window);
