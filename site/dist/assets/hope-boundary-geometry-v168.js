/* Owner-selected enlarged and translated outline from the 17 November DXF.
 * It is a visual planning reference, not the surveyed cadastral boundary. */
(function(root){
 'use strict';
 const points=[[-20.37249776,3.13962619],[18.15542415,-1.89646440],[70.07436805,-5.61218244],[64.10223707,27.49391665],[63.13965777,55.64747552],[64.60059997,83.29309899],[62.39524938,97.67275727],[23.82429328,98.00196675],[-12.26141388,97.48105891],[-13.62052020,56.29526056]];
 root.HopeBoundaryGeometry={install(scene){
  const {meshes,lines,pushRuntimeMesh,boxRaw,tube,addTri,kitchenRearFence}=scene,retired=[],created=[];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const oldEntrance=[12.975,.59];
  // Keep the entrance by the existing approach, projecting onto road edge 0-1-2.
  let nearest=null;
  for(let i=0;i<2;i++){
   const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=distance(a,b);
   const t=Math.max(2.5/length,Math.min(1-2.5/length,((oldEntrance[0]-a[0])*dx+(oldEntrance[1]-a[1])*dz)/(length*length)));
   const center=[a[0]+dx*t,a[1]+dz*t],d=distance(center,oldEntrance);
   if(!nearest||d<nearest.d)nearest={i,a,b,length,t,center,d,u:[dx/length,dz/length]};
  }
  const {center,u}=nearest,at=(s)=>[center[0]+u[0]*s,center[1]+u[1]*s];
  const entrance={center:[...center],a:at(-2),b:at(2),clearWidth:4};
  // The bare pole and the blue chain-link end post are distinct in May 0039,
  // 0043 and the reverse view 0071. Their offsets are relative to the gate,
  // so they follow its owner-selected station independently of photo cameras.
  const woodlandEndPost=at(-2.64),woodlandPole=at(-2.80);
  woodlandPole[0]-=u[1]*.22;
  woodlandPole[1]+=u[0]*.22;
  const fenceRuns=[];
  for(let i=0;i<points.length;i++){
   if(i===nearest.i){fenceRuns.push({handle:'BOUNDARY-'+i+'a',start:[...points[i]],end:entrance.a},{handle:'BOUNDARY-'+i+'b',start:entrance.b,end:[...points[(i+1)%10]]});}
   else fenceRuns.push({handle:'BOUNDARY-'+i,start:[...points[i]],end:[...points[(i+1)%10]]});
  }
  // WA0024 looks along the kitchen's rear wall. Restore the original E0B
  // line at the reported setback without changing the newer perimeter.
  const kitchenPassage=kitchenRearFence?{...kitchenRearFence,photo:'wa27_0024'}:null;
  const physicalRuns=kitchenPassage?[...fenceRuns,kitchenPassage]:fenceRuns;
  const oldPerimeter=/^R28-FENCE-(?:POST|WIRE)-(?:BA0|BA1|E0B|E0C|E0D|D14|446|447|52B)-/;
  for(const m of [...meshes,...lines]){
   if(oldPerimeter.test(m.id)||/^V46-STREET-FENCE-/.test(m.id)||/^V36-SITE-KITCHEN-FENCE-/.test(m.id)||/^V18-BOUNDARY-/.test(m.id)||m.id==='V40-PHOTO14-RT01-CHAIN-LINK'||m.id==='fence-lines'){
    m.hidden=true;m.hopeBoundaryRetired=true;retired.push(m.id);
   }
  }
  function mesh(id,raw,color,material=9,cat='landscape'){
   const m=pushRuntimeMesh(id,cat,color,1,raw,false,false);m.v8Material=material;m.hopeBoundaryFence=cat==='landscape'&&!id.startsWith('HOPE-KITCHEN-PASSAGE-FENCE-');created.push(m);return m;
  }
  // A low earth datum joins the existing ground patches under the relocated fence.
  // Existing building, vegetation and road coordinates are preserved.
  let polygon=points.map(p=>[...p]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const area=polygon.reduce((s,p,i)=>s+p[0]*polygon[(i+1)%10][1]-polygon[(i+1)%10][0]*p[1],0);
  if(area<0)polygon.reverse();
  const ids=polygon.map((_,i)=>i),ground=[];
  const tri=(a,b,c)=>addTri(ground,[a[0],-.245,a[1]],[c[0],-.245,c[1]],[b[0],-.245,b[1]],[0,1,0]);
  let guard=0;
  while(ids.length>3&&guard++<100){let clipped=false;
   for(let j=0;j<ids.length;j++){
    const ia=ids[(j+ids.length-1)%ids.length],ib=ids[j],ic=ids[(j+1)%ids.length],a=polygon[ia],b=polygon[ib],c=polygon[ic];
    if(cross(a,b,c)<=1e-9)continue;
    if(ids.some(k=>k!==ia&&k!==ib&&k!==ic&&cross(a,b,polygon[k])>=0&&cross(b,c,polygon[k])>=0&&cross(c,a,polygon[k])>=0))continue;
    tri(a,b,c);ids.splice(j,1);clipped=true;break;
   }if(!clipped)throw Error('Boundary ground triangulation failed');
  }
  if(ids.length===3)tri(...ids.map(i=>polygon[i]));
  mesh('HOPE-BOUNDARY-GROUND',ground,'#d8c7b3',4,'terrain');
  for(const run of physicalRuns){
   const a=run.start,b=run.end,len=distance(a,b),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
   const p=(s,y)=>[a[0]+ux*s,y,a[1]+uz*s],posts=[],wire=[],tension=[];
   const kitchen=run===kitchenPassage;
   const prefix=kitchen?'HOPE-KITCHEN-PASSAGE-FENCE':'HOPE-BOUNDARY-FENCE-'+run.handle;
   const n=Math.max(1,Math.ceil(len/(kitchen?2.40:3)));
   const frontage=/^BOUNDARY-(?:0[ab]|1)$/.test(run.handle);
   // The woodland-side blue posts in May 0039 and 0043 rise above the mesh.
   // Their shoes stay on the accepted road alignment. Only the two near the
   // entrance visibly lean relative to the adjacent concrete pier.
   const woodland=run.handle==='BOUNDARY-0a';
   const leanAt=j=>woodland&&j===n-1?.092:woodland&&j===n-2?.063:0;
   const bayStart=j=>run.handle==='BOUNDARY-0b'&&j===1&&n>1?1.94:len*j/n;
   function wovenPoint(start,end,j,s,y){
    const t=(s-start)/(end-start),lean=leanAt(j)*(1-t)+leanAt(j+1)*t;
    return p(s+lean*(y+.245)/2.275,y);
   }
   for(let j=0;j<=n;j++){
    const q=p(len*j/n,0);
    // The two concrete piers replace steel posts at the clear opening.
    if(distance([q[0],q[2]],entrance.a)<.06||distance([q[0],q[2]],entrance.b)<.06)continue;
    const lean=leanAt(j);
    const top=lean?2.03:1.92;
    const steel=boxRaw(q[0]-.026,kitchen?-.035:-.245,q[2]-.026,q[0]+.026,top,q[2]+.026);
    if(lean)for(let k=0;k<steel.length;k+=6){
     const offset=lean*(steel[k+1]+.245)/(top+.245);
     steel[k]+=ux*offset;steel[k+2]+=uz*offset;
    }
    posts.push(...steel);
   }
   if(run.end===entrance.a){
    const [x,z]=woodlandEndPost;
    posts.push(...boxRaw(x-.024,-.25,z-.024,x+.024,2.04,z+.024));
   }
   const panels=frontage?n:1, height=kitchen?1.57:frontage?1.68:1.72;
   for(let j=0;j<panels;j++){
    const start=frontage?bayStart(j):0,end=frontage?bayStart(j+1):len,span=end-start;
    const point=(s,y)=>wovenPoint(start,end,j,s,y);
    // Read against the visible post height. About ten complete diamonds fit
    // vertically in the clear cloth in 0039. Fit complete links to each bay.
    const width=frontage?span/Math.max(1,Math.round(span/.165)):kitchen?.16:.24;
    const rise=frontage?height/10:width,slope=width/rise;
    const close=woodland&&j>=n-2||run.handle==='BOUNDARY-0b'||run.handle==='BOUNDARY-1'&&j<3;
    const strands=close?[]:wire;
    for(const sign of [-1,1])for(let i=-Math.ceil(height/rise);i<=Math.ceil(span/width)+Math.ceil(height/rise);i++){
     const x=i*width,lower=Math.max(0,sign>0?-x/slope:(x-span)/slope),upper=Math.min(height,sign>0?(span-x)/slope:x/slope);
     if(upper-lower>.012)tube(strands,point(start+x+sign*slope*lower,.08+lower),point(start+x+sign*slope*upper,.08+upper),frontage?.0018:.0023,4);
    }
    if(close){
     const cloth=mesh(prefix+'-BAY-'+j,strands,'#9da19d');
     cloth.hopeFenceBay={start:p(start,0),end:p(end,0),leans:[leanAt(j),leanAt(j+1)],width,rise,rows:10};
    }
    for(const y of kitchen?[.11,.08+height]:frontage?[.11,.91,.08+height]:[.11,.94,1.78])tube(tension,point(start,y),point(end,y),.003,4);
   }
   mesh(prefix+'-POSTS',posts,kitchen?'#317b9a':'#266e9d');
   if(wire.length)mesh(prefix+'-MESH',wire,kitchen?'#8e9d95':frontage?'#9da19d':'#aeb3a7');
   mesh(prefix+'-TENSION',tension,'#9da398');
  }
  const pierSource='V46-STREET-ENTRANCE-CONCRETE-PIERS',pier=meshes.find(m=>m.id===pierSource&&!m.hidden);
  if(!pier)throw Error('Existing pair of concrete entrance piers is missing');
  const pierCenters=[at(-2.18),at(2.18)],piers=[],base=[],bars=[],stays=[];
  const orientedBox=(dest,c,w,d,y0,y1)=>{
   const raw=boxRaw(-w/2,y0,-d/2,w/2,y1,d/2);
   for(let i=0;i<raw.length;i+=6){const x=raw[i],z=raw[i+2],nx=raw[i+3],nz=raw[i+5];raw[i]=c[0]+u[0]*x-u[1]*z;raw[i+2]=c[1]+u[1]*x+u[0]*z;raw[i+3]=u[0]*nx-u[1]*nz;raw[i+5]=u[1]*nx+u[0]*nz;}dest.push(...raw);
  };
  // The soil varies from the road datum to the lower campus underlay.
  // Seat both original piers through it on all faces.
  for(const c of pierCenters){orientedBox(piers,c,.36,.32,-.25,2.04);orientedBox(base,c,.366,.326,-.25,.20);}
  // Reuse the active concrete-pier batch; do not leave an old duplicate pair.
  scene.update(pier,piers);pier.hopeBoundaryFence=true;
  for(const s of [-.10,0,.10]){
   const c=pierCenters[0];tube(bars,[c[0]+u[0]*s,2.04,c[1]+u[1]*s],[c[0]+u[0]*s,2.23,c[1]+u[1]*s],.008,4);
  }
  for(const across of [-.10,.10])for(const depth of [-.085,.085]){
   const [x,z]=pierCenters[1],px=x+u[0]*across-u[1]*depth,pz=z+u[1]*across+u[0]*depth;
   tube(bars,[px,2.04,pz],[px,2.20,pz],.008,4);
  }
  for(const sign of [-1,1])tube(stays,[...at(sign*4.1).slice(0,1),1.50,at(sign*4.1)[1]],[at(sign*4.95)[0],.02,at(sign*4.95)[1]],.022,4);
  mesh('HOPE-BOUNDARY-FENCE-PIER-BASES',base,'#88887b',2);
  mesh('HOPE-BOUNDARY-FENCE-PIER-REBAR',bars,'#6e6558');
  mesh('HOPE-BOUNDARY-FENCE-ENTRANCE-STAYS',stays,'#266e9d');
  const [px,pz]=woodlandPole,poleRadius=.095,tipRadius=.070,poleBase=-.25,poleTop=6.75,pole=[];
  const rim=(angle,y,r)=>[px+r*Math.cos(angle),y,pz+r*Math.sin(angle)];
  const taper=(poleRadius-tipRadius)/(poleTop-poleBase);
  for(let j=0;j<10;j++){
   const a=j*Math.PI/5,b=(j+1)*Math.PI/5,m=(a+b)/2;
   const foot=rim(a,poleBase,poleRadius),nextFoot=rim(b,poleBase,poleRadius);
   const tip=rim(a,poleTop,tipRadius),nextTip=rim(b,poleTop,tipRadius);
   const normal=[Math.cos(m),taper,Math.sin(m)].map(n=>n/Math.hypot(1,taper));
   addTri(pole,foot,tip,nextTip,normal);
   addTri(pole,foot,nextTip,nextFoot,normal);
   addTri(pole,[px,poleTop,pz],nextTip,tip,[0,1,0]);
  }
  mesh('HOPE-BOUNDARY-ENTRANCE-TIMBER-POLE',pole,'#b59160',6);
  // Relocate all open/closed gate assemblies with the reused concrete piers.
  // Door controls retain their existing state and toggle the same mesh objects.
  const oldLeft=[10.975,.7293],oldRight=[14.975,.457754],oldCenter=[12.975,(.7293+.457754)/2];
  const turn=Math.atan2(u[1],u[0])-Math.atan2(oldRight[1]-oldLeft[1],oldRight[0]-oldLeft[0]),co=Math.cos(turn),si=Math.sin(turn),gateMeshes=[];
  for(const gate of meshes.filter(m=>m.v48EntranceGate&&m.raw?.length)){
   const raw=Array.from(gate.raw);
   for(let i=0;i<raw.length;i+=6){const x=raw[i]-oldCenter[0],z=raw[i+2]-oldCenter[1],nx=raw[i+3],nz=raw[i+5];raw[i]=center[0]+co*x-si*z;raw[i+2]=center[1]+si*x+co*z;raw[i+3]=co*nx-si*nz;raw[i+5]=si*nx+co*nz;}
   scene.update(gate,raw);gateMeshes.push(gate.id);
  }
  const report={points:points.map(p=>[...p]),fenceRuns,entrance,piers:{source:pierSource,reused:2,width:.36,depth:.32,height:2.04,centers:pierCenters},retired,gateMeshes,scale:1.943729766,schematic:true,upi:'5/03/10/01/774',officialUrl:'https://landinformation.lands.rw/',source:'Owner-adjusted DXF, 17 November 2026',status:'Enlarged planning outline; not the surveyed cadastral boundary.'};
  report.entrance.landmarks={sources:['p_0515_0039','p_0515_0043','p_0515_0071'],meshEndPost:woodlandEndPost,timberPole:{center:woodlandPole,baseRadius:poleRadius,tipRadius,height:poleTop-poleBase,estimated:true}};
  report.kitchenPassage=kitchenPassage;
  const copy=v=>JSON.parse(JSON.stringify(v));
  const beforeFences=scene.r28.fences;
  scene.r28.fences=()=>[...beforeFences().filter(r=>['224','225'].includes(r.handle)),...copy(physicalRuns)];
  const entities=scene.entities;
  if(entities.boundary)Object.assign(entities.boundary,{pos:[center[0],1.2,center[1]],desc:'Fence follows the owner-adjusted planning outline. The two photo-informed concrete entrance piers are reused at the relocated open entrance. Outline and fence set-out are illustrative, not surveyed.'});
  function blocked(x,z){
   if(Math.hypot(x-px,z-pz)<poleRadius+.22)return true;
   for(const run of physicalRuns){const a=run.start,b=run.end,dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.23)return true;}return false;
  }
  return {get:()=>copy(report),blocked,referenceMesh:created.find(m=>m.hopeBoundaryFence),projectPoint:scene.projectPoint};
 }};
})(typeof window!=='undefined'?window:globalThis);
