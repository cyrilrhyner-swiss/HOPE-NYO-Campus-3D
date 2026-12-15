// The October and May views distinguish the RT01 fieldstone base from
// the narrower, rendered RT03 base. Fit both to the existing shell seats.
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopePhotoTankPlinths) return;

 const find = id => scene.meshes.find(mesh => mesh.id === id && !mesh.hidden && mesh.raw?.length);
 const base01 = find('V9-RT01-BASE-PHOTO-MASONRY');
 const shared = find('V9-OTHER-TANK-BASES-SOURCE');
 const tank03 = scene.entities.rt03?.pos;
 const tank01 = scene.entities.rt01?.pos;
 if (!base01 || !shared || !tank01 || !tank03) return;

 // The source is shared with RT02. Separate its original triangles by tank.
 const retained = [], source03 = [];
 for (let i=0; i<shared.raw.length; i+=18) {
  const tri=Array.from(shared.raw.slice(i,i+18));
  const belongs=[0,6,12].every(k=>Math.hypot(tri[k]-tank03[0],tri[k+2]-tank03[2])<1.6);
  (belongs?source03:retained).push(...tri);
 }
 if (!source03.length || !retained.length) return;

 const topY = raw => {
  let top=-Infinity;
  for (let i=1; i<raw.length; i+=6) top=Math.max(top,raw[i]);
  return top;
 };
 const parts = [];
 function emit(id,color,material,raw) {
  const mesh=scene.pushRuntimeMesh(id,'tanks',color,1,raw,false,false);
  mesh.v8Material=material;
  mesh.hopePhotoTankPlinth=true;
  parts.push(id);
  return mesh;
 }
 const trig = (a,y,r,c) => [c[0]+r*Math.cos(a),y,c[2]+r*Math.sin(a)];
 const normal = a => [Math.cos(a),0,Math.sin(a)];
 const put = (raw,a,b,c,n) => raw.push(...a,...n,...b,...n,...c,...n);
 const lower=-.20, count=56, full=2*Math.PI;
 const stoneColors=['#98795d','#ad8766','#845e48','#af9172','#756252','#95694e'];
 const renderColors=['#756d60','#6e665a','#625c52','#817565','#5e6350'];

 function plinth(tank,centre,top,topRadius,baseRadius,capDepth,fieldstone) {
  const capBottom=top-capDepth;
  const radius=y=>topRadius+(baseRadius-topRadius)*(capBottom-y)/(capBottom-lower);
  const skin=[], cap=[];
  const patches=(fieldstone?stoneColors:renderColors).map(()=>[]);
  const point=(a,y,offset=0)=>trig(a,y,radius(y)+offset,centre);
  for (let i=0; i<count; i++) {
   const a=full*i/count,b=full*(i+1)/count,n=normal((a+b)/2);
   const low=point(a,lower), nextLow=point(b,lower);
   const up=point(a,capBottom), nextUp=point(b,capBottom);
   if (fieldstone) scene.addQuad(skin,low,up,nextUp,nextLow,n);
   const A=trig(a,top,topRadius,centre), B=trig(b,top,topRadius,centre);
   put(cap,[centre[0],top,centre[2]],B,A,[0,1,0]);
   scene.addQuad(cap,up,A,B,nextUp,n);
  }
  if (fieldstone) {
   // WA0057 and the October RT01 view show broad, angular faces fitted
   // into dark joints. The individual stone positions are illustrative.
   const stones=24, step=full/stones, height=capBottom-lower;
   const middle=a=>lower+height*(.53+.16*Math.sin(5*a)+.08*Math.sin(11*a+.7));
   for (let row=0;row<2;row++) {
    const edge=i=>{
     const angle=i*step;
     return step*(i+row*.49+.14*Math.sin(7*angle+row)+.09*Math.cos(5*angle-row));
    };
    for (let i=0;i<stones;i++) {
     const left=edge(i),right=edge(i+1),k=i+row*stones;
     const facePoint=(u,v,offset)=>{
      const a=left+(right-left)*u, seam=middle(a);
      const lo=row?seam:lower,hi=row?capBottom:seam;
      return point(a,lo+(hi-lo)*v,offset);
     };
     // Some gaps contain two smaller stones. Their shared joint may slope.
     const pieces=(i+row*2)%5===1?2:1;
     const n=normal((left+right)/2);
     for (let part=0;part<pieces;part++) {
      const seed=k+part*37, corner=.07+.13*Math.sin(seed*2.31)**2;
      const outline=[[.025,.22],[corner,.04],[.48,.025],[.81+.06*Math.sin(seed),.065],
       [.97,.21],[.955,.71],[1-corner,.95],[.52,.97],[.09+.11*Math.cos(seed)**2,.89],[.035,.64]];
      const surface=(u,v,offset)=>{
       const split=.39+.19*u+.075*Math.sin(k);
       const t=pieces===1?v:part===0?v*split:split+v*(1-split);
       return facePoint(u,t,offset);
      };
      const centre=surface(.51,.52,.022);
      const tone=(i*7+row*3+part*2+Math.floor(i/5))%patches.length;
      outline.forEach(([u,v],j)=>{
       const [u2,v2]=outline[(j+1)%outline.length];
       const facet=(seed%3===1&&(j===6||j===7))?[1,0,5,1,2,2][tone]:tone;
       put(patches[facet],centre,surface(u2,v2,.012),surface(u,v,.012),n);
      });
     }
    }
   }
   emit('HOPE-PHOTO-'+tank+'-PLINTH-MORTAR','#463b31',21,skin);
  } else {
   // Fine patches share boundary points so the render has no visible courses.
   const rings=6;
   function spot(i,j) {
    const k=i%count,a=full*k/count,t=j/rings;
    const y=lower+(capBottom-lower)*t+.021*Math.sin(k*1.86+j*.75)*Math.sin(Math.PI*t);
    return point(a,y);
   }
   for (let i=0;i<count;i++) for (let j=0;j<rings;j++) {
    const a=spot(i,j),b=spot(i,j+1),c=spot(i+1,j+1),d=spot(i+1,j);
    const n=normal(full*(i+.5)/count);
    const damp=.54*Math.sin(i*.61+j*.22)+.31*Math.sin(i*2.34-j*.92)+.15*Math.cos(i*.21+j*1.8);
    const color=Math.max(0,Math.min(4,Math.round(2.2+damp*1.70+(1-j/rings)*.35)));
    scene.addQuad(patches[color],a,b,c,d,n);
   }
  }
  (fieldstone?stoneColors:renderColors).forEach((color,i)=>{
   if(patches[i].length) emit('HOPE-PHOTO-'+tank+'-PLINTH-FACE-'+i,color,fieldstone?2:28,patches[i]);
  });
  emit('HOPE-PHOTO-'+tank+'-PLINTH-CAP',fieldstone?'#a6967d':'#a0937a',21,cap);
  return {centre:[centre[0],centre[2]],top,topRadius,baseRadius,lower};
 }
 // The storage court soil is at -0.17 m. Seat the RT02 replacement
 // slightly below it, like the other two photographed bases.

 const outlets=[];
 const shell=find('tanks-body');
 function fitOutlet(tank,centre,seat,bearing,length,spout,photos,suffix='') {
  if (!shell || !scene.v17TubeRaw || !centre) return;
  const a=bearing*Math.PI/180, dx=Math.cos(a), dz=Math.sin(a);
  // Find the actual polygon face under the fitting. The authored shells
  // have flat facets and their faces lie inside their nominal radius.
  const points=new Map();
  for (let i=0;i<shell.raw.length;i+=6) {
   const x=shell.raw[i]-centre[0],z=shell.raw[i+2]-centre[2];
   if (Math.abs(shell.raw[i+1]-seat)<.001 && Math.hypot(x,z)<1.6 && Math.hypot(x,z)>.8) {
    points.set(x+','+z,[x,z]);
   }
  }
  const ring=Array.from(points.values()).sort((p,q)=>Math.atan2(p[1],p[0])-Math.atan2(q[1],q[0]));
  let radius;
  for (let i=0;i<ring.length;i++) {
   const [x,z]=ring[i],[qx,qz]=ring[(i+1)%ring.length],sx=qx-x,sz=qz-z,den=dx*sz-dz*sx;
   if (Math.abs(den)<1e-8) continue;
   const t=(x*sz-z*sx)/den, u=(x*dz-z*dx)/den;
   if(t>.8 && t<1.4 && u>=-.00001 && u<=1.00001){radius=t;break;}
  }
  if (!radius) return;
  const point=(offset,y)=>[centre[0]+dx*(radius+offset),y,centre[2]+dz*(radius+offset)];
  const y=seat+.074, end=spout?y-.012:y-.005, axis=point(length,end);
  const tube=(points,r)=>scene.v17TubeRaw(points,r,12);
  const type=(spout?'DRAW-OFF':'LOW-FITTING')+suffix;
  const id='HOPE-PHOTO-'+tank+'-'+type;
  const part=(suffix,color,raw)=>emit(id+suffix,color,9,raw).id;
  part('-SOCKET','#655443',tube([point(-.015,y),point(.026,y)],.045));
  function openLip(raw,tip,outer,inner) {
   const ring=(angle,r,height=0)=>[tip[0]+r*Math.cos(angle),tip[1]+height,tip[2]+r*Math.sin(angle)];
   for(let i=0;i<12;i++){
    const angle=a+i*full/12,next=a+(i+1)*full/12;
    const p=ring(angle,inner),q=ring(next,inner);
    scene.addQuad(raw,ring(angle,outer),ring(next,outer),q,p,[0,-1,0]);
    const inward=normal((angle+next)/2).map(v=>-v);
    scene.addQuad(raw,p,q,ring(next,inner,.010),ring(angle,inner,.010),inward);
   }
  }
  let assembly;
  if(tank==='RT02'){
   // Both October storage views distinguish the pale sleeve, a reduced
   // metal joint, and the downturned tip beyond the concrete edge.
   const joint=length*.67;
   // Pale in both views against the weathered plinth. Keep the metal ends separate.
   part('','#fcf7df',tube([point(.018,y),point(joint,y-.008)],.018));
   const coupling=part('-COUPLING','#888070',tube([point(joint-.018,y-.007),point(joint+.023,y-.009)],.024));
   const tip=point(length+.021,end-.043);
   const bend=tube([point(joint+.019,y-.009),axis,point(length+.015,end-.010),
    point(length+.021,end-.025),tip],.013);
   openLip(bend,tip,.013,.008);
   assembly={coupling,spout:part('-ELBOW','#aaa18d',bend),tip};
  }else if(tank==='RT03'){
   // The May and October views show the same short metal tap and
   // rust-red top handle. Its detailed casting profile is estimated.
   const stem=tube([point(.019,y),point(.113,y-.004)],.019);
   stem.push(...tube([point(.056,y),point(.092,y)],.027));
   part('','#aba18a',stem);
   const tip=point(length,end-.031);
   const bend=tube([point(.106,y-.004),point(.135,end-.005),point(length,end-.018),tip],.014);
   openLip(bend,tip,.014,.008);
   const hub=point(.074,y+.050);
   const handle=tube([point(.074,y+.016),hub],.012);
   const grip=(d,rad)=>[hub[0]-dz*d+dx*rad,hub[1]+.004,hub[2]+dx*d+dz*rad];
   handle.push(...tube([grip(-.040,0),grip(-.025,-.006),grip(.019,-.006),grip(.036,0)],.012));
   assembly={handle:part('-HANDLE','#964f3d',handle),spout:part('-ELBOW','#8f7b5e',bend),tip};
  }else{
   const stem=tube([point(.016,y),point(length-.015,end+.002),axis],spout?.018:.024);
   if(spout) stem.push(...tube([axis,point(length+.016,end-.008),point(length+.023,end-.031)],.018));
   part('',spout?'#a9aaa2':'#85755f',stem);
  }
  outlets.push({tank,type,bearing,seat,shellRadius:radius,length,photos,assembly});
  return true;
 }
 // A long pale pipe and a separate short fitting appear together in the
 // October RT01 view. May 0057 shows the longer pipe beyond the right edge.
 fitOutlet('RT01',tank01,topY(base01.raw),293,.53,true,['oct26_b_tank','p_0518_0057']);
 fitOutlet('RT01',tank01,topY(base01.raw),54,.105,false,['oct26_b_tank','p_0518_0053']);
 // The opposite May view also resolves a short boss on the near face,
 // separately from the long outlet visible beyond the tank silhouette.
 fitOutlet('RT01',tank01,topY(base01.raw),213,.105,false,['p_0518_0057'],'-OPPOSITE');
 const rt02Made=fitOutlet('RT02',scene.entities.rt02?.pos,topY(retained),96,.34,true,
  ['oct26_storage_tank','oct26_storage_wide']);
 const rt03Made=fitOutlet('RT03',tank03,topY(source03),171,.15,false,
  ['oct26_office_tank','wa27_0028','p_0520_0049','p_0520_0057','p_0520_0070']);
 for (const [tank,replaced] of [['RT02',rt02Made],['RT03',rt03Made]]) if (replaced) {
  for(const suffix of ['LOW-TAP','TAP-HANDLE']) {
   const original=find('V17-'+tank+'-'+suffix);
   if(original) original.hidden=true;
  }
 }
 // The two October storage views show a weathered concrete drum with a
 // rounded, locally chipped edge. Keep the original outer extent, floor
 // penetration and shell seat. The uncovered rim slopes towards the soil.
 const tank02=scene.entities.rt02.pos,seat02=topY(retained),sides=48;
 let radius02=0;
 for(let i=0;i<retained.length;i+=6)radius02=Math.max(radius02,Math.hypot(retained[i]-tank02[0],retained[i+2]-tank02[2]));
 // Angular colour bands sampled from the registered October photographs by
 // tools/build_rt02_plinth_finish.py. Each column belongs to one sector.
 const tones=["#3c3715","#8d745e","#6b533e","#6e5d4e","#54472b","#7c5c44","#55422b","#7e644d"];
 const sample=["733375733332237333334440004275733333333375733337","222755522222277226644444004255522222222755522222","717755571752275176666244004255517777717755571777","117155571172225176666244004255511177117155571177","711155571172525752266644004255511111117155571111"];
 const faces=tones.map(()=>[]),cap=[],arrises=[];
 function radial(i){
  const a=full*(i%sides)/sides;
  const worn=Math.max(0,Math.sin(a*7+.8)*Math.cos(a*5-.3));
  return {a,r:radius02-.009-.013*worn-.005*Math.sin(3*a+1),chip:.008+.013*worn};
 }
 function facePoint(i,j){
  const {a,r,chip}=radial(i),t=j/5;
  const edge=seat02-.026-chip;
  const uneven=Math.sin(Math.PI*t);
  const y=lower+(edge-lower)*t+.014*uneven*Math.sin(3*a+j*1.4);
  return trig(a+.008*uneven*Math.sin(5*a+j),y,r-.012*t+.004*uneven*Math.cos(a*7+j),tank02);
 }
 for(let i=0;i<sides;i++){
  const a=radial(i),b=radial(i+1),n=normal(full*(i+.5)/sides);
  for(let j=0;j<5;j++){
   const raw=faces[Number(sample[4-j][i])];
   scene.addQuad(raw,facePoint(i,j),facePoint(i,j+1),facePoint(i+1,j+1),facePoint(i+1,j),n);
  }
  const lip=k=>trig(k.a,seat02-.018-k.chip*.35,k.r-.026,tank02);
  const top=k=>trig(k.a,seat02-.012,k.r-.054,tank02);
  const inner=k=>trig(k.a,seat02,1.073,tank02);
  scene.addQuad(arrises,facePoint(i,5),lip(a),lip(b),facePoint(i+1,5),[n[0]*.85,.527,n[2]*.85]);
  scene.addQuad(arrises,lip(a),top(a),top(b),lip(b),[n[0]*.39,.921,n[2]*.39]);
  scene.addQuad(cap,top(a),inner(a),inner(b),top(b),[n[0]*.05,.999,n[2]*.05]);
  put(cap,[tank02[0],seat02,tank02[2]],inner(b),inner(a),[0,1,0]);
 }
 faces.forEach((raw,i)=>{
  const id=i===0?'HOPE-PHOTO-RT02-BASE-RETAINED':'HOPE-PHOTO-RT02-PLINTH-FACE-'+i;
  emit(id,tones[i],28,raw).hopeRt02PlinthFace=true;
 });
 emit('HOPE-PHOTO-RT02-PLINTH-CAST-RIM','#9a907e',21,arrises);
 emit('HOPE-PHOTO-RT02-PLINTH-SLOPING-CAP','#aba08a',21,cap);
 const rt01=plinth('RT01',tank01,topY(base01.raw),root.HopeRainModel.getData().tanks.RT01.capRadius,1.53,.055,true);
 const rt03=plinth('RT03',tank03,topY(source03),1.18,1.24,.035,false);
 base01.hidden=true;
 shared.hidden=true;
 root.hopePhotoTankPlinths={
  rt01:{...rt01,sources:['oct26_b_tank','p_0518_0053','p_0518_0057']},
  rt03:{...rt03,sources:['oct26_garden','wa27_0028','p_0518_0066','p_0518_0069']},
  outlets,rt02Base:{bottom:lower,seat:seat02,radius:radius02,sources:['oct26_storage_tank','oct26_storage_wide']},parts
 };
 scene.refresh();
})(window);
