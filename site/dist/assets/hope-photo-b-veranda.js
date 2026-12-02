/* The May views of Block B show open red steel frames beneath the veranda
   and a dish mounted across the mint band on the garden end wall. */
(function(root){
 'use strict';
 function install(api){
  if(root.hopePhotoBVeranda)return root.hopePhotoBVeranda;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad||!api.boxRaw||!api.v17TubeRaw)return;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const roof=find('EX-Bveranda_roof'),slab=find('EX-Bveranda_floor'),wall=find('EX-Bwall');
  const band=find('V16-B-END-WALL-MINT-CROSS-FRAMES');
  const oldSteel=['EX-B-V23-CANOPY-TRANSVERSE-FRAMING','EX-B-V25-CANOPY-DIAGONAL-BRACKETS',...[0,1,2].map(i=>'EX-B-V9-EXPOSED-PURLIN-'+i)].map(find);
  const oldDish=['V49-B-SATELLITE-DISH','V49-B-SATELLITE-BRACKET'].map(find);
  const posts=api.meshes.filter(o=>!o.hidden&&o.id.startsWith('V9-B-THIN-VERANDA-POST-'));
  if(!roof||!slab||!wall||!band||oldSteel.some(o=>!o)||oldDish.some(o=>!o)||posts.length!==6)return;
  function bounds(mesh){
   const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],r=mesh.raw;
   for(let i=0;i<r.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],r[i+k]);b[k+3]=Math.max(b[k+3],r[i+k]);}
   return b;
  }
  const soffit=find('EX-B-V9-CORRUGATED-VERANDA-SOFFIT');if(!soffit)return;
  const sheet=bounds(soffit),floor=bounds(slab),walls=bounds(wall),endZ=walls[5],outer=sheet[0],inner=walls[0];
  const underside=x=>sheet[1]+(sheet[4]-sheet[1])*(x-sheet[0])/(sheet[3]-sheet[0]);
  // Use the existing end-wall band itself to register the reflector vertically.
  const beamLevels=new Set(),r=band.raw;
  for(let i=0;i+17<r.length;i+=18){
   if(Math.min(r[i+2],r[i+8],r[i+14])<=endZ)continue;
   if(Math.max(r[i],r[i+6],r[i+12])-Math.min(r[i],r[i+6],r[i+12])<4)continue;
   for(const j of [1,7,13])beamLevels.add(r[i+j]);
  }
  if(beamLevels.size!==2)return;
  const bandCenter=[...beamLevels].reduce((a,b)=>a+b)/2;
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
  const unit=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const quad=(raw,a,b,c,d,n)=>api.addQuad(raw,a,b,c,d,n);
  const created=[],frames=[];
  function mesh(id,raw,color,roof,material=9){
   const o=api.pushRuntimeMesh('EX-B-PHOTO-'+id,'existing',color,1,raw,roof,false);
   o.v8Material=material;o.v14Building='B';created.push(o.id);return o;
  }
  function bar(raw,a,b,width,height){
   const axis=unit(sub(b,a));
   const side=unit(cross(axis,Math.abs(axis[1])>.96?[1,0,0]:[0,1,0])),up=cross(axis,side);
   const offsets=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,h])=>add(mul(side,s*width/2),mul(up,h*height/2)));
   const p=offsets.map(v=>add(a,v)),q=offsets.map(v=>add(b,v));
   quad(raw,p[3],p[2],p[1],p[0],mul(axis,-1));quad(raw,...q,axis);
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(raw,p[i],p[j],q[j],q[i],unit(add(offsets[i],offsets[j])));}
  }
  const steel=[],supports=[];
  const railDepth=.052,rafterDepth=.06;
  const upper=x=>underside(x)-railDepth-rafterDepth/2+.002;
  const runs=[];
  // Longitudinal rails carry the sheets across the six frames, including
  // the outermost bay that previously ended before the garden-side fascia.
  for(const x of [outer+.075,(outer+inner)/2,inner-.08]){
   const a=[x,underside(x)-railDepth/2,sheet[2]+.018],b=[a[0],a[1],sheet[5]-.018];
   bar(steel,a,b,.045,railDepth);runs.push([a,b]);
  }
  for(const post of posts){
   const box=bounds(post),x=(box[0]+box[3])/2,z=(box[2]+box[5])/2;
   // WA0056 and WA0084 show the lower chord tapering out at the
   // veranda post, two short vertical webs and a bearing at the wall.
   const wallX=inner+.016,lower=u=>upper(x)-.018+(u-x)/(wallX-x)*(upper(wallX)-.34-(upper(x)-.018));
   const end=[outer+.025,upper(outer+.025),z],atWall=[wallX,upper(wallX),z],atPost=[x,lower(x),z],lowWall=[wallX,lower(wallX),z];
   bar(steel,end,atWall,.05,rafterDepth);bar(steel,atPost,lowWall,.044,.042);
   const webX=[x+(wallX-x)*.40,x+(wallX-x)*.73,wallX-.015];
   for(const u of webX)bar(steel,[u,lower(u),z],[u,upper(u),z],.030,.034);
   const bearing=api.boxRaw(inner-.006,lower(inner)-.042,z-.065,inner+.018,upper(inner)+.024,z+.065);
   steel.push(...bearing);
   const foot=floor[4],top=lower(x)-.021+.004,w=box[3]-box[0];
   supports.push(...api.boxRaw(x-w/2,foot,z-w/2,x+w/2,top,z+w/2));
   frames.push({x,z,foot,top,end,atWall,atPost,lowWall,webX,source:post.id});
  }
  // The undulating metal finish already exists in both renderers. Give
  // its grey lower face the actual roof normal in all ordinary views.
  const lowSkin=Array.from(soffit.raw),undersideNormal=unit([(sheet[4]-sheet[1])/(sheet[3]-sheet[0]),-1,0]);
  for(let i=0;i<lowSkin.length;i+=6){lowSkin[i+3]=undersideNormal[0];lowSkin[i+4]=undersideNormal[1];lowSkin[i+5]=0;}
  mesh('VERANDA-SHEET-UNDERSIDE',lowSkin,'#b8bab4',true,3);
  mesh('VERANDA-TRUSSES-AND-RAILS',steel,'#6a3d39',true);
  mesh('VERANDAPOST-SLIM-STEEL',supports,'#31564b',false);

  // The near-frontal WA0059 image gives the width against the known wall span.
  // WA0068 and WA0084 show the oblique bowl and the single projecting feed arm.
  const width=(walls[3]-walls[0])*.111,height=width*1.08;
  const center=[walls[0]+(walls[3]-walls[0])*.082,bandCenter,endZ+.31];
  const yaw=-18*Math.PI/180,tilt=17*Math.PI/180,depth=.058;
  const normal=[Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)];
  const right=[Math.cos(yaw),0,-Math.sin(yaw)],up=cross(normal,right);
  const point=(u,v,w=0)=>add(center,add(mul(right,u),add(mul(up,v),mul(normal,w))));
  const bowlDepth=(u,v)=>depth*((2*u/width)**2+(2*v/height)**2);
  const face=(u,v,lift=0)=>point(u,v,bowlDepth(u,v)+lift);
  const bowl=[],rim=[],arms=[],cable=[],stamp=[],lettering=[],fasteners=[];
  const nseg=32;
  function vertex(raw,r,t,back){
   const u=r*width/2*Math.cos(t),v=r*height/2*Math.sin(t);
   const n=unit(add(normal,add(mul(right,-8*depth*u/width**2),mul(up,-8*depth*v/height**2))));
   raw.push(...face(u,v,back?-.008:0),...mul(n,back?-1:1));
  }
  for(let j=0;j<nseg;j++){
   const a=j*2*Math.PI/nseg,b=(j+1)*2*Math.PI/nseg;
   for(const back of [false,true]){
    for(let k=0;k<3;k++){
     const u=k/3,v=(k+1)/3;
     const triangles=k===0?[[[0,a],[v,a],[v,b]]]:[[[u,a],[v,a],[v,b]],[[u,a],[v,b],[u,b]]];
     for(const tri of triangles)for(const [rr,t] of (back?tri.reverse():tri))vertex(bowl,rr,t,back);
    }
   }
   rim.push(face(width/2*Math.cos(a),height/2*Math.sin(a),-.003));
  }
  rim.push(rim[0]);arms.push(...api.v17TubeRaw(rim,.006,5));
  // Wall plate, stand-off bracket, feed arm and small LNB. All offsets and
  // orientation are inferred; the photo shows the arm starting at the low lip.
  const plateX=center[0],plateY=bandCenter-.29;
  arms.push(...api.boxRaw(plateX-.047,plateY-.14,endZ+.005,plateX+.047,plateY+.105,endZ+.030));
  const anchor=[plateX,plateY-.09,endZ+.029],neck=point(0,-.10,-.095);
  bar(arms,anchor,neck,.035,.042);bar(arms,[plateX,plateY+.08,endZ+.029],neck,.029,.034);
  const stem=face(0,-height/2),feed=point(.105,-.16,.43);
  bar(arms,stem,feed,.027,.027);
  arms.push(...api.v17TubeRaw([feed,add(feed,mul(normal,-.07))],.034,10));
  const apex=point(.035,-height*.32,.23);
  cable.push(...api.v17TubeRaw([add(feed,mul(right,.015)),apex,face(.035,-height*.49,.012),point(.01,-height*.55,-.06),add(neck,[.04,-.015,0]),[plateX+.042,plateY+.03,endZ+.033]],.004,5));
  for(const [u,v] of [[-.085,-.04],[.085,-.04],[0,-.25]]){
   const base=face(u,v,.001);fasteners.push(...api.v17TubeRaw([base,add(base,mul(normal,.009))],.008,6));
  }
  // The small dark maker's plate is printed directly on the reflector. Its
  // letters follow the dish surface and require no additional image download.
  const badgeW=width*.62,badgeH=height*.145,badgeY=height*.13;
  const onBadge=(x,y,h)=>face((.5-x)*badgeW,(.5-y)*badgeH+badgeY,h);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
   const a=i/8,b=(i+1)/8,c=j/2,d=(j+1)/2;
   quad(stamp,onBadge(a,c,.0015),onBadge(b,c,.0015),onBadge(b,d,.0015),onBadge(a,d,.0015),normal);
  }
  const glyphs=[
   [[[.88,.12],[.32,.12],[.13,.33],[.13,.73],[.32,.89],[.88,.89]]],
   [[[.08,.90],[.45,.10],[.60,.10],[.94,.90]],[[.24,.60],[.79,.60]]],
   [[[.12,.90],[.12,.10],[.85,.90],[.85,.10]]],
   [[[.08,.90],[.45,.10],[.60,.10],[.94,.90]],[[.24,.60],[.79,.60]]],
   [[[.13,.10],[.13,.90],[.90,.90]]],
   [[[.16,.50],[.84,.50]],[[.50,.15],[.50,.84]]]
  ];
  glyphs.forEach((paths,i)=>{
   for(const path of paths)for(let j=1;j<path.length;j++){
    const map=([x,y])=>[(.045+(i+x+.10*(.5-y))*.152)*badgeW,(.14+y*.72)*badgeH];
    const a=map(path[j-1]),b=map(path[j]),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    const half=badgeH*.062,nx=-dy/len*half,ny=dx/len*half;
    const corner=(p,sign,cap)=>onBadge((p[0]+nx*sign+dx/len*cap)/badgeW,(p[1]+ny*sign+dy/len*cap)/badgeH,.003);
    quad(lettering,corner(a,-1,-half*.45),corner(b,-1,half*.45),corner(b,1,half*.45),corner(a,1,-half*.45),normal);
   }
  });
  mesh('DISH-REFLECTOR',bowl,'#c8c8c1',false);mesh('DISH-SUPPORT-AND-FEED',arms,'#837f70',false);
  mesh('DISH-LEAD-AND-FIXINGS',cable.concat(fasteners),'#554e42',false);
  mesh('DISH-PRINT',stamp,'#252724',false,0);mesh('DISH-LETTERING',lettering,'#e3e4de',false,0);
  const retired=[soffit,...posts,...oldSteel,...oldDish];for(const o of retired)o.hidden=true;
  const report={created,retired:retired.map(o=>o.id),frames,runs,dish:{center,width,height,normal,bandCenter,feed},sources:['p_0515_0056','p_0520_0059','p_0520_0068','p_0520_0081','p_0520_0082','p_0520_0084']};
  root.hopePhotoBVeranda=report;api.refresh?.();return report;
 }
 root.HopePhotoBVeranda={install};if(root.hopePhotoCorrectionScene)install(root.hopePhotoCorrectionScene);
})(window);
