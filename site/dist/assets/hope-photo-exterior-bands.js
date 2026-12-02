/* October Block B photographs show one horizontal mint beam with vertical
   piers, rather than two parallel stripes below the roof. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return {initialized:true};
  if(!api?.meshes||!api.clipPolygon||!api.pushRuntimeMesh||!api.boxRaw)return {initialized:false};
  const source=api.meshes.find(o=>o.id==='EX-B-PAINTED-BANDS'&&!o.hidden&&o.raw?.length);
  const end=api.meshes.find(o=>o.id==='EX-B-V40-PHOTO14-END-FRAME'&&!o.hidden&&o.raw?.length);
  if(!source||!end)return {initialized:false,reason:'Block B source paint unavailable'};
  const piers=[8.15,11.75,19.95,28.17,36.35],guard=.13,intervals=[];
  let cursor=7.99;
  for(const z of piers){if(z-guard>cursor)intervals.push([cursor,z-guard]);cursor=z+guard;}
  if(cursor<36.51)intervals.push([cursor,36.51]);
  const area=poly=>{let a=0;for(let j=1;j+1<poly.length;j++){const p=poly[0],q=poly[j],r=poly[j+1],u=q.map((n,k)=>n-p[k]),v=r.map((n,k)=>n-p[k]);a+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}return a;};
  const raw=[];let removedArea=0;
  for(let i=0;i+17<source.raw.length;i+=18){
   const tri=[0,6,12].map(j=>Array.from(source.raw.slice(i+j,i+j+6)));
   if(Math.max(...tri.map(v=>v[1]))<=3.12||Math.min(...tri.map(v=>v[1]))>=3.201){raw.push(...source.raw.slice(i,i+18));continue;}
   let parts=[tri];
   for(const [z0,z1] of intervals){
    const next=[];
    for(const part of parts){
     const cut=api.clipPolygon(part,[[2,z0,true],[2,z1,false],[1,3.12,true],[1,3.201,false]]),a=area(cut.inside);
     if(a>1e-9){removedArea+=a;for(const piece of cut.outside)if(area(piece)>1e-9)next.push(piece);}
     else next.push(part);
    }
    parts=next;
   }
   for(const poly of parts)for(let j=1;j+1<poly.length;j++)for(const v of [poly[0],poly[j],poly[j+1]])raw.push(...v);
  }
  if(!(removedArea>.1&&raw.length))return {initialized:false,reason:'Upper stripe did not match expected source'};
  // WA0053 and the reverse WA0057 put the end beam at about 12% of
  // the height from the skirting to its upper edge. The same painted
  // band turns along the courtyard wall above the classroom windows.
  const beamBottom=2.50,beamTop=2.79;
  for(let i=0;i<raw.length;i+=18){
   const corners=[i,i+6,i+12];
   if(!corners.every(j=>raw[j]>21.85&&raw[j+1]>=2.6399&&raw[j+1]<=beamTop+.0001))continue;
   // Keep the cuts around the perforated vents at their original levels.
   const ventSill=2.745;
   for(const j of corners)if(raw[j+1]<ventSill){
    raw[j+1]=ventSill-(ventSill-raw[j+1])*(ventSill-beamBottom)/(ventSill-2.64);
   }
  }
  const color=o=>'#'+o.col.map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('');
  const revised=api.pushRuntimeMesh('HOPE-PHOTO-B-EXTERIOR-SINGLE-BEAM',source.cat,color(source),source.alpha,raw,!!source.roof,!!source.photoOnly);
  revised.v8Material=source.v8Material;revised.v14Building='B';revised.hopePhotoExteriorBands=true;
  source.hidden=true;
  // WA0053 and WA0057 show one projecting pier around the courtyard corner.
  // The end-wall paint ends at x=21.85 and the long-wall pier starts at
  // z=8.055. Join their faces and follow the underside of the low eave.
  const cornerRaw=(bottom,top,fall=0)=>{
   const vertices=api.boxRaw(21.85,bottom,7.987,21.93,top,8.055);
   if(fall)for(let i=0;i<vertices.length;i+=6){
    if(Math.abs(vertices[i+1]-top)<.001)vertices[i+1]-=(vertices[i]-21.85)*fall;
    if(vertices[i+4]>.99){vertices[i+3]=fall/Math.hypot(1,fall);vertices[i+4]=1/Math.hypot(1,fall);}
   }
   return vertices;
  };
  // The beam reaches the edge pier, whose end face begins at x=21.68.
  const beam=api.boxRaw(15.26,beamBottom,7.975,21.68,beamTop,7.994);
  const fixedEnd=api.pushRuntimeMesh('HOPE-PHOTO-B-ENTRY-END-BEAM',end.cat,color(end),end.alpha,
   [...beam,...cornerRaw(.27,3.53,.86/7.75)],!!end.roof,!!end.photoOnly);
  fixedEnd.v8Material=end.v8Material;fixedEnd.v14Building='B';fixedEnd.hopePhotoExteriorBands=true;
  const foot=api.pushRuntimeMesh('HOPE-PHOTO-B-ENTRY-END-PIER-FOOT',end.cat,'#28312c',1,cornerRaw(.11,.27),false,false);
  foot.v8Material=0;foot.v14Building='B';
  end.hidden=true;
  const report={initialized:true,sources:['oct26_b_tank','oct26_b_overview','oct26_b_oblique','p_0518_0053','p_0518_0057','p_0518_0067'],
   retired:[source.id,end.id],created:[revised.id,fixedEnd.id,foot.id],removedUpperStripe:[3.12,3.201],retainedPierAxes:piers,
   entryBeam:[beamBottom,beamTop],removedArea,status:'One horizontal beam follows the photographed corner. The wall framing uses the visible proportions in the May and October photos.'};
  initialized=true;root.hopePhotoExteriorBands=report;api.refresh?.();return report;
 }
 root.HopePhotoExteriorBands={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
