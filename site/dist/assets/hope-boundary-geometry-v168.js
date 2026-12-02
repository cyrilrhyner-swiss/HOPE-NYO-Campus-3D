/* Owner-selected enlarged and translated outline from the 17 November DXF.
 * It is a visual planning reference, not the surveyed cadastral boundary. */
(function(root){
 'use strict';
 const points=[[-20.37249776,3.13962619],[18.15542415,-1.89646440],[70.07436805,-5.61218244],[64.10223707,27.49391665],[63.13965777,55.64747552],[64.60059997,83.29309899],[62.39524938,97.67275727],[23.82429328,98.00196675],[-12.26141388,97.48105891],[-13.62052020,56.29526056]];
 const entrancePhotoEstimates={
  clearWidth:3.5,pierToBlockB:7,pierToBlockBRange:[6,8],
  sources:['p_0515_0039','p_0515_0043','p_0515_0071']
 };
 root.HopeBoundaryGeometry={entranceClearWidth:entrancePhotoEstimates.clearWidth,install(scene){
  const {meshes,lines,pushRuntimeMesh,boxRaw,tube,addTri,kitchenRearFence}=scene,retired=[],created=[];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const oldEntrance=[12.975,.59],halfOpening=entrancePhotoEstimates.clearWidth/2;
  const pierWidth=.36,pierDepth=.32,pierHeight=2.04;
  // Keep the entrance by the existing approach, projecting onto road edge 0-1-2.
  let nearest=null;
  for(let i=0;i<2;i++){
   const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=distance(a,b);
   const t=Math.max(2.5/length,Math.min(1-2.5/length,((oldEntrance[0]-a[0])*dx+(oldEntrance[1]-a[1])*dz)/(length*length)));
   const center=[a[0]+dx*t,a[1]+dz*t],d=distance(center,oldEntrance);
   if(!nearest||d<nearest.d)nearest={i,a,b,length,t,center,d,u:[dx/length,dz/length]};
  }
  const {center,u}=nearest,at=(s)=>[center[0]+u[0]*s,center[1]+u[1]*s];
  const entrance={center:[...center],a:at(-halfOpening),b:at(halfOpening),
   clearWidth:entrancePhotoEstimates.clearWidth,photoEstimates:entrancePhotoEstimates};
  // The concrete faces, hinges and timber pole share the chosen fence axis.
  const woodlandEndPost=at(-halfOpening-.64),woodlandPole=at(-halfOpening-.80);
  const fenceConnections={
   woodland:at(-halfOpening-pierWidth),classroom:at(halfOpening+pierWidth)
  };
  const fenceRuns=[];
  for(let i=0;i<points.length;i++){
   if(i===nearest.i){fenceRuns.push({handle:'BOUNDARY-'+i+'a',start:[...points[i]],end:entrance.a},{handle:'BOUNDARY-'+i+'b',start:entrance.b,end:[...points[(i+1)%10]]});}
   else fenceRuns.push({handle:'BOUNDARY-'+i,start:[...points[i]],end:[...points[(i+1)%10]]});
  }
  // WA0024 looks along the kitchen's rear wall. Restore the original E0B
  // line at the reported setback without changing the newer perimeter.
  const kitchenPassage=kitchenRearFence?{...kitchenRearFence,photo:'wa27_0024'}:null;
  const physicalRuns=kitchenPassage?[...fenceRuns,kitchenPassage]:fenceRuns;
  const gardenRuns=scene.r28.fences().filter(run=>run.handle==='224'||run.handle==='225');
  const walkingRuns=[...gardenRuns,...physicalRuns];
  const oldPerimeter=/^R28-FENCE-(?:POST|WIRE)-(?:BA0|BA1|E0B|E0C|E0D|D14|446|447|52B)-/;
  for(const m of [...meshes,...lines]){
   if(oldPerimeter.test(m.id)||/^V46-STREET-FENCE-/.test(m.id)||/^V36-SITE-KITCHEN-FENCE-/.test(m.id)||/^V18-BOUNDARY-/.test(m.id)||m.id==='V40-PHOTO14-RT01-CHAIN-LINK'||m.id==='fence-lines'){
    m.hidden=true;m.hopeBoundaryRetired=true;retired.push(m.id);
   }
  }
  function mesh(id,raw,color,material=9,cat='landscape'){
   const m=pushRuntimeMesh(id,cat,color,1,raw,false,false);m.v8Material=material;m.hopeBoundaryFence=cat==='landscape'&&!id.startsWith('HOPE-KITCHEN-PASSAGE-FENCE-');created.push(m);return m;
  }
  function weave(raw,point,start,end,bottom,height,width,rise,thickness){
   const span=end-start,slope=width/rise,overhang=Math.ceil(height/rise);
   for(const sign of [-1,1])for(let i=-overhang;i<=Math.ceil(span/width)+overhang;i++){
    const x=i*width;
    const lower=Math.max(0,sign>0?-x/slope:(x-span)/slope),upper=Math.min(height,sign>0?(span-x)/slope:x/slope);
    if(upper-lower>.012)tube(raw,point(start+x+sign*slope*lower,bottom+lower),point(start+x+sign*slope*upper,bottom+upper),thickness,4);
   }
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
   const regularCount=Math.max(1,Math.ceil(len/(kitchen?2.40:3)));
   const openingAtStart=a===entrance.b,openingAtEnd=b===entrance.a;
   const frontage=openingAtStart||openingAtEnd||run.handle==='BOUNDARY-1';
   const woodland=openingAtEnd;
   let stations=Array.from({length:regularCount+1},(_,j)=>len*j/regularCount);
   if(woodland){
    // Both WA0039 and WA0043 place the next blue post 5.3 m beyond the
    // inner pier face when rectified to the pair of piers. WA0043 also
    // shows two farther posts. Those distances are photo estimates.
    const fromOpening=[18,12.6,5.3,.64,0];
    stations=stations.filter(s=>s<len-fromOpening[0]-1)
     .concat(fromOpening.map(offset=>len-offset));
   }
   const n=stations.length-1;
   // The near woodland end post is upright. The next posts lean toward
   // the opening, as seen against the adjacent pier in the two road views.
   const woodlandLeansFromPier=[0,0,.12,.14,.24];
   const leanAt=j=>woodland?(woodlandLeansFromPier[n-j]??0):0;
   if(openingAtStart){
    const [x,,z]=p(n>1?stations[1]:len,0);
    fenceConnections.classroomPost=[x,z];
   }
   function wovenPoint(start,end,j,s,y){
    const t=(s-start)/(end-start),lean=leanAt(j)*(1-t)+leanAt(j+1)*t;
    return p(s+lean*(y+.245)/2.275,y);
   }
   for(let j=0;j<=n;j++){
    const q=p(stations[j],0);
    // The two concrete piers replace steel posts at the clear opening.
    if(distance([q[0],q[2]],entrance.a)<.06||distance([q[0],q[2]],entrance.b)<.06)continue;
    const lean=leanAt(j),endPost=woodland&&j===n-1;
    const top=endPost?2.04:lean||openingAtStart&&j===1?2.03:1.92,halfWidth=endPost?.024:.026;
    const steel=boxRaw(q[0]-halfWidth,kitchen?-.035:endPost?-.25:-.245,q[2]-halfWidth,q[0]+halfWidth,top,q[2]+halfWidth);
    if(lean)for(let k=0;k<steel.length;k+=6){
     const offset=lean*(steel[k+1]+.245)/(top+.245);
     steel[k]+=ux*offset;steel[k+2]+=uz*offset;
    }
    posts.push(...steel);
   }
   const panels=frontage?n:1, height=kitchen?1.57:frontage?1.68:1.72;
   for(let j=0;j<panels;j++){
    const start=openingAtStart&&j===0?pierWidth-.004:frontage?stations[j]:0;
    const end=openingAtEnd&&j===n-1?len-pierWidth+.004:frontage?stations[j+1]:len;
    const span=end-start;
    const point=(s,y)=>wovenPoint(start,end,j,s,y);
    // Read against the visible post height. About ten complete diamonds fit
    // vertically in the clear cloth in 0039. Fit complete links to each bay.
    const width=frontage?span/Math.max(1,Math.round(span/.165)):kitchen?.16:.24;
    const rise=frontage?height/10:width;
    const close=woodland&&j>=n-2||openingAtStart||run.handle==='BOUNDARY-1'&&j<3;
    const strands=close?[]:wire;
    weave(strands,point,start,end,.08,height,width,rise,frontage?.0018:.0023);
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
  // The October garden overview resolves diamond mesh next to the opening.
  // Reuse the stations of the original blue posts and their tension wires.
  const gardenPanels=[];
  for(const run of gardenRuns){
   const [a,b]=[run.start,run.end],len=distance(a,b),count=Math.ceil(len/3),bay=len/count;
   const point=(s,y)=>[a[0]+(b[0]-a[0])*s/len,y,a[1]+(b[1]-a[1])*s/len];
   const visibleBays=Math.min(2,count),first=run.handle==='224'?count-visibleBays:0;
   const raw=[],width=bay/Math.max(1,Math.round(bay/.16));
   for(let i=first;i<first+visibleBays;i++)weave(raw,point,i*bay,(i+1)*bay,.045,1.135,width,.15,.002);
   const id='HOPE-GARDEN-FENCE-'+run.handle+'-MESH';
   mesh(id,raw,'#949b92');
   gardenPanels.push(id);
  }
  const pierSource='V46-STREET-ENTRANCE-CONCRETE-PIERS',pier=meshes.find(m=>m.id===pierSource&&!m.hidden);
  if(!pier)throw Error('Existing pair of concrete entrance piers is missing');
  const pierOffset=halfOpening+pierWidth/2;
  const pierCenters=[at(-pierOffset),at(pierOffset)],piers=[],base=[],bars=[],stays=[];
  const [bX,bZ]=scene.blockBNearCorner;
  entrance.modelPierToBlockB=distance(entrance.b,[bX,bZ]);
  const orientedBox=(dest,c,w,d,y0,y1)=>{
   const raw=boxRaw(-w/2,y0,-d/2,w/2,y1,d/2);
   for(let i=0;i<raw.length;i+=6){const x=raw[i],z=raw[i+2],nx=raw[i+3],nz=raw[i+5];raw[i]=c[0]+u[0]*x-u[1]*z;raw[i+2]=c[1]+u[1]*x+u[0]*z;raw[i+3]=u[0]*nx-u[1]*nz;raw[i+5]=u[1]*nx+u[0]*nz;}dest.push(...raw);
  };
  // The soil varies from the road datum to the lower campus underlay.
  // Seat both original piers through it on all faces.
  for(const c of pierCenters){
   orientedBox(piers,c,pierWidth,pierDepth,-.25,pierHeight);
   orientedBox(base,c,pierWidth+.006,pierDepth+.006,-.25,.20);
  }
  const straps=[],hinges=[];
  for(const [side,connection] of [[-1,'woodland'],[1,'classroom']]){
   orientedBox(straps,fenceConnections[connection],.020,.060,.08,1.76);
   const [x,z]=at(side*halfOpening);
   for(const y of [.32,1.64]){
    orientedBox(hinges,at(side*(halfOpening+.008)),.084,.063,y-.034,y+.034);
    tube(hinges,[x,y-.043,z],[x,y+.043,z],.049,8);
   }
  }
  mesh('HOPE-BOUNDARY-FENCE-PIER-STRAPS',straps,'#626e63');
  mesh('HOPE-BOUNDARY-ENTRANCE-GATE-HINGES',hinges,'#32698a',9,'existing');
  // Reuse the active concrete-pier batch; do not leave an old duplicate pair.
  scene.update(pier,piers);pier.hopeBoundaryFence=true;
  // WA0039 and WA0043 resolve a tall left tip, shorter middle tip and
  // two tips at the right of the woodland cap. The reverse view WA0071
  // separates front and back. Their depths and exposed lengths are estimates.
  const rod=(pier,across,depth,length)=>{
   const c=pierCenters[pier],x=c[0]+u[0]*across-u[1]*depth,z=c[1]+u[1]*across+u[0]*depth;
   tube(bars,[x,2.04,z],[x,2.04+length,z],.008,4);
  };
  for(const [across,depth,length] of [[-.105,.072,.19],[0,-.073,.12],[.104,-.073,.14],[.107,.075,.15]])
   rod(0,across,depth,length);
  for(const across of [-.10,.10])for(const depth of [-.085,.085])rod(1,across,depth,.16);
  // The woodland end span is visible from post to soil in the road photos.
  // Its wire has no blue diagonal leg. The classroom-side stay is retained.
  const stayHead=at(halfOpening+2.1),stayFoot=at(halfOpening+2.95);
  tube(stays,[stayHead[0],1.50,stayHead[1]],[stayFoot[0],.02,stayFoot[1]],.022,4);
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
  const report={points:points.map(p=>[...p]),fenceRuns,entrance,piers:{source:pierSource,reused:2,width:pierWidth,depth:pierDepth,height:pierHeight,centers:pierCenters},retired,gateMeshes,scale:1.943729766,schematic:true,upi:'5/03/10/01/774',officialUrl:'https://landinformation.lands.rw/',source:'Owner-adjusted DXF, 17 November 2026',status:'Enlarged planning outline; not the surveyed cadastral boundary.'};
  report.entrance.fenceConnections=fenceConnections;
  report.entrance.landmarks={sources:['p_0515_0039','p_0515_0043','p_0515_0071'],meshEndPost:woodlandEndPost,timberPole:{center:woodlandPole,baseRadius:poleRadius,tipRadius,height:poleTop-poleBase,estimated:true}};
  report.kitchenPassage=kitchenPassage;
  const copy=v=>JSON.parse(JSON.stringify(v));
  report.gardenPassage={sources:['oct26_garden','wa27_0031'],runs:gardenRuns,panels:gardenPanels};
  scene.r28.fences=()=>copy(walkingRuns);
  const entities=scene.entities;
  if(entities.boundary)Object.assign(entities.boundary,{pos:[center[0],1.2,center[1]],desc:'Fence follows the owner-adjusted planning outline. The two photo-informed concrete entrance piers are reused at the relocated open entrance. Outline and fence set-out are illustrative, not surveyed.'});
  function blocked(x,z,feet=0){
   if(feet>=1.9)return false;
   if(Math.hypot(x-px,z-pz)<poleRadius+.22)return true;
   for(const [cx,cz] of pierCenters){
    const dx=x-cx,dz=z-cz;
    const across=Math.max(0,Math.abs(dx*u[0]+dz*u[1])-pierWidth/2);
    const depth=Math.max(0,Math.abs(dz*u[0]-dx*u[1])-pierDepth/2);
    if(Math.hypot(across,depth)<.22)return true;
   }
   const runs=feet<1.25?walkingRuns:physicalRuns;
   for(const {start:a,end:b} of runs){
    const dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.23)return true;
   }
   return false;
  }
  return {get:()=>copy(report),blocked,referenceMesh:created.find(m=>m.hopeBoundaryFence),projectPoint:scene.projectPoint};
 }};
})(typeof window!=='undefined'?window:globalThis);
