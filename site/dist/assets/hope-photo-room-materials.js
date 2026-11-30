/* Real school surface samples. UV extents are approximate metres. The samples
   carry relative reflectance; daylight, artificial lights and shadows stay live. */
(function (root) {
 'use strict';
 const scene=root.hopePhotoCorrectionScene, swatches=root.HOPE_ROOM_SURFACE_SWATCHES;
 if(!scene || !swatches || root.HopeRoomSurfaces)return;
 // Names, material codes, world repeats, and photograph keys.
 const finishes={
  44:{name:'cement',repeat:[1.57,1.38],source:'wa27_0016'},
  45:{name:'wood',repeat:[1.19,.28],source:'wa27_0015'},
  46:{name:'paint',repeat:[.55,.27],source:'oct26_b_p3'},
  47:{name:'tank',source:'oct26_storage_tank'},
  48:{name:'alloy',repeat:[.57,.74],source:'oct26_kitchen_cooking'},
  49:{name:'chalk',repeat:[1.43,.78],source:'oct26_b_p2'},
  59:{name:'service masonry'}
 };
 // Crop corners (clockwise, 780 × 585 source preview) are retained for review.
 // The tank uses a vertical reflectance profile averaged across several ribs.
 const crops={chalkBaby:{source:'oct26_a_baby',corners:[[480,371],[624,362],[637,403],[481,407]],preview:[780,585]},chalkMiddle:{source:'oct26_a_middle',upper:[[464,324],[640,325],[640,347],[464,347]],lowerSample:[[489,347],[530,347],[530,363],[489,362]],preview:[780,585]},chalkP2:{source:'wa27_0016',corners:[[411,238],[622,220],[618,295],[411,280]],preview:[780,585]},cement:[[174,481],[322,462],[398,558],[116,566]],wood:[[513,442],[774,505],[774,534],[495,459]],
  paint:[[334,4],[436,14],[544,93],[426,68]],alloy:[[484,301],[597,296],[609,442],[486,462]],
  chalk:[[544,434],[699,424],[716,502],[555,485]],tank:{pixelsAt1600x1200:[1040,535,1067,725]}};
 crops.kitchenCement={source:'wa27_0022',corners:[[173,552],[292,552],[245,710],[65,710]],preview:[600,800]};
 crops.kitchenDrain={source:'wa27_0022',corners:[[794,1620],[898,1620],[918,1942],[752,1942]],preview:[1536,2048]};
 crops.kitchenApron={source:'wa27_0023',corners:[[362,717],[468,719],[480,754],[355,751]],preview:[675,900]};
 crops.blockBPlinthEnd={source:'p_0520_0059',corners:[[700,1457],[1822,1466],[1822,1496],[700,1488]],preview:[2560,1920]};
 crops.blockBPlinthSide={source:'p_0520_0082',corners:[[503,1315],[1014,1634],[1013,1676],[503,1342]],preview:[2560,1920]};
 // Rectify unoccupied Baby classroom patches on the floor and rear wall.
 // Both swatches retain local wear with the photographed light gradients removed.
 crops.nurseryCement={source:'nursery76',corners:[[753,1025],[691,928],[296,995],[195,1160]],preview:[2560,1182]};
 crops.nurseryPaint={source:'nursery76',corners:[[931,632],[839,631],[838,675],[930,674]],preview:[2560,1182]};
 const masonry={
  kitchenBrick:{repeat:[2.04,.46],colour:[.71,.594,.474],source:'oct26_kitchen_cooking',crop:[[212,82],[532,58],[532,125],[212,146]]},
  storeBrick:{repeat:[1.82,.48],colour:[.73,.626,.493],source:'p_0520_0069',crop:[[431,360],[589,362],[590,403],[431,409]]},
  t01Brick:{repeat:[1.78,.47],colour:[.76,.646,.511],source:'p_0520_0097',crop:[[175,377],[330,387],[330,443],[172,425]]},
  t02Brick:{repeat:[2.29,.60],colour:[.68,.536,.424],source:'p_0520_0118',crop:[[308,339],[466,341],[466,383],[307,388]]}
 };
 const tiles=new Map(),textures=new WeakMap();
 function makeTile(width,height,bytes,channels){
  const levels=[Float32Array.from(bytes,b=>b/128)];
  for(let w=width,h=height;w>1||h>1;){
   const nw=Math.max(1,w>>1),nh=Math.max(1,h>>1),prior=levels.at(-1),next=new Float32Array(nw*nh*channels);
   for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
    const a=x*2,b=Math.min(w-1,a+1),c=y*2,d=Math.min(h-1,c+1);
    for(let channel=0;channel<channels;channel++){
     next[(y*nw+x)*channels+channel]=(prior[(c*w+a)*channels+channel]+prior[(c*w+b)*channels+channel]+prior[(d*w+a)*channels+channel]+prior[(d*w+b)*channels+channel])*.25;
    }
   }
   levels.push(next);w=nw;h=nh;
  }
  return {width,height,bytes,levels};
 }
 function tile(m,key){
  if(tiles.has(key))return tiles.get(key);
  let [width,height,encoded]=swatches[key];
  let bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  if(m===47){
   // RT01 has broad, widely spaced rings (May 0057). RT02 and RT03 have
   // fine ribs below a smooth crown (October storage and office tank).
   const strip=bytes,sw=width,sh=height; width=64;height=512;bytes=new Uint8Array(width*height);
   for(let y=0;y<height;y++){
    const t=(y+.5)/height;
    for(let x=0;x<width;x++){
     const coarse=x<width/2,period=coarse?.21065/1.95:.0839/2.33;
     const phase=(t-.163)/period,cycle=phase-Math.floor(phase);
     const amp=Math.max(0,Math.min(1,(t-.040)*21,(.951-t)*21));
     const sample=coarse?1-.11*Math.sin(cycle*Math.PI*2)+.31*Math.exp(-Math.pow(Math.min(cycle,1-cycle)/.092,2)):strip[Math.floor(cycle*sh)*sw]/124;
     bytes[y*width+x]=Math.round(128*(1+amp*(sample-1)));
    }
   }
  }
  const t=makeTile(width,height,bytes,m===59?3:1);tiles.set(key,t);return t;
 }
 function texture(gl,o){
  const m=o.hopeRoomFinish;if(!m)return null;
  let cache=textures.get(gl);if(!cache){cache=new Map();textures.set(gl,cache);}
  const key=o.hopeSurfaceSwatch||o.hopeNurseryBoard||(o.hopePrimary2Board?'chalkP2':o.hopeServiceBrick||o.hopeKitchenConcrete||finishes[m].name);
  if(cache.has(key))return cache.get(key);
  const t=tile(m,key),tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  const format=m===59?gl.RGB:gl.LUMINANCE,wrap=m===59?gl.MIRRORED_REPEAT:gl.REPEAT;
  gl.texImage2D(gl.TEXTURE_2D,0,format,t.width,t.height,0,format,gl.UNSIGNED_BYTE,t.bytes);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);cache.set(key,tex);return tex;
 }
 function cpu(f,options,w,h){
  const m=f[7].hopeRoomFinish;
  if(!m||!options?.inverseVP)return null;
  const boardFace=f[7].hopePrimary2Board&&f[13]<24&&Math.abs(f[10])>.95;
  const nurseryFace=f[7].hopeNurseryBoard&&Math.abs(f[10])>.95;
  const key=f[7].hopeSurfaceSwatch||(nurseryFace?f[7].hopeNurseryBoard:boardFace?'chalkP2':f[7].hopeServiceBrick||f[7].hopeKitchenConcrete||finishes[m].name);
  const t=tile(m,key),horizontal=Math.abs(f[9])>.65,ux=horizontal||Math.abs(f[10])>=Math.abs(f[8])?0:2;
  const inv=options.inverseVP,near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  function axis(j){return [2*inv[j]/w,-2*inv[4+j]/h,-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j],B*inv[8+j]];}
  let u=axis(ux),v=axis(horizontal?2:1),periodU=1,periodV=1;
  if(nurseryFace){
   u[3]-=54.1;v[3]-=1;periodU=3.8;periodV=1.25;
  }else if(boardFace){
   u[3]-=16;v[3]-=1;periodU=4.85;periodV=3.10;
  }else if(m===47){
   if(horizontal)return null;
   const coarse=f[11]<30,seat=coarse?.45:f[13]<20?.22:.29;
   u=[0,0,0,coarse?.25:.75]; v[3]-=seat;periodV=coarse?1.95:2.33;
  }else if(m===59){
   if(horizontal)return null;
   [periodU,periodV]=masonry[key].repeat;v=v.map(k=>-k);
  }else{
   [periodU,periodV]=f[7].hopeRoomRepeat??finishes[m].repeat;
   if(f[7].hopeTimberLegTop&&f[12]<f[7].hopeTimberLegTop-.0001&&Math.abs(f[9])<.25){
    u=axis(1);v=axis(Math.abs(f[8])>Math.abs(f[10])?2:0);
   }
  }
  const distance=Math.min(f[15],f[16],f[17]);
  const footprint=Math.max(Math.hypot(u[0]*t.width/periodU,v[0]*t.height/periodV),Math.hypot(u[1]*t.width/periodU,v[1]*t.height/periodV))*distance;
  const level=Math.min(t.levels.length-1,Math.max(0,Math.floor(Math.log2(Math.max(1,footprint)))));
  return {u,v,periodU,periodV,tw:Math.max(1,t.width>>level),th:Math.max(1,t.height>>level),data:t.levels[level],grid:true,linearWood:m===45,strength:1,rgb:m===59,mirror:m===59};
 }
 const assignments=[];
 for(const o of scene.meshes){
  if(o.hidden || !o.raw?.length || o.v9Decal)continue;
  const id=o.id;let m=0,col;
  if(o.hopeKitchenConcrete||['kitchenApron','blockBPlinthEnd','blockBPlinthSide'].includes(o.hopeSurfaceSwatch))m=44;
  else if(id==='EX-Afloor'||id==='V16-INTERIOR-A3-FLOOR'){m=44;o.hopeSurfaceSwatch='nurseryCement';col=[.655,.616,.554];}
  else if(id==='EX-Bfloor')m=44;
  else if(/^(?:R28-V47-KITCHEN-FLOOR(?:-|$)|R28-(?:STORAGE|KITCHEN|T01)-FLOOR$|EX-toilet-V26-T0[12]-common-FLOOR$)/.test(id))m=44;
  else if(/^(?:R28-V41-KITCHEN-PLINTH-(?:TOP|LOBE|CONNECTOR)|HOPE-PHOTO-KITCHEN-COOKING-PLINTH-BRIDGE|HOPE-PHOTO-FINAL-STORAGE-ENTRY-(?:RAMP|STEP|THRESHOLD)|HOPE-PHOTO-RT0[13]-PLINTH-(?:CAP|FACE)|V9-OTHER-TANK-BASES-SOURCE)/.test(id))m=44;
  else if(o.hopeCupboardTimber){m=45;o.hopeTimberLegTop=3;}
  else if(/^R28-EXISTING-(?:P[123]-(?:pupil-(?:desk|bench|shelves|joinery)|teacher-desk|round-teacher-table)|nursery_(?:baby|middle|top)-nursery-round-table|teacher_[AB]-(?:teacher-table|bench))$/.test(id))m=45;
  else if(o.hopePrimary3Plaster)m=46;
  else if(/^(?:V36-A-ROOM-PAINT|V56-A-END-INTERIOR-(?:HIGH|LOW)|EX-A-(?:UPPER-PARTITION-INFILL|CLASSROOM-UPPER-INTERIOR-(?:FRONT|REAR))|V16-INTERIOR-A3-(?:MINT|UPPER-END-PAINT))$/.test(id)){
   m=46;o.hopeSurfaceSwatch='nurseryPaint';
  }
  else if(/^(?:V36-B-ROOM-PAINT|V56-B-END-INTERIOR-(?:HIGH|LOW)|EX-B-(?:V65-UPPER-PARTITION-INFILL|CLASSROOM-UPPER-INTERIOR-(?:FRONT|REAR)))$/.test(id))m=46;
  else if(id==='tanks-body'||id==='PHOTO-RIBBED-TANK-SHELLS'){m=47;col=[.094,.101,.11];}
  else if(id==='tanks-rim'||id==='PHOTO-TANK-LIDS')col=[.105,.111,.117];
  else if(/^R28-V41-KITCHEN-(?:COOKING-VESSEL|VESSEL-RIM)-[12]$/.test(id)){m=48;if(id.includes('COOKING-VESSEL'))col=[.76,.762,.752];}
  else if(/^R28-EXISTING-P[123]-blackboard$/.test(id)){
   m=49;if(id==='R28-EXISTING-P2-blackboard'){o.hopePrimary2Board=true;col=[.309,.355,.363];}
  }
  else if(id==='R28-EXISTING-nursery_baby-blackboard'||id==='HOPE-PHOTO-A2-MIDDLE-BLACKBOARD'){
   o.hopeNurseryBoard=id.includes('baby')?'chalkBaby':'chalkMiddle';m=49;col=[.301,.315,.328];
  }
  else if([1,11,17,20].includes(o.v8Material)||/^R28-STORAGE-WALL-/.test(id)){
   // Match existing masonry surfaces only. Apertures, painted bands and the
   // lattice/door frames retain their separate geometry and surface types.
   const key=/STORAGE|FORMER-KITCHEN/i.test(id)?'storeBrick':/KITCHEN/i.test(id)?'kitchenBrick':/T01|toilet-main/i.test(id)?'t01Brick':/T02|toilet-garden/i.test(id)?'t02Brick':null;
   if(key&&!/LATTICE|VENT-X|VENT-PIER|PARTITION-WALL|MINT|TRUSS|proposed/i.test(id)&&o.cat!=='proposed'){
    m=59;o.hopeServiceBrick=key;col=masonry[key].colour;
   }
  }
  if(/^R28-EXISTING-P[123]-pupil-(?:desk|bench)$/.test(id))o.hopeTimberLegTop=id.endsWith('-desk')?.841:.537;
  if(m){o.hopeRoomFinish=m;assignments.push([id,m]);}if(col)o.col=col;
 }
 root.HopeRoomSurfaces={texture,cpu,assignments,finishes,masonry,crops};scene.refresh?.();
})(typeof window!=='undefined'?window:globalThis);
