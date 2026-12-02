// Photo-informed low ground cover, deliberately contained within existing lawn
// surfaces. This is representative detail, not a surveyed planting plan.
(function(root){
 'use strict';
 let installed=false;
 root.HopePhotoLandscape={init({meshes,pushRuntimeMesh}){
  if(installed)return root.hopePhotoLandscapeEvidence;
  const ids=['V25-COURTYARD-IRREGULAR-LAWN-SURFACES','V49-RT03-PHOTO-GRASS','site-P_FOREST'];
  const sources=ids.map(id=>meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length)).filter(Boolean);
  if(!sources.length)return null;
  // The retained tree-stand soil inherits downward lawn normals. Boundary
  // clipping can subdivide its triangles; shade the final footprint like
  // the adjacent campus earth, preserving its clipped geometry.
  const soil=meshes.find(o=>o.id==='V21-COURTYARD-STAND-BARE-SOIL'&&!o.hidden&&o.v21StandSoilCorrection&&o.raw?.length);
  let soilNormalsCorrected=false;
  if(soil&&Array.from({length:soil.raw.length/6},(_,i)=>soil.raw[i*6+4]).every(n=>n<-.999)){
   const raw=Array.from(soil.raw);for(let i=0;i<raw.length;i+=6){raw[i+3]=0;raw[i+4]=1;raw[i+5]=0;}
   const corrected=pushRuntimeMesh('HOPE-PHOTO-COURTYARD-BARE-SOIL-UP','terrain','#d1b18e',soil.alpha??1,raw,soil.roof,soil.photoOnly);
   corrected.col=[...soil.col];corrected.v8Material=soil.v8Material;corrected.v21StandSoilCorrection=true;
   soil.hidden=true;soilNormalsCorrected=true;
  }
  const pointIn=(x,z,a,b,c)=>{const s=(p,q)=> (q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]);const u=s(a,b),v=s(b,c),w=s(c,a);return (u>=-1e-7&&v>=-1e-7&&w>=-1e-7)||(u<=1e-7&&v<=1e-7&&w<=1e-7);};
  const tris=o=>{const r=[];for(let i=0;i+17<o.raw.length;i+=18){const a=[o.raw[i],o.raw[i+2]],b=[o.raw[i+6],o.raw[i+8]],c=[o.raw[i+12],o.raw[i+14]];if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>1e-6)r.push({a,b,c,y:o.raw[i+1]});}return r;};
  const blocks=meshes.filter(o=>!o.hidden&&['site-P_PATH','site-P_SLAB'].includes(o.id)).flatMap(tris);
  const rand=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
  const raw=[[],[],[]],centres=[];
  for(const source of sources){
   const triangles=tris(source);if(!triangles.length)continue;
   const garden=source.id==='V49-RT03-PHOTO-GRASS',woodland=source.id==='site-P_FOREST';
   const box=garden?[48.65,51.05,38.4,41.3]:woodland?[.4,8.6,.8,36.8]:[23.05,37.0,8.8,34.8];
   const limit=garden?65:woodland?420:280;
   for(let k=0,count=0;k<4500&&count<limit;k++){
    const x=box[0]+rand(k+41,garden?7:3)*(box[1]-box[0]),z=box[2]+rand(k+19,garden?21:13)*(box[3]-box[2]);
    const r=.045+rand(k,37)*.045,angle=rand(k,73)*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle);
    // Keep the entire small cover patch in one source triangle; preserve holes,
    // paths, building pads, and the footprint of the proposed classrooms.
    const pts=[[x+dx*r,z+dz*r],[x-dz*r*.55,z+dx*r*.55],[x-dx*r,z-dz*r],[x+dz*r*.55,z-dx*r*.55]];
    const t=triangles.find(q=>pts.every(p=>pointIn(p[0],p[1],q.a,q.b,q.c)));
    if(!t||pts.some(p=>blocks.some(q=>pointIn(p[0],p[1],q.a,q.b,q.c)))||pts.some(p=>p[0]>=25.9&&p[0]<=47.05&&p[1]>=1.35&&p[1]<=10.32))continue;
    const y=t.y+.012+(k%3)*.0008,bucket=Math.floor(rand(k,101)*3),v=raw[bucket];
    if(woodland){
     // Three irregular, low blades within the same verified forest triangle.
     const h=.09+rand(k,57)*.09;
     for(let j=0;j<3;j++){const q=angle+j*2.1,sx=Math.cos(q),sz=Math.sin(q),w=r*.16,lean=r*.28;
      const blade=[[x-sz*w,z+sx*w],[x+sz*w,z-sx*w],[x+sx*lean,z+sz*lean]];
      if(!blade.every(p=>pointIn(p[0],p[1],t.a,t.b,t.c))||blade.some(p=>blocks.some(b=>pointIn(p[0],p[1],b.a,b.b,b.c))))continue;
      const normal=[-sz,.35,sx];for(let q=0;q<3;q++)v.push(blade[q][0],y+(q===2?h:0),blade[q][1],...normal);
     }
    }else{
     const vertex=p=>v.push(p[0],y,p[1],0,1,0);
     for(const p of [pts[0],pts[2],pts[1],pts[0],pts[3],pts[2]])vertex(p);
    }
    centres.push({x,z,source:source.id});count++;
   }
  }
  const colors=['#69874b','#789553','#5e8043'];
  raw.forEach((data,i)=>{if(!data.length)return;const o=pushRuntimeMesh('HOPE-PHOTO-LOW-GROUND-COVER-'+i,'details',colors[i],1,data,false,false);o.v8Material=5;o.hopePhotoLowGroundCover=true;});
  installed=true;root.hopePhotoLandscapeEvidence={sources:['oct26_garden','wa27_0028','wa27_0029','p_0518_0063','p_0515_0049'],surfaceIds:sources.map(o=>o.id),count:centres.length,centres,soilNormalsCorrected,status:'Illustrative low ground cover constrained to existing lawn and woodland triangles; not a surveyed planting layout.'};
  return root.hopePhotoLandscapeEvidence;
 }};
 if(root.hopePhotoCorrectionScene){root.HopePhotoLandscape.init(root.hopePhotoCorrectionScene);root.hopePhotoCorrectionScene.refresh?.();}
})(window);
