/* October 10/11: Block A's canopy sits just outside the posts, with joined
   red/brown steel below the silver sheet. Sections/overhang are visual estimates. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return root.hopePhotoAVerandaRepair;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad||!api.v17TubeRaw)return null;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;};
  const ids=['EX-Averanda_roof','EX-A-V9-CORRUGATED-VERANDA-SOFFIT','EX-A-VERANDA-EDGES','EX-A-VERANDA-GUTTER','EX-A-V23-CANOPY-TRANSVERSE-FRAMING','EX-A-V25-CANOPY-DIAGONAL-BRACKETS','V17-RT02-MAIN-ROOF-COLLECTOR','V46-RT02-COLLECTOR-CONNECTION','V52-RT02-VERANDA-GUTTER-ELBOW'];
  const source=Object.fromEntries(ids.map(id=>[id,find(id)]));
  const floor=find('EX-Averanda_floor');
  const posts=api.meshes.filter(o=>!o.hidden&&o.id.startsWith('V9-A-THIN-VERANDA-POST-'));
  const purlins=[0,1,2].map(i=>find('EX-A-V9-EXPOSED-PURLIN-'+i));
  const route=root.hopeV52RT02Collector;
  if(!floor||ids.some(id=>!source[id])||posts.length!==6||purlins.some(o=>!o)||!route?.junction||!route?.support||!route?.bridge)return null;
  const roofBounds=bounds(source['EX-Averanda_roof']),postBounds=posts.map(bounds),postX=postBounds.reduce((s,b)=>s+(b[0]+b[3])/2,0)/posts.length;
  if(postBounds.some(b=>Math.abs((b[0]+b[3])/2-postX)>.003))return null;
  const oldOuter=roofBounds[0],inner=roofBounds[3],outer=postX-.28,scale=(inner-outer)/(inner-oldOuter);
  if(!(scale>.65&&scale<.9))return null;
  const made=[],retired=[],frames=[],rails=[],drainage=[];
  const slabTop=bounds(floor)[4];
  const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const color=o=>'#'+o.col.map(c=>Math.round(Math.max(0,Math.min(1,c))*255).toString(16).padStart(2,'0')).join('');
  function mesh(id,raw,col,roof,cat='existing',material=9,original=null){
   const o=api.pushRuntimeMesh(id,cat,col,1,raw,roof,false);o.v8Material=material;o.v14Building='A';o.hopePhotoAVerandaRepair=true;
   if(original)for(const key of ['v17Rainwater','v17Tank','v17PipeKind','v37DrainageCandidate','v52RT02Pipe','hopeRain'])if(original[key]!==undefined)o[key]=original[key];
   made.push(id);return o;
  }
  function retire(o){o.hidden=true;retired.push(o.id);}
  function beam(raw,a,b,width,depth){
   const d=norm(b.map((x,i)=>x-a[i])),ref=Math.abs(d[1])>.95?[1,0,0]:[0,1,0],u=norm(cross(d,ref)),v=norm(cross(d,u));
   const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>p.map((x,i)=>x+u[i]*s*width/2+v[i]*t*depth/2));
   const p=ring(a),q=ring(b);api.addQuad(raw,p[3],p[2],p[1],p[0],d.map(x=>-x));api.addQuad(raw,q[0],q[1],q[2],q[3],d);
   for(let j=0;j<4;j++){const k=(j+1)%4,n=norm(p[j].map((x,i)=>(x+p[k][i])/2-a[i]));api.addQuad(raw,p[j],p[k],q[k],q[j],n);}
  }
  function foldedSoffit(raw){
   const [x0,y0,z0,x1,y1,z1]=bounds({raw});
   const intendedPitch=.105,ribHeight=.012;
   const count=Math.round((z1-z0)/intendedPitch),pitch=(z1-z0)/count;
   const shape=[[0,0],[.65,0],[.75,ribHeight],[.90,ribHeight],[1,0]];
   const geometry=[],slope=(y1-y0)/(x1-x0);
   for(let i=0;i<count;i++){
    for(let j=1;j<shape.length;j++){
     const [a,low]=shape[j-1],[b,high]=shape[j];
     const start=z0+(i+a)*pitch,end=z0+(i+b)*pitch;
     const n=norm([slope,-1,(high-low)/(end-start)]);
     api.addQuad(geometry,[x0,y0+low,start],[x1,y1+low,start],[x1,y1+high,end],[x0,y0+high,end],n);
    }
   }
   return {raw:geometry,pitch,ribHeight,count};
  }
  // Only the small canopy is remapped. Its inner attachment and both edge
  // heights stay exact; the main roof and the separate office porch stay exact.
  let profile=null;
  for(const id of ids.slice(0,4)){
   const old=source[id],raw=Array.from(old.raw),gutter=id.endsWith('GUTTER');
   for(let i=0;i<raw.length;i+=6){raw[i]=gutter?raw[i]+outer-oldOuter:inner+(raw[i]-inner)*scale;if(!gutter){const n=norm([raw[i+3]/scale,raw[i+4],raw[i+5]]);raw.splice(i+3,3,...n);}}
   const skin=id==='EX-A-V9-CORRUGATED-VERANDA-SOFFIT'?foldedSoffit(raw):null;
   if(skin){
    const [x0,y0,,x1,y1]=bounds({raw});
    profile={pitch:skin.pitch,ribHeight:skin.ribHeight,count:skin.count,x0,x1,y0,y1};
   }
   mesh('HOPE-PHOTO-A-VERANDA-'+(['SHEET','SOFFIT','FASCIA','GUTTER'][ids.indexOf(id)]),skin?.raw??raw,skin?'#aaada5':color(old),true,old.cat,old.v8Material,old);
   retire(old);
  }
  // The close October corner shows folded dark edges and one diagonal lap
  // in the blue end trim. The passage view confirms both continuous folds.
  // Place the finish on the existing fascia plane. These are surface marks,
  // with widths and joint position estimated from the photographs.
  const fascia=find('HOPE-PHOTO-A-VERANDA-FASCIA'),crease=[],edge=[];
  const fasciaFinish={sources:['oct26_a_corner','oct26_passage'],joint:[.405,.465],faces:[]};
  for(let i=0;i<fascia.raw.length;i+=36){
   const corners=[0,6,12,30].map(j=>Array.from(fascia.raw.slice(i+j,i+j+3)));
   const normal=i===0?[0,0,-1]:Array.from(fascia.raw.slice(i+3,i+6));
   const point=(u,v,offset=.0015)=>corners[0].map((_,k)=>
    (1-v)*((1-u)*corners[0][k]+u*corners[1][k])+v*((1-u)*corners[3][k]+u*corners[2][k])+normal[k]*offset);
   for(const [bottom,top]of [[.02,.10],[.84,.99]])
    api.addQuad(crease,point(0,bottom),point(1,bottom),point(1,top),point(0,top),normal);
   api.addQuad(edge,point(0,.985,.002),point(1,.985,.002),point(1,1,.002),point(0,1,.002),normal);
   if(i===0){
    const width=.005/Math.hypot(...corners[1].map((v,k)=>v-corners[0][k]));
    const [top,bottom]=fasciaFinish.joint;
    api.addQuad(crease,point(bottom-width/2,.10),point(bottom+width/2,.10),
     point(top+width/2,.84),point(top-width/2,.84),normal);
   }
  }
  for(const [part,raw,col]of [['FOLDS',crease,'#1f435d'],['EDGE',edge,'#7897ab']]){
   const o=mesh('HOPE-PHOTO-A-VERANDA-PAINTED-'+part,raw,col,true);
   o.hopeCanopyFinish=true;fasciaFinish.faces.push(o.id);
  }
  const at=x=>profile.y0+(profile.y1-profile.y0)*(x-profile.x0)/(profile.x1-profile.x0);
  const wall=inner-.20,z0=roofBounds[2]+.02,z1=roofBounds[5]-.02,steel=[];
  for(const x of [outer+.10,(outer+wall)/2,wall-.10]){
   const a=[x,at(x)-.036,z0],b=[x,at(x)-.036,z1];beam(steel,a,b,.050,.068);rails.push({a,b,width:.050,depth:.068});
  }
  mesh('HOPE-PHOTO-A-VERANDA-LONGITUDINAL-STEEL',steel,'#67413a',true);
  for(const old of purlins)retire(old);
  // May WA0055 and the October office-end oblique show seven uprights.
  // The October corner looks back past six bases from the seventh. The
  // freestanding RT02 pipe support beyond that end belongs to the collector.
  const sections=posts.map((mesh,i)=>({mesh,box:postBounds[i],z:(postBounds[i][2]+postBounds[i][5])/2})).sort((a,b)=>a.z-b.z);
  const first=sections[0].z,last=sections.at(-1).z,along=f=>first+f*(last-first);
  // Relative bays, estimated on the eave line in both front views after
  // allowing for perspective. Retain both ends and the adjacent Baby-end
  // station where the old centre falls within the photo-reading tolerance.
  const stations=[first,sections[1].z,along(.34),along(.51),along(.67),along(.835),last];
  const transverse=[];
  for(const [i,z] of stations.entries()){
   const section=sections.reduce((near,s)=>Math.abs(s.z-z)<Math.abs(near.z-z)?s:near);
   const old=section.mesh,b=section.box,x=(b[0]+b[3])/2;
   const upper=u=>at(u)-.101,lower=u=>upper(x)-.018+(u-x)/(wall+.02-x)*(upper(wall+.02)-.28-(upper(x)-.018));
   const a=[outer+.045,upper(outer+.045),z],end=[wall+.02,upper(wall+.02),z];beam(transverse,a,end,.050,.066);
   const lowA=[x,lower(x),z],lowB=[wall+.02,lower(wall+.02),z];beam(transverse,lowA,lowB,.038,.044);
   for(const u of [x+(wall+.02-x)*.80,wall+.02])beam(transverse,[u,lower(u),z],[u,upper(u),z],.032,.034);
   // Seat the same upright section between the slab and the rafter.
   const foot=slabTop-.001,top=upper(x)-.033+.004;
   const raw=Array.from(old.raw),sy=(top-foot)/(b[4]-b[1]);
   for(let k=0;k<raw.length;k+=6){raw[k+1]=foot+(raw[k+1]-b[1])*sy;raw[k+2]+=z-section.z;const n=norm([raw[k+3],raw[k+4]/sy,raw[k+5]]);raw.splice(k+3,3,...n);}
   mesh('HOPE-PHOTO-A-VERANDA-POST-'+i,raw,color(old),false,old.cat,old.v8Material);
   frames.push({sourcePost:old.id,x,z,foot,oldTop:b[4],top,upper:[a,end],lower:[lowA,lowB],width:.050,depth:.066,postOverlap:.004});
  }
  for(const old of posts)retire(old);
  mesh('HOPE-PHOTO-A-VERANDA-TRANSVERSE-STEEL',transverse,'#67413a',true);retire(source[ids[4]]);retire(source[ids[5]]);
  function rounded(points,r){const out=[[...points[0]]];for(let i=1;i<points.length-1;i++){const p=points[i],delta=(a,b)=>a.map((x,j)=>x-b[j]),len=a=>Math.hypot(...a),cut=Math.min(r,len(delta(points[i-1],p))*.25,len(delta(points[i+1],p))*.25),a=p.map((x,j)=>x+norm(delta(points[i-1],p))[j]*cut),b=p.map((x,j)=>x+norm(delta(points[i+1],p))[j]*cut);out.push(a);for(let k=1;k<=7;k++){const t=k/7;out.push(p.map((x,j)=>(1-t)*(1-t)*a[j]+2*(1-t)*t*x+t*t*b[j]));}}out.push([...points.at(-1)]);return out;}
  // Move only the canopy connection. The photographed tank inlet, bridge
  // and existing passage support keep their exact current coordinates.
  const junction=[route.junction[0]+outer-oldOuter,route.junction[1],route.junction[2]],drop=[[route.canopyGutter[0]+outer-oldOuter,route.canopyGutter[1],route.canopyGutter[2]],[route.canopyGutter[0]+outer-oldOuter,2.81,8.55],junction];
  const originalMain=source['V17-RT02-MAIN-ROOF-COLLECTOR'],mainStart=[0,0,0];
  // The first ring of the existing 14-sided tube retains the exact main-roof
  // outlet centre; do not infer it from an axis-aligned tube bounding box.
  for(let j=0;j<14;j++)for(let k=0;k<3;k++)mainStart[k]+=originalMain.raw[j*36+k]/14;
  const routes=[['V17-RT02-MAIN-ROOF-COLLECTOR',[mainStart,[mainStart[0],3.20,8.58],junction],.063,.08],['V46-RT02-COLLECTOR-CONNECTION',[junction,[...route.support],[...route.bridge]],.063,.01],['V52-RT02-VERANDA-GUTTER-ELBOW',drop,.067,.035]];
  for(const [id,points,r,bend] of routes){const old=source[id],next=mesh('HOPE-PHOTO-A-VERANDA-'+id,api.v17TubeRaw(rounded(points,bend),r,14),color(old),!!old.roof,old.cat,old.v8Material,old);next.v17Rainwater=true;next.v17Tank='RT02';retire(old);drainage.push({source:id,id:next.id,points,radius:r});}
  initialized=true;root.hopePhotoAVerandaRepair={made,retired,frames,rails,drainage,fasciaFinish,canopy:{oldOuter,outer,inner,postX,overhang:.28,scale,soffit:profile,slabTop},junction,support:[...route.support],bridge:[...route.bridge],sources:['p_0520_0055','oct26_a_overview','oct26_a_oblique','oct26_a_corner','oct26_passage','oct26_office_tank'],status:'Seven visible posts carry the canopy. Intermediate spacing, steel sections, sheet profile and the 0.28 m overhang are visual estimates.'};
  api.refresh?.();return root.hopePhotoAVerandaRepair;
 }
 root.HopePhotoAVerandaRepair={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
