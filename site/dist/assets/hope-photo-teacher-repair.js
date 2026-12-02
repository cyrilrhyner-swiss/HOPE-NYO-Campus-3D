/* Photo-supported teacher-room finishes and exposed steel. Roof/member sizes
   are visual estimates; this module is not a structural design. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return root.hopePhotoTeacherRepair;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad)return null;
  const made=[],retired=[],steel=[],paint=[];
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;};
  function roofProfile(block){
   const source=find('EX-'+block+'-ROOF-SOFFIT');if(!source)return null;
   const b=bounds(source),r=source.raw;let a=Infinity,z=Infinity;
   for(let i=0;i<r.length;i+=6){if(Math.abs(r[i]-b[0])<.005)a=Math.min(a,r[i+1]);if(Math.abs(r[i]-b[3])<.005)z=Math.min(z,r[i+1]);}
   if(!Number.isFinite(a+z)||b[3]-b[0]<1)return null;
   return {source:source.id,x0:b[0],x1:b[3],y0:a,y1:z,at:x=>a+(z-a)*(x-b[0])/(b[3]-b[0])};
  }
  const A=roofProfile('A'),B=roofProfile('B');if(!A||!B)return null;
  function mesh(id,raw,color,roof,block,material=9){
   const o=api.pushRuntimeMesh(id,'existing',color,1,raw,roof,false);o.v8Material=material;o.v14Building=block;o.hopePhotoTeacherRepair=true;made.push(o.id);return o;
  }
  function retire(o){if(!o)return;o.hidden=true;retired.push(o.id);}
  const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function beam(raw,a,b,width=.052,depth=.062){
   const d=norm(b.map((x,i)=>x-a[i])),u=norm(cross(d,[0,1,0])),v=norm(cross(d,u));
   const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>p.map((x,i)=>x+u[i]*s*width/2+v[i]*t*depth/2));
   const p=ring(a),q=ring(b);api.addQuad(raw,p[3],p[2],p[1],p[0],d.map(x=>-x));api.addQuad(raw,q[0],q[1],q[2],q[3],d);
   for(let i=0;i<4;i++){const j=(i+1)%4,n=norm(p[i].map((x,k)=>(x+p[j][k])/2-a[k]));api.addQuad(raw,p[i],p[j],q[j],q[i],n);}
  }
  // A18 shows three straight members towards the far wall, rather than the
  // two transverse round bars of the earlier schematic teacher-room patch.
  const oldA=find('EX-A-V48-TEACHER-ROOF-STEEL'),oldB=find('EX-B-V48-TEACHER-ROOF-STEEL');
  const aDivider=find('EX-A-UPPER-PARTITION-INFILL'),bDivider=find('EX-B-V65-UPPER-PARTITION-INFILL');
  if(oldA&&oldB&&aDivider&&bDivider){
   const rawA=[],rawB=[];
   // Continue the longitudinal bars just into the existing masonry divider.
   const dividerA=bounds(aDivider)[5],dividerB=bounds(bDivider)[2];
   for(const x of [56.48,57.47,58.46]){const a=[x,A.at(x)-.044,dividerA-.006],b=[x,A.at(x)-.044,37.28];beam(rawA,a,b);steel.push({block:'A',kind:'interior longitudinal member',a,b,width:.052,depth:.062});}
   // B19 is viewed towards the X-facing entrance wall. Its prominent bar is
   // transverse in the photograph and longitudinal in the world Z direction.
   for(const [kind,a,b] of [
    ['interior crossmember',[20.2,B.at(20.2)-.044,8.22],[20.2,B.at(20.2)-.044,dividerB+.006]],
    ['wall-edge member',[18.85,B.at(18.85)-.044,11.615],[21.63,B.at(21.63)-.044,11.615]]
   ]){beam(rawB,a,b);steel.push({block:'B',kind,a,b,width:.052,depth:.062});}
   mesh('HOPE-PHOTO-A-TEACHER-ROOF-STEEL',rawA,'#80453b',true,'A');
   mesh('HOPE-PHOTO-B-TEACHER-ROOF-STEEL',rawB,'#80453b',true,'B');retire(oldA);retire(oldB);
  }
  // The A porch photo also shows straight red metal. Preserve the three
  // original member locations, correcting their old wood/photo-only finish.
  for(const block of ['A','B'])for(let i=0;i<3;i++){
   const old=find('EX-'+block+'-V11-TEACHERROOM-PORCH-PURLIN-'+i);if(!old)continue;
   mesh('HOPE-PHOTO-'+block+'-TEACHER-PORCH-STEEL-'+i,Array.from(old.raw),'#69483b',true,block);retire(old);
  }
  const edge=[];const ea=[52.62,A.at(52.62)-.044,33.87],eb=[52.62,A.at(52.62)-.044,37.295];beam(edge,ea,eb);mesh('HOPE-PHOTO-A-TEACHER-PORCH-EDGE-STEEL',edge,'#69483b',true,'A');steel.push({block:'A',kind:'porch edge member',a:ea,b:eb,width:.052,depth:.062});
  const eaveMember=officeEaveMember();
  function officeEaveMember(){
   const pier=find('EX-A-OFFICE-END-WALL-PIER');if(!pier)return null;
   const [front,,z0,,,z1]=bounds(pier),x=A.x0+.009;
   if(front-x<.25||front-x>.8)return null;
   // The October tank view and two May close-ups show a narrow red member
   // between the front eave and the garden-side pier head, across the purlins.
   const z=(z0+z1)/2,width=.038,depth=.041;
   const slope=(A.y1-A.y0)/(A.x1-A.x0),setback=.002+depth/2*Math.hypot(1,slope);
   const point=x=>[x,A.at(x)-setback,z],a=point(x),b=point(front+.008),raw=[];
   beam(raw,a,b,width,depth);
   const o=mesh('EX-A-PHOTO-OFFICE-EAVE-MEMBER',raw,'#69483b',true,'A');
   return {id:o.id,pier:pier.id,a,b,sources:['oct26_office_tank','p_0520_0053','p_0520_0070']};
  }
  // The retained A interior finish used a guessed roof profile, leaving a
  // narrow open strip and a mismatched seam. Rebuild only the same three
  // inner faces against the exact existing soffit; the aperture wall remains.
  const oldPaint=find('EX-A-V18-OFFICE-INNER-WALL-PAINT');
  if(oldPaint){
   const b=bounds(oldPaint),x0=b[0],x1=b[3],z0=b[2],z1=b[5],bottom=b[1],raw=[];
   const face=(id,p,n)=>{const part=[];api.addQuad(part,...p,n);raw.push(...part);paint.push({id,points:p,normal:n});};
   face('rear',[[x1,bottom,z0],[x1,bottom,z1],[x1,A.at(x1)-.004,z1],[x1,A.at(x1)-.004,z0]],[-1,0,0]);
   face('divider',[[x0,bottom,z0],[x1,bottom,z0],[x1,A.at(x1)-.004,z0],[x0,A.at(x0)-.004,z0]],[0,0,1]);
   face('end',[[x1,bottom,z1],[x0,bottom,z1],[x0,A.at(x0)-.004,z1],[x1,A.at(x1)-.004,z1]],[0,0,-1]);
   mesh('HOPE-PHOTO-A-TEACHER-ROOF-FOLLOWING-INNER-WALLS',raw,'#8ab58e',false,'A',2);retire(oldPaint);
   // This full rear finish also supersedes the earlier separate upper strip.
   retire(find('HOPE-PHOTO-A-TEACHER-UPPER-INTERIOR-REAR'));
  }
  initialized=true;root.hopePhotoTeacherRepair={made,retired,steel,paint,eaveMember,roofProfiles:{A:{...A,at:undefined},B:{...B,at:undefined}},sources:['wa27_0005','wa27_0006','wa27_0007','wa27_0009','oct26_office_tank','p_0520_0053','p_0520_0070'],status:'Photo-observed straight steel and full-height green finish; member sections and spacing remain visual estimates. Source wall apertures, exterior roof and saved cameras are retained.'};
  api.refresh?.();return root.hopePhotoTeacherRepair;
 }
 root.HopePhotoTeacherRepair={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
