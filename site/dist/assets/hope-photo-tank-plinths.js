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
 const stoneColors=['#867961','#9b846a','#765d46','#a0896d','#675b4c','#8e694d'];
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
   const rows=3,stones=33,dy=(capBottom-lower)/rows,da=full/stones;
   for (let j=0;j<rows;j++) for (let i=0;i<stones;i++) {
    const k=j*stones+i,c=da*(i+j*.51+.13*Math.sin(k*14.21));
    const h=lower+(j+.53+.08*Math.cos(k*6.43))*dy;
    const w=da*(.30+.10*Math.sin(k*5.73)**2), v=dy*(.33+.095*Math.cos(k*8.31)**2);
    const edge=[[-w,-v*.68],[-w*.19,-v],[w*.69,-v*.76],[w,v*.27],[w*.36,v],[-w*.81,v*.66]];
    const p=point(c,h,.022), n=normal(c), raw=patches[(i*13+j*17)%patches.length];
    edge.forEach(([a,y],l)=>{
     const [b,z]=edge[(l+1)%edge.length];
     put(raw,p,point(c+b,h+z,.012),point(c+a,h+y,.012),n);
    });
   }
   emit('HOPE-PHOTO-'+tank+'-PLINTH-MORTAR','#51483b',21,skin);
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
 // The RT02 base ended at Y=0 while the modeled soil in the storage court
 // is at -0.17 m. In both storage views the plinth sides meet the ground.
 // The entire rim and seat remain at their existing elevations.
 for (let i=1;i<retained.length;i+=6) if (Math.abs(retained[i])<.00001) retained[i]=lower;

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
  const collar=tube([point(-.015,y),point(.026,y)],.045);
  const stem=tube([point(.016,y),point(length-.015,end+.002),axis],spout ? .018 : .024);
  if(spout) stem.push(...tube([axis,point(length+.016,end-.008),point(length+.023,end-.031)],.018));
  const type=(spout?'DRAW-OFF':'LOW-FITTING')+suffix;
  const color=spout?'#a9aaa2':'#85755f';
  emit('HOPE-PHOTO-'+tank+'-'+type+'-SOCKET','#655443',9,collar);
  emit('HOPE-PHOTO-'+tank+'-'+type,color,9,stem);
  if (!spout && tank==='RT03') {
   const stemTop=point(.09,y+.045),p=stemTop;
   const handle=tube([point(.09,y+.008),stemTop],.013);
   handle.push(...tube([[p[0]-.039*dz,p[1],p[2]+.039*dx],[p[0]+.039*dz,p[1],p[2]-.039*dx]],.012));
   emit('HOPE-PHOTO-RT03-LOW-FITTING-HANDLE','#805f48',9,handle);
  }
  outlets.push({tank,type,bearing,seat,shellRadius:radius,length,photos});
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
 const saved=emit('HOPE-PHOTO-RT02-BASE-RETAINED','#777670',shared.v8Material,retained);
 saved.col=Array.from(shared.col);
 const rt01=plinth('RT01',tank01,topY(base01.raw),1.50,1.53,.055,true);
 const rt03=plinth('RT03',tank03,topY(source03),1.18,1.24,.035,false);
 base01.hidden=true;
 shared.hidden=true;
 root.hopePhotoTankPlinths={
  rt01:{...rt01,sources:['oct26_b_tank','p_0518_0053','p_0518_0057']},
  rt03:{...rt03,sources:['oct26_garden','wa27_0028','p_0518_0066','p_0518_0069']},
  outlets,rt02Base:{bottom:lower,seat:topY(retained)},parts
 };
 scene.refresh();
})(window);
