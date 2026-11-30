// Separate outdoor concept by TD Ldt Rwanda. This geometry is not an approved
// site set-out, is not included in HOPE funding, and is hidden until selected.
(function (root) {
  'use strict';
  let installed = null;
  function installTDOutdoorGeometry(api, options) {
    if (installed) return installed;
    api = api || root.hopePhotoCorrectionScene;
    options = options || {};
    if (!api || !api.meshes || !api.pushRuntimeMesh || !api.boxRaw || !api.v17TubeRaw) return null;
    const pitch = { x0:3,z0:63,x1:43,z1:83,length:40,width:20,corners:[[3,63],[43,63],[43,83],[3,83]] };
    const garden = options.gardenBounds || { x0: 10.1, z0: 39.2, x1: 13.9, z1: 43.4 };
    const batches = new Map(), meshIds = [], objects = [], benches = [], trees = [], beds = [], birdhouses = [], cropBeds = [], learningTables = [], infoSigns = [];
    let visible = false;
    function bucket(part, name, color, material) {
      const key = part + '-' + name;
      if (!batches.has(key)) batches.set(key, { part, name, color, material, raw: [] });
      return batches.get(key).raw;
    }
    function box(part, name, color, material, x0, y0, z0, x1, y1, z1) {
      bucket(part, name, color, material).push(...api.boxRaw(x0, y0, z0, x1, y1, z1));
    }
    function tube(part, name, color, material, points, radius, sides) {
      bucket(part, name, color, material).push(...api.v17TubeRaw(points, radius, sides || 7));
    }
    function tri(raw, a, b, c) {
      const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
      let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const l=Math.hypot(...n)||1;n=n.map(v=>v/l);
      for (const p of [a,b,c]) raw.push(...p,...n);
    }
    function ellipsoid(part, name, color, cx, cy, cz, rx, ry, rz, seed) {
      const raw=bucket(part,name,color,5), lat=5,lon=9;
      function p(i,j){const ph=Math.PI*i/lat,th=Math.PI*2*j/lon,noise=1+.05*Math.sin(th*3+seed);
        return [cx+rx*Math.sin(ph)*Math.cos(th)*noise,cy+ry*Math.cos(ph),cz+rz*Math.sin(ph)*Math.sin(th)*noise];}
      for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){const a=p(i,j),b=p(i,j+1),c=p(i+1,j+1),d=p(i+1,j);tri(raw,a,b,c);tri(raw,a,c,d);}
    }
    // Garden football area, completely separate from the woodland classroom.
    const mx=(pitch.x0+pitch.x1)/2,mz=(pitch.z0+pitch.z1)/2,Y=.36,L=.14;
    box('pitch','surface','#789253',4,pitch.x0,.07,pitch.z0,pitch.x1,.33,pitch.z1);
    for(let n=0;n<10;n++)if(n%2===0)box('pitch','grass-bands','#829d5d',4,pitch.x0+n*4,.331,pitch.z0,pitch.x0+(n+1)*4,.334,pitch.z1);
    function stripe(x0,z0,x1,z1){box('pitch','lines','#f4f0df',0,x0,Y,z0,x1,Y+.009,z1);}
    stripe(pitch.x0,pitch.z0,pitch.x1,pitch.z0+L);stripe(pitch.x0,pitch.z1-L,pitch.x1,pitch.z1);stripe(pitch.x0,pitch.z0,pitch.x0+L,pitch.z1);stripe(pitch.x1-L,pitch.z0,pitch.x1,pitch.z1);stripe(mx-L/2,pitch.z0,mx+L/2,pitch.z1);
    function ring(part,name,color,cx,cz,r,width,y){const raw=bucket(part,name,color,0);for(let n=0;n<48;n++){const a=n*Math.PI/24,b=(n+1)*Math.PI/24;
      const p=[cx+(r-width/2)*Math.cos(a),y,cz+(r-width/2)*Math.sin(a)],q=[cx+(r+width/2)*Math.cos(a),y,cz+(r+width/2)*Math.sin(a)],s=[cx+(r+width/2)*Math.cos(b),y,cz+(r+width/2)*Math.sin(b)],t=[cx+(r-width/2)*Math.cos(b),y,cz+(r-width/2)*Math.sin(b)];tri(raw,p,t,s);tri(raw,p,s,q);}}
    ring('pitch','lines','#f4f0df',mx,mz,3,L,Y);ring('pitch','lines','#f4f0df',mx,mz,.10,.10,Y);
    const goals=[];
    for(const side of [-1,1]){
      const gx=side<0?pitch.x0:pitch.x1,back=gx+side*.9,z0=mz-1.5,z1=mz+1.5,h=2.1,base=.35;
      goals.push({x0:Math.min(gx,back),z0,x1:Math.max(gx,back),z1,width:3,depth:.9});
      tube('pitch','goal-frame','#e9e6d9',9,[[gx,base,z0],[gx,h,z0],[gx,h,z1],[gx,base,z1]],.05,8);
      for(const z of [z0,z1])tube('pitch','goal-frame','#e9e6d9',9,[[gx,h,z],[back,base,z],[gx,base,z]],.04,7);
      tube('pitch','goal-frame','#e9e6d9',9,[[back,base,z0],[back,base,z1]],.04,7);
      for(let i=1;i<12;i++){const z=z0+i*.25;tube('pitch','goal-net','#d6dcd0',0,[[gx,h,z],[back,base,z]],.012,4);}
      for(let j=1;j<7;j++){const t=j/7,y=h*(1-t)+base*t,x=gx+(back-gx)*t;tube('pitch','goal-net','#d6dcd0',0,[[x,y,z0],[x,y,z1]],.012,4);}
      const inner=gx-side*3;
      stripe(Math.min(gx,inner),mz-3,Math.max(gx,inner),mz-3+L);stripe(Math.min(gx,inner),mz+3-L,Math.max(gx,inner),mz+3);stripe(inner-L/2,mz-3,inner+L/2,mz+3);
    }
    // Woodland discovery and agriculture stations use gaps and two small proposed clearings.
    const learningStations=[
      {id:'count',type:'counting',title:'Count and step',description:'Count the five numbered ground markers, then follow the low log stepping trail.',x:5.8,z:12.2,bounds:{x0:4.4,z0:10.3,x1:7.2,z1:14.3}},
      {id:'leaves',type:'leaves-and-shapes',title:'Leaves and shapes',description:'Collect fallen leaves and compare their shapes, colours and textures on the marked sorting area.',x:6.3,z:16,bounds:{x0:5.1,z0:14.8,x1:7.5,z1:17.5}},
      {id:'soil',type:'soil-investigation',title:'Explore the soil',description:'A small investigation bed for observing soil, roots and small living things with a teacher.',x:5.8,z:22.4,bounds:{x0:4.8,z0:21.6,x1:6.8,z1:23.8}},
      {id:'worms',type:'worm-farm',title:'Meet the worms',description:'A contained worm-farm box shows children how plant scraps become compost.',x:6.7,z:32.3,bounds:{x0:5.9,z0:31.7,x1:7.5,z1:33.6}},
      {id:'birds',type:'bird-habitat',title:'Birds and nature',description:'Two birdhouses and a nature sign invite children to watch quietly and notice visiting birds.',x:6.25,z:8.1,bounds:{x0:5.4,z0:6.6,x1:7.3,z1:9.7},camera:{yaw:1.9,el:.3,dist:4.8,t:[6.4,1.7,8.4]}},
      {id:'crops',type:'herbs-and-salad',title:'Herbs and salad',description:'Four small growing beds make a living classroom for planting, watering, observing and harvesting herbs and salad.',x:4.4,z:19.5,bounds:{x0:2.1,z0:17.6,x1:6.7,z1:20.95},camera:{yaw:2.65,el:.82,dist:12,t:[4.4,.4,19.4]}},
      {id:'table',type:'learning-table-and-seeds',title:'Learning table and seeds',description:'A timber table with two benches and a seed nursery lets children examine leaves, compare seeds and record plant growth.',x:5.4,z:27.6,bounds:{x0:3.6,z0:25.6,x1:7.4,z1:29.5},camera:{yaw:2.65,el:.66,dist:12,t:[5.4,.7,27.6]}}
    ];
    for(const s of learningStations)s.position=[s.x,.7,s.z];
    const glyphs={
      C:['01110','10001','10000','10000','10000','10001','01110'],O:['01110','10001','10001','10001','10001','10001','01110'],U:['10001','10001','10001','10001','10001','10001','01110'],N:['10001','11001','11001','10101','10011','10011','10001'],T:['11111','00100','00100','00100','00100','00100','00100'],
      L:['10000','10000','10000','10000','10000','10000','11111'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],V:['10001','10001','10001','10001','10001','01010','00100'],S:['01111','10000','10000','01110','00001','00001','11110'],I:['11111','00100','00100','00100','00100','00100','11111'],W:['10001','10001','10001','10101','10101','11011','10001'],R:['11110','10001','10001','11110','10100','10010','10001'],M:['10001','11011','10101','10101','10001','10001','10001'],
      B:['11110','10001','10001','11110','10001','10001','11110'],D:['11110','10001','10001','10001','10001','10001','11110'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01110','10001','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],K:['10001','10010','10100','11000','10100','10010','10001'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],
      '1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110']
    };
    function sign(label,x,z,color){
      box('learning','sign-posts','#81684a',6,x-.04,.04,z-.04,x+.04,1.33,z+.04);
      const w=Math.max(1.18,label.length*.222+.14);box('learning','sign-'+label,color,0,x-w/2,.94,z-.035,x+w/2,1.42,z+.035);
      const q=.034,tw=(label.length*6-1)*q,start=x-tw/2;
      [...label].forEach((ch,i)=>glyphs[ch]?.forEach((row,r)=>[...row].forEach((on,c)=>{if(on==='1')box('learning','sign-letters','#f7f2df',0,start+(i*6+c)*q,1.31-r*q,z-.042,start+(i*6+c+1)*q,1.31-r*q+q,z-.036);})));}
    function disc(name,color,x,z,r,y){const raw=bucket('learning',name,color,0);for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;tri(raw,[x,y,z],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+r*Math.cos(a),y,z+r*Math.sin(a)]);}}
    // Numbered coloured circles are ground markings, not hard play equipment.
    const pads=[[5,11.25],[6.5,11.25],[5,12.35],[6.5,12.35],[5.75,13.35]],colors=['#4a8eaa','#d79a4a','#88a94e','#b77770','#5c9b88'];
    pads.forEach(([x,z],i)=>{disc('number-pads',colors[i],x,z,.43,.215);const q=.055;glyphs[String(i+1)].forEach((row,r)=>[...row].forEach((on,c)=>{if(on==='1')box('learning','ground-numbers','#fff8e8',0,x+(c-2.5)*q,.22,z+(r-3.5)*q,x+(c-1.5)*q,.227,z+(r-2.5)*q);}));});
    for(const [i,x]of [4.85,5.6,6.35].entries()){const z=13.9+(i%2)*.12;tube('learning','low-stepping-logs','#98764d',6,[[x,.02,z],[x,.18+(i%2)*.03,z]],.23,10);disc('log-tops','#c3a472',x,z,.23,.19+(i%2)*.03);ring('learning','growth-rings','#91764b',x,z,.13,.015,.20+(i%2)*.03);}
    sign('COUNT',5.8,10.55,'#3d7e95');
    // Circle, square and triangle give children a simple outdoor sorting game.
    disc('sorting-circle','#cf9751',5.65,15.5,.36,.215);box('learning','sorting-square','#658d9d',0,6.4,.205,15.15,7.1,.22,15.85);
    const tr=bucket('learning','sorting-triangle','#809c50',0);tri(tr,[6.25,.22,16.1],[5.85,.22,16.8],[6.65,.22,16.8]);
    ellipsoid('learning','sample-leaves','#87a35b',5.6,.27,15.5,.18,.025,.08,1);ellipsoid('learning','sample-leaves','#87a35b',6.7,.27,15.45,.10,.025,.18,2);
    sign('LEAVES',6.3,17.2,'#628442');
    // Soil station: shallow framed investigation tray, with contrasting samples.
    box('learning','soil-bed','#795a3e',4,4.95,.05,21.8,6.65,.23,23.0);
    for(const x of [4.9,6.65])box('learning','soil-edges','#b28e63',6,x,.04,21.75,x+.05,.28,23.05);
    for(const z of [21.75,23.0])box('learning','soil-edges','#b28e63',6,4.9,.04,z,6.7,.28,z+.05);
    disc('soil-samples','#bd9d65',5.35,22.15,.20,.24);disc('soil-samples','#534735',6.15,22.65,.22,.24);
    ring('learning','magnifier','#e2bb64',6.2,22.0,.15,.035,.29);tube('learning','magnifier','#e2bb64',0,[[6.3,.29,22.1],[6.5,.29,22.3]],.025,6);
    sign('SOIL',5.8,23.55,'#927044');
    // Raised, contained worm farm with a visible soil tray and a propped lid.
    const wx=6.7,wz=32.25;
    for(const x of [wx-.52,wx+.52])for(const z of [wz-.25,wz+.25])box('learning','worm-legs','#7b6547',6,x-.035,.03,z-.035,x+.035,.68,z+.035);
    box('learning','worm-box','#a18258',6,wx-.62,.52,wz-.35,wx+.62,.82,wz+.35);
    box('learning','worm-soil','#534232',4,wx-.55,.82,wz-.28,wx+.55,.84,wz+.28);
    const lid=bucket('learning','worm-lid','#5a865c',6);tri(lid,[wx-.67,1.12,wz-.41],[wx-.67,.94,wz+.41],[wx+.67,.94,wz+.41]);tri(lid,[wx-.67,1.12,wz-.41],[wx+.67,.94,wz+.41],[wx+.67,1.12,wz-.41]);
    for(let i=0;i<3;i++)tube('learning','worms','#b67765',0,[[wx-.35+i*.30,.85,wz-.1],[wx-.27+i*.30,.86,wz+.02],[wx-.34+i*.30,.85,wz+.13]],.016,5);
    sign('WORMS',6.7,33.4,'#587d58');
    // Compact information boards carry real prompts, rather than decorative marks.
    function boardText(label,x,y,z,q){const start=x-(label.length*6-1)*q/2;
      [...label].forEach((ch,i)=>glyphs[ch]?.forEach((row,r)=>[...row].forEach((on,c)=>{if(on==='1')box('learning','info-letters','#fff5dc',0,start+(i*6+c)*q,y-r*q,z-.007,start+(i*6+c+1)*q,y-r*q+q,z-.001);})));}
    function infoSign(label,line1,line2,x,z,color){
      const w=1.7;for(const dx of [-.66,.66])box('learning','info-posts','#8a704c',6,x+dx-.035,.04,z-.04,x+dx+.035,1.38,z+.04);
      box('learning','info-board-'+label,color,0,x-w/2,.83,z-.045,x+w/2,1.57,z+.045);
      box('learning','info-cap','#ab885a',6,x-w/2-.04,1.57,z-.08,x+w/2+.04,1.62,z+.08);
      boardText(label,x,1.43,z-.046,.037);boardText(line1,x,1.13,z-.046,.018);boardText(line2,x,.95,z-.046,.018);
      infoSigns.push({label,lines:[line1,line2],x,z});
    }
    // Freestanding birdhouses leave living tree trunks untouched.
    function birdhouse(x,z,roofColor){
      birdhouses.push({x,z,height:2.9,bounds:{x0:x-.36,z0:z-.34,x1:x+.36,z1:z+.34}});
      box('learning','birdhouse-posts','#8a704f',6,x-.055,.04,z-.055,x+.055,2.36,z+.055);
      box('learning','birdhouse-walls','#c7a473',6,x-.26,2.20,z-.23,x+.26,2.67,z+.23);
      const front=bucket('learning','birdhouse-gables','#c7a473',6),roof=bucket('learning','birdhouse-roof-'+roofColor,roofColor,6);
      tri(front,[x-.26,2.67,z-.231],[x+.26,2.67,z-.231],[x,2.94,z-.231]);
      tri(front,[x-.26,2.67,z+.231],[x,2.94,z+.231],[x+.26,2.67,z+.231]);
      for(const side of [-1,1]){const a=[x,2.98,z-.34],b=[x+side*.36,2.62,z-.34],c=[x+side*.36,2.62,z+.34],d=[x,2.98,z+.34];if(side<0){tri(roof,a,b,c);tri(roof,a,c,d);}else{tri(roof,a,c,b);tri(roof,a,d,c);}}
      // Dark circular entry on the front face, framed by a small pale rim.
      const hole=bucket('learning','birdhouse-entries','#26332b',0);for(let k=0;k<24;k++){const a=k*Math.PI/12,b=(k+1)*Math.PI/12;tri(hole,[x,2.51,z-.238],[x+.075*Math.cos(b),2.51+.075*Math.sin(b),z-.238],[x+.075*Math.cos(a),2.51+.075*Math.sin(a),z-.238]);}
      box('learning','birdhouse-floor','#997448',6,x-.30,2.17,z-.28,x+.30,2.22,z+.28);
    }
    birdhouse(6.1,7.75,'#577d62');birdhouse(6.7,9.15,'#b57d53');
    infoSign('BIRDS','WATCH QUIETLY','WHO VISITS HERE',6.25,6.8,'#456d69');
    // Small herb and salad beds create two growing pockets among the retained trees.
    // Four illustrative woodland trees are omitted only while this proposal is open.
    for(let col=0;col<2;col++)for(let row=0;row<2;row++){
      const x0=col?5.05:2.3,z0=18.1+row*1.75,w=1.5,d=1.0,isHerb=col===0;
      const footprint={x0:x0-.06,z0:z0-.06,x1:x0+w+.06,z1:z0+d+.06};
      cropBeds.push({type:isHerb?'herbs':'salad',bounds:footprint});beds.push([x0,z0,x0+w,z0+d]);
      box('learning','crop-soil','#71513a',4,x0,.06,z0,x0+w,.22,z0+d);
      for(const x of [x0-.06,x0+w])box('learning','crop-timber','#b39468',6,x,.05,z0-.06,x+.06,.29,z0+d+.06);
      for(const z of [z0-.06,z0+d])box('learning','crop-timber','#b39468',6,x0,.05,z,x0+w,.29,z+.06);
      for(let r=0;r<2;r++)for(let c=0;c<3;c++){
        const x=x0+.25+c*.49,z=z0+.26+r*.48,seed=col*20+row*10+r*3+c;
        if(isHerb){
          for(let stem=0;stem<3;stem++){const sx=x+(stem-1)*.10,top=.53+((seed+stem)%3)*.07;
            tube('learning','herb-stems','#527b45',0,[[sx,.23,z],[sx+.03,top,z+.01]],.012,5);
            for(let leaf=0;leaf<3;leaf++){const ly=.32+leaf*.08;ellipsoid('learning','herb-leaves','#537e45',sx-.075,ly,z,.10,.018,.05,seed+leaf);ellipsoid('learning','herb-leaves','#537e45',sx+.08,ly+.04,z,.10,.018,.05,seed+leaf+2);}}
        }else{
          for(let leaf=0;leaf<6;leaf++){const a=leaf*Math.PI/3;ellipsoid('learning','salad-leaves', '#89af52',x+.09*Math.cos(a),.31,z+.09*Math.sin(a),.12,.06,.11,seed+leaf);}
          ellipsoid('learning','salad-hearts','#afc86e',x,.36,z,.09,.09,.09,seed);
        }
      }
    }
    infoSign('HERBS','SMELL GENTLY','COMPARE LEAVES',3.05,17.8,'#537b46');
    infoSign('SALAD','PLANT AND WATER','WATCH IT GROW',5.8,17.8,'#6c8b44');
    // Timber worktable and two benches: a place to compare, draw and sow seeds.
    const tx=5.4,tz=27.5;learningTables.push({x:tx,z:tz,bounds:{x0:4,z0:26.1,x1:6.8,z1:28.9}});
    for(let n=0;n<6;n++)box('seating','table-top','#bd9660',6,tx-1.35,.74,tz-.60+n*.20,tx+1.35,.82,tz-.415+n*.20);
    for(const dx of [-1.05,1.05])for(const dz of [-.4,.4])box('seating','table-legs','#775d3e',6,tx+dx-.05,.04,tz+dz-.05,tx+dx+.05,.74,tz+dz+.05);
    for(const dz of [-1.08,1.08]){
      benches.push({x:tx,z:tz+dz,bounds:{x0:tx-1.35,z0:tz+dz-.22,x1:tx+1.35,z1:tz+dz+.22}});
      for(let n=0;n<2;n++)box('seating','table-bench','#b58d58',6,tx-1.35,.42,tz+dz-.22+n*.23,tx+1.35,.49,tz+dz-.01+n*.23);
      for(const dx of [-1.05,1.05])for(const zz of [-.13,.13])box('seating','table-legs','#775d3e',6,tx+dx-.045,.04,tz+dz+zz-.035,tx+dx+.045,.43,tz+dz+zz+.035);
    }
    // Sample leaves and an open notebook make the table read as a learning station.
    box('learning','notebook','#ede4cd',0,4.55,.825,27.2,5.13,.84,27.62);
    box('learning','notebook-binding','#797d65',0,4.83,.841,27.2,4.845,.848,27.62);
    for(let n=0;n<4;n++)box('learning','notebook-lines','#94a798',0,4.60,.845,27.26+n*.075,4.78,.85,27.27+n*.075);
    ellipsoid('learning','table-leaves','#7fa05b',5.65,.85,27.35,.16,.02,.08,2);
    // Three seedling pots on a small removable tray, with a low label stake.
    box('learning','seed-tray','#796c4e',6,5.70,.825,27.61,6.57,.87,27.98);
    for(let n=0;n<3;n++){const x=5.85+n*.27,z=27.79;box('learning','seed-pots','#b37752',0,x-.105,.87,z-.10,x+.105,1.03,z+.10);box('learning','seed-pot-soil','#554132',4,x-.085,1.031,z-.08,x+.085,1.04,z+.08);tube('learning','seedling-stems','#668d4a',0,[[x,1.04,z],[x,1.20,z]],.01,4);ellipsoid('learning','seedling-leaves','#93b363',x-.05,1.15,z,.07,.02,.035,n);ellipsoid('learning','seedling-leaves','#93b363',x+.05,1.18,z,.07,.02,.035,n+1);}
    infoSign('SEEDS','SOW AND OBSERVE','DRAW ITS GROWTH',5.4,25.8,'#8a7548');
    // A few ground leaf shapes lead from garden to the soil and worm stations.
    for(const [x,z]of [[7.0,20.7],[7.1,24.1],[7.0,29.3],[7.1,31.0]]){disc('trail-markers','#adb68b',x,z,.18,.215);ellipsoid('learning','trail-leaf','#537e4c',x,.23,z,.11,.012,.05,1);}
    // Shade seating stays in gaps beside the woodland stations.
    for(const z of [30.4,34.4]){const x=6.6;benches.push({x,z,bounds:{x0:x-1,z0:z-.39,x1:x+1,z1:z+.29}});
      for(let n=0;n<3;n++)box('seating','timber','#b08757',6,x-1,.49,z-.33+n*.22,x+1,.57,z-.15+n*.22);
      for(const dx of [-.7,.7]){box('seating','legs','#596961',9,x+dx-.045,.04,z-.23,x+dx+.045,.50,z+.28);box('seating','legs','#596961',9,x+dx-.045,.50,z-.37,x+dx+.045,1.08,z-.29);}
      for(let n=0;n<2;n++)box('seating','timber','#b08757',6,x-1,.76+n*.19,z-.39,x+1,.90+n*.19,z-.27);
    }
    // A small two-bed teaching plot is retained near the woodland's upper edge.
    box('garden','paths','#b7a487',4,garden.x0,.035,garden.z0,garden.x1,.068,garden.z1);
    for(let col=0;col<2;col++){const x0=10.45+col*1.7,z0=39.8,w=1.2,d=2.9;beds.push([x0,z0,x0+w,z0+d]);box('garden','soil','#856347',4,x0,.069,z0,x0+w,.19,z0+d);
      for(const x of [x0-.065,x0+w])box('garden','bed-edges','#b28e63',6,x,.07,z0-.065,x+.065,.23,z0+d+.065);
      for(const z of [z0-.065,z0+d])box('garden','bed-edges','#b28e63',6,x0,.07,z,x0+w,.23,z+.065);
      for(let row=0;row<6;row++)for(let c=0;c<2;c++){const seed=col*20+row*2+c;ellipsoid('garden','crops-'+seed%2,seed%2?'#6f9147':'#91aa54',x0+.32+c*.56,.32,z0+.3+row*.46,.14,.15,.16,seed);}}
    const treeConflicts=[],nearTrunkChecks=[];
    for(const [key,b]of batches){if(!b.raw.length)continue;const o=api.pushRuntimeMesh('TD-'+key,'landscape',b.color,1,b.raw,false,false);o.v8Material=b.material;o.hidden=true;o.tdOutdoor=true;o.tdPart=b.part;objects.push(o);meshIds.push(o.id);}
    const enabledParts={pitch:true,seating:true,trees:true,garden:true,learning:true};
    function sync(){for(const o of objects)o.hidden=!(visible&&enabledParts[o.tdPart]);api.refresh?.();}
    installed={title:'TD Ldt Rwanda - separate proposed extension',author:'TD Ldt Rwanda',funding:'HOPE will not finance these additions.',
      status:'Garden football area and woodland learning stations; indicative locations, not an approved set-out.',
      placementNote:'The 40 x 20 m football area is in the rear garden/open area. The forest has separate learning stations and shade seating. The layout is indicative: confirm surveyed boundaries, safe clearances, ground conditions and access on site.',
      plantingNote:'Four illustrative woodland trees are proposed for removal to make two small growing and learning pockets. All other trees stay. Exact tree selection and growing light need checking on site.',
      pitch,pitchCorners:pitch.corners,goals,garden,benches,trees,beds,birdhouses,cropBeds,learningTables,infoSigns,learningStations,stations:learningStations,meshIds,objects,treeConflicts,nearTrunkChecks,
      get visible(){return visible;},setVisible(on){visible=!!on;sync();return visible;},setPart(part,on){if(part in enabledParts){enabledParts[part]=!!on;sync();}},getParts(){return {...enabledParts};},
      refreshVegetation(){root.hopeTDVegetation?.setVisible(visible);api.refresh?.();},getVegetationPreview(){return root.hopeTDVegetation?.getReport?.()||[];},vegetationNote:'Four proposed woodland tree removals create two small pockets. The remaining forest is retained; the original campus view restores every tree.',
      camera:{overview:{yaw:-2.61,el:1.13,dist:145,t:[21,0,40]},plan:{yaw:-Math.PI,el:1.567,dist:145,t:[21,0,40]},pitch:{yaw:-2.55,el:1.05,dist:82,t:[23,0,73]},forest:{yaw:2.68,el:1.06,dist:43,t:[4.5,0,21]},garden:{yaw:-2.4,el:1.1,dist:25,t:[12,0,40]}},bounds:[-16,0,2,44,12,83]};
    root.TD_OUTDOOR_GEOMETRY=installed;return installed;
  }
  root.installTDOutdoorGeometry=installTDOutdoorGeometry;
  if(root.hopePhotoCorrectionScene)installTDOutdoorGeometry(root.hopePhotoCorrectionScene);
})(window);
