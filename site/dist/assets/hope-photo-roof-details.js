/* The October classroom photographs show the purlins bearing directly below
   the sheets and on the truss chords. Retain the existing set-out, sections,
   bottom chords and roof. P1 and P2 show the diagonals rising towards the
   deeper end of each frame. The P3 photograph is from the other doorway. */
(function(root){'use strict';
 let report=null;
 // The classroom undersides show flat pans with an asymmetric, pronounced
 // rib. The cross-section is the median of 381 profiles on the unobstructed
 // P2 photograph projected to the existing roof plane. Pitch is approximate.
 const observedRib=[62, 70, 76, 89, 110, 126, 134, 138, 139, 140, 141, 141, 141, 140, 140, 140, 140, 139, 140, 139, 139, 139, 139, 140, 139, 139, 139, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 137, 137, 137, 137, 136, 136, 136, 137, 137, 137, 135, 132, 128, 124, 119, 118, 117, 116, 113, 110, 105, 92, 82, 75];
 // The nursery uses a much finer sheet, independently sampled from the clear
 // upper pans in the Middle Class photo (575 intervals, median 0.083 m).
 const nurseryRib=[121, 121, 122, 122, 123, 123, 123, 124, 124, 125, 125, 126, 127, 127, 127, 128, 128, 129, 129, 130, 130, 131, 132, 132, 132, 133, 133, 134, 134, 134, 134, 134, 134, 134, 134, 134, 134, 134, 133, 133, 132, 132, 132, 131, 131, 130, 130, 130, 129, 129, 128, 128, 127, 126, 125, 124, 123, 122, 121, 120, 119, 118, 118, 117];

 // WA0084 and WA0081 show flat grey pans separated by fine dark folds.
 // Both the cross-section shading and the repeat are visual estimates.
 const bVerandaRib=[92,91,100,118,137,145,142,137,134,132,132,132,132,132,132,132,132,132,132,131,131,131,130,129,128,126,124,121,117,112,106,99];
 const sheetProfiles=new Map([
  [5,{rib:observedRib,pitch:.193}],
  [6,{rib:nurseryRib,pitch:.083}],
  [7,{rib:bVerandaRib,pitch:.105}]
 ]);
 for(const sheet of sheetProfiles.values()){
  sheet.samples=Float32Array.from(sheet.rib,value=>value/128);
  sheet.mean=sheet.samples.reduce((sum,value)=>sum+value,0)/sheet.samples.length;
  sheet.textures=new WeakMap();
 }
 function sheetTexture(gl,kind){
  const sheet=sheetProfiles.get(kind);
  if(sheet.textures.has(gl))return sheet.textures.get(gl);
  const texture=gl.createTexture();if(!texture)return null;
  const rgba=new Uint8Array(sheet.rib.length*4);
  sheet.rib.forEach((value,i)=>{rgba[i*4]=value;rgba[i*4+3]=255;});
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sheet.rib.length,1,0,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);sheet.textures.set(gl,texture);return texture;
 }
 function sheetSurface(face,options,width,height){
  if(!options?.inverseVP||options.materialTextures===false||Math.abs(face[9])<.65)return null;
  const sheet=sheetProfiles.get(face[7].hopeClassroomSheet);
  const inv=options.inverseVP,near=options.near||.12,far=options.far||360;
  const a=(far+near)/(far-near),b=-2*far*near/(far-near);
  const u=[2*inv[2]/width,-2*inv[6]/height,-inv[2]+inv[6]+a*inv[10]+inv[14],b*inv[10]];
  return {u,v:[0,0,0,0],periodU:sheet.pitch,periodV:1,tw:sheet.samples.length,th:1,data:sheet.samples,ridges:true,cycles:1,ridgeMean:sheet.mean};
 }
 root.HopeClassroomRoofSheets={texture:sheetTexture,cpuSurface:sheetSurface,pitch:kind=>sheetProfiles.get(kind).pitch};
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad)return null;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const targets=[['A','EX-A-V37-CLASSROOM-ROOF-STEEL'],['B','EX-B-V37-CLASSROOM-ROOF-STEEL'],['A','EX-A-V16-NURSERY-EXPOSED-STEEL']];
  const norm=a=>{const l=Math.hypot(...a);return l?a.map(v=>v/l):[0,0,0];},sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const average=points=>points[0].map((_,i)=>points.reduce((n,p)=>n+p[i],0)/points.length);
  function profile(block){
   const o=find('EX-'+block+'-ROOF-SOFFIT');if(!o)return null;
   for(let i=0;i+17<o.raw.length;i+=18){if(o.raw[i+4]>-.8)continue;const p=Array.from(o.raw.slice(i,i+3)),n=Array.from(o.raw.slice(i+3,i+6));if(Math.abs(n[1])>.8)return {id:o.id,p,n,at:(x,z)=>p[1]-(n[0]*(x-p[0])+n[2]*(z-p[2]))/n[1]};}
   return null;
  }
  // The retained V16/V37 steel batches contain four side quads per member.
  // Recover their actual end-ring centres instead of re-guessing room axes.
  function member(raw,start){
   const a=[],b=[];
   for(let face=0;face<4;face++)for(const j of [0,6])a.push(Array.from(raw.slice(start+face*36+j,start+face*36+j+3)));
   for(let face=0;face<4;face++)for(const j of [12,30])b.push(Array.from(raw.slice(start+face*36+j,start+face*36+j+3)));
   const p=average(a),q=average(b),r=Math.hypot(...sub(a[0],p));
   return {a:p,b:q,r};
  }
  const profiles={A:profile('A'),B:profile('B')},prepared=[];
  if(!profiles.A||!profiles.B)return null;
  function dividerFaces(id){
   const raw=find(id)?.raw||[];
   const faces=[new Set(),new Set()];
   for(let i=0;i<raw.length;i+=18){
    if(raw[i+5]<-.99)faces[0].add(raw[i+2]);
    if(raw[i+5]>.99)faces[1].add(raw[i+2]);
   }
   return faces;
  }
  const dividers={A:dividerFaces('EX-A-UPPER-PARTITION-INFILL'),B:dividerFaces('EX-B-V65-UPPER-PARTITION-INFILL')};
  find('EX-B-ROOF-SOFFIT').hopeClassroomSheet=5;
  find('EX-A-ROOF-SOFFIT').hopeClassroomSheet=6;
  for(const [block,id]of targets){
   const o=find(id);if(!o||o.raw.length%6336)return null;
   const parts=[];for(let i=0;i<o.raw.length;i+=144)parts.push(member(o.raw,i));
   if(parts.some(p=>p.r<.015||p.r>.04||Math.hypot(...sub(p.b,p.a))<.01))return null;
   prepared.push({block,o,parts});
  }
  const made=[],retired=[],rooms=[],contacts=[],roofClearance=.002,bearingOverlap=.001;
  function quad(raw,p,n){if(dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),n)<0)p=[p[0],p[3],p[2],p[1]];api.addQuad(raw,...p,n);}
  function beam(raw,m){
   const d=norm(sub(m.b,m.a)),u=norm(cross(d,m.referenceNormal||(Math.abs(d[1])>.95?[1,0,0]:[0,1,0]))),v=cross(d,u),offsets=[];
   for(let i=0;i<4;i++){const t=Math.PI/4+i*Math.PI/2;offsets.push(u.map((n,j)=>(n*Math.cos(t)+v[j]*Math.sin(t))*m.r));}
   const p=offsets.map(o=>m.a.map((x,i)=>x+o[i])),q=offsets.map(o=>m.b.map((x,i)=>x+o[i]));
   quad(raw,[p[3],p[2],p[1],p[0]],d.map(x=>-x));quad(raw,q,d);
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(raw,[p[i],p[j],q[j],q[i]],norm(offsets[i].map((x,k)=>x+offsets[j][k])));}
  }
  for(const {block,o,parts}of prepared){
   const raw=[],roof=profiles[block];
   for(let first=0;first<parts.length;first+=44){
    const old=parts.slice(first,first+44),next=old.map(m=>({a:m.a.slice(),b:m.b.slice(),r:m.r}));
    const purlinHalf=old[38].r/Math.SQRT2,up=norm(roof.n.map(v=>roof.n[1]<0?-v:v));
    // Keep each of the six stations across the slope. Continue their ends
    // into the nearest divider where the old room mesh left a short gap.
    for(let i=38;i<44;i++){
     const m=next[i];m.referenceNormal=up;
     for(const [p,direction] of [[m.a,-1],[m.b,1]]){
      let distance=.25;
      for(const z of dividers[block][direction<0?1:0]){
       const gap=(z-p[2])*direction;
       if(gap>=0&&gap<distance)distance=gap;
      }
      if(distance<.25)p[2]+=direction*(distance+.006);
      p[1]=roof.at(p[0],p[2])-(roofClearance+m.r/Math.SQRT2)/up[1];
     }
    }
    const trusses=[];
    for(const start of [0,19]){
     const upper=next[start+1],chordHalf=upper.r/Math.SQRT2,verticalHalf=chordHalf/up[1];
     const top=(x,z)=>roof.at(x,z)-(roofClearance+2*purlinHalf+chordHalf-bearingOverlap)/up[1];
     for(const p of [upper.a,upper.b])p[1]=top(p[0],p[2]);
     // Each web's lower node remains on the source bottom chord; only its
     // upper node follows the lifted top chord. Normals are rebuilt below.
     for(let i=start+2;i<start+19;i++){
      const web=next[i];
      if(block==='B'&&first<2*44&&i>=start+11){
       // P1/P2 braces join the far lower node to the adjacent upper node
       // nearer the high wall. The photographed P3 web already reads correctly.
       const x=web.a[0];web.a[0]=web.b[0];web.b[0]=x;
      }
      web.b[1]=top(web.b[0],web.b[2]);
     }
     trusses.push({bottom:next[start],upper,sourceUpper:old[start+1]});
     for(const m of next.slice(38,44))contacts.push({block,source:o.id,x:m.a[0],z:upper.a[2],purlinHalf,upperHalf:verticalHalf,roof:roof.at(m.a[0],upper.a[2])});
    }
    for(const m of next)beam(raw,m);
    rooms.push({block,source:o.id,index:first/44+1,trusses,purlins:next.slice(38),sourceMembers:old});
   }
   const color='#'+o.col.map(n=>Math.round(Math.max(0,Math.min(1,n))*255).toString(16).padStart(2,'0')).join('');
   const id='HOPE-PHOTO-'+o.id+'-JOINED',mesh=api.pushRuntimeMesh(id,o.cat,color,o.alpha,raw,!!o.roof,!!o.photoOnly);
   for(const key of ['v8Material','v14Building','v14Room','v16NurseryRoofDetail','v37Evidence'])if(o[key]!==undefined)mesh[key]=o[key];
   mesh.hopePhotoRoofDetail=true;made.push(id);o.hidden=true;retired.push(o.id);
  }
  report={initialized:true,made,retired,rooms,contacts,roofClearance,bearingOverlap,sources:['oct26_a_baby','oct26_a_middle','oct26_b_p1','oct26_b_p2','oct26_b_p3','nursery76','nursery78'],status:'Joined existing classroom steel to the actual roof underside and nearby divider faces. Roof geometry, rooflights, member sections and lateral stations, bottom chords, drainage and saved cameras are retained. P1 and P2 diagonal braces rise towards the high side in the matching photographs. Steel sections and set-out are photo estimates.'};
  root.hopePhotoRoofDetails=report;api.refresh?.();return report;
 }
 root.HopePhotoRoofDetails={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
