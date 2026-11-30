/* Photo31 and the October garden/RT03 views support a curved near soil margin.
   The camera/flat-ground backprojection is approximate, not surveyed set-out.
   This repair ends at Z45.8; the distant path, fence and T02 stay in place. */
(function(root){'use strict';
 let report=null;
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh)return {initialized:false};
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length),path=find('site-P_PATH'),grass=find('V49-RT03-PHOTO-GRASS');
  if(!path||!grass)return {initialized:false,reason:'Garden path/grass source surfaces unavailable'};
  const zCut=45.8,yPath=.005,yGrass=.006,created=[],retired=[],far=[];
  const near=(a,b)=>Math.abs(a-b)<1e-6;
  function emit(id,raw,source){const color='#'+source.col.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');const o=api.pushRuntimeMesh(id,source.cat,color,source.alpha??1,raw,source.roof,source.photoOnly);o.col=source.col.slice();if(source.v8Material!==undefined)o.v8Material=source.v8Material;o.hopePhotoGardenPath=true;created.push(id);return o;}
  function retire(o){o.hidden=true;retired.push(o.id);}
  function clipNorth(poly){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ain=a[2]>=zCut,bin=b[2]>=zCut;if(ain)out.push(a);if(ain!==bin){const t=(zCut-a[2])/(b[2]-a[2]);out.push(a.map((x,k)=>k===2?zCut:x+(b[k]-x)*t));}}return out;}
  const join=[];
  for(let i=0;i+17<path.raw.length;i+=18){const src=Array.from(path.raw.slice(i,i+18)),poly=[0,6,12].map(j=>src.slice(j,j+6));
   if(poly.every(p=>p[2]>=zCut)){far.push(...src);continue;}
   if(poly.every(p=>p[2]<zCut))continue;
   const kept=clipNorth(poly);for(const p of kept)if(near(p[2],zCut))join.push(p[0]);for(let k=1;k+1<kept.length;k++)far.push(...kept[0],...kept[k],...kept[k+1]);
  }
  if(!far.length||join.length<2)return {initialized:false,reason:'Existing near/distant path join is unavailable'};
  const joinX=[Math.min(...join),Math.max(...join)];
  if(Math.abs(joinX[0]-48.775)>.02||Math.abs(joinX[1]-50.225)>.02)return {initialized:false,reason:'Existing path join differs from checked set-out'};
  // Source31 edge readings v>=.70 constrain the main curve. Below-camera
  // margins and the last2m transition to the retained path are illustrative.
  const right=[[48.4,38.1],[48.4,39.8],[49.36,40.83],[49.38,41.0],[49.46,41.52],[49.67,41.94],[49.91,42.55],[49.95,43.58],[joinX[1],zCut]];
  const left=[[46.8,38.1],[47.3,39.8],[47.93,40.79],[48.07,41.20],[48.33,41.93],[48.37,42.56],[47.94,43.63],[joinX[0],zCut]];
  const soilPolygon=left.concat(right.slice().reverse()),grassPolygon=[[48.4,38.1],[62.9,38.1],[62.9,zCut],...right.slice(1).reverse()];
  function triangulate(poly,y){
   const pts=poly.map(p=>p.slice()),area=pts.reduce((s,a,i)=>{const b=pts[(i+1)%pts.length];return s+a[0]*b[1]-b[0]*a[1]},0);if(area<0)pts.reverse();
   const out=[],indices=pts.map((_,i)=>i),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   const inside=(p,a,b,c)=>cross(a,b,p)>=-1e-9&&cross(b,c,p)>=-1e-9&&cross(c,a,p)>=-1e-9;
   function triangle(a,b,c){for(const p of [a,c,b])out.push(p[0],y,p[1],0,1,0);}
   while(indices.length>3){let found=false;for(let i=0;i<indices.length;i++){const a=indices[(i+indices.length-1)%indices.length],b=indices[i],c=indices[(i+1)%indices.length];if(cross(pts[a],pts[b],pts[c])<=1e-10)continue;if(indices.some(k=>k!==a&&k!==b&&k!==c&&inside(pts[k],pts[a],pts[b],pts[c])))continue;triangle(pts[a],pts[b],pts[c]);indices.splice(i,1);found=true;break;}if(!found)throw Error('Garden margin polygon cannot be triangulated');}
   triangle(...indices.map(i=>pts[i]));return out;
  }
  const inside=(x,z,poly)=>{let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
  // Prepare every replacement before changing visibility. Copies keep the
  // original buffers recoverable and the distant original triangles exact.
  const prepared=[{id:'HOPE-PHOTO-GARDEN-PATH-DISTANT-RETAINED',raw:far,source:path},{id:'HOPE-PHOTO-GARDEN-PATH-NEAR-CURVE',raw:triangulate(soilPolygon,yPath),source:path},{id:'HOPE-PHOTO-GARDEN-CURVED-GRASS-MARGIN',raw:triangulate(grassPolygon,yGrass),source:grass}];
  const coverChanges=[];
  for(let k=0;k<3;k++){const o=find('HOPE-PHOTO-LOW-GROUND-COVER-'+k);if(!o)continue;const kept=[];let removed=0;for(let i=0;i+17<o.raw.length;i+=18){const raw=Array.from(o.raw.slice(i,i+18)),p=[0,6,12].map(j=>[raw[j],raw[j+2]]),inOldGarden=p.every(q=>q[0]>=48.3999&&q[0]<=62.9001&&q[1]>=38.0999&&q[1]<=42.6801);if(inOldGarden&&!p.every(q=>inside(q[0],q[1],grassPolygon))){removed++;continue;}kept.push(...raw);}if(removed){prepared.push({id:o.id+'-GARDEN-PATH-RETAINED',raw:kept,source:o});coverChanges.push({id:o.id,removedTriangles:removed});}}
  for(const p of prepared)emit(p.id,p.raw,p.source);
  retire(path);retire(grass);for(const c of coverChanges)retire(find(c.id));
  report={initialized:true,sources:['wa27_0031','oct26_garden','wa27_0028'],created,retired,nearBounds:{x:[46.8,62.9],z:[38.1,zCut]},rightMargin:right,leftSoilExtent:left,grassPolygon,soilPolygon,join:{z:zCut,x:joinX},coverChanges,
   preserved:{originalBuffers:true,distantPathTriangles:true,fence:true,T02:true,cameras:true,buildingFootprints:true},
   limits:['Near source edge is backprojected onto the existing flat overlay plane; camera height, ground slope and exact margin dimensions are unmeasured.','The final2m blend rejoins the retained path instead of moving its distant alignment. The far leftward path/foliage mismatch remains to review.','No continuous left lawn is invented: the source has a side branch and tree island. The new soil extent merges into the existing campus earth.'],
   status:'Bounded photo-informed near path/grass margin; retain camera quality decisions for whole-frame live review.'};
  root.hopePhotoGardenPath=report;root.HopeCpuVisibility?.clear();root.HopeSunShadowFallback?.clear();api.refresh?.();return report;
 }
 root.HopePhotoGardenPath={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
