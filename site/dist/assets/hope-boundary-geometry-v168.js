/* Visual planning outline based on the enlarged and translated 17 November DXF.
 * The street edge is adjusted separately from the physical fence. */
(function(root){
 'use strict';
 const points=[[-20.37249776,3.13962619],[18.15542415,-1.89646440],[70.07436805,-5.61218244],[64.10223707,27.49391665],[63.13965777,55.64747552],[64.60059997,83.29309899],[62.39524938,97.67275727],[23.82429328,98.00196675],[-12.26141388,97.48105891],[-13.62052020,56.29526056]];
 // Bring the street frontage of the visual overlay inward and align 0–2.
 const [west,middle,east]=points;
 const westDepth=6.60,eastDepth=-5.27;
 const fraction=(middle[0]-west[0])/(east[0]-west[0]);
 const referencePoints=[
  [west[0],westDepth],[middle[0],westDepth+(eastDepth-westDepth)*fraction],
  [east[0],eastDepth],...points.slice(3)
 ];
 const entrancePhotoEstimates={
  clearWidth:3.5,pierToBlockB:7,pierToBlockBRange:[6,8],
  sources:['p_0515_0039','p_0515_0043','p_0515_0071']
 };
 root.HopeBoundaryGeometry={entranceClearWidth:entrancePhotoEstimates.clearWidth,install(scene){
  const {meshes,lines,pushRuntimeMesh,boxRaw,tube,addTri,kitchenRearFence}=scene,retired=[],created=[];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  // The marked aerial view gives the physical fence alignment. Adjust the
  // western sweep while retaining both tie-ins and the entrance/RT01 axis.
  const westStart=[-19.34,11.05];
  const westFront=[westStart,[-14.5,9.52],[-8.15,7.51],[-2.25,5.71],[8.65,3.98]];
  const nearTank=[19.0,1.72],behindTank=[25.50,.68],endOfTankRun=[31.0,-.60];
  const eastFront=[[38,-1.34],[50.8,-3.21],[60.1,-3.63],[67.5,-3.34]];
  const eastSide=[[67.5,-.75],[66.35,6.8],[66.10,15.6],[65.10,21.4],points[3]];
  const gateAxisStart=westFront.at(-1),gateAxisLength=distance(gateAxisStart,nearTank);
  const u=nearTank.map((value,i)=>(value-gateAxisStart[i])/gateAxisLength);
  const center=gateAxisStart.map((value,i)=>value+4.22*u[i]);
  const at=s=>center.map((value,i)=>value+s*u[i]);
  const halfOpening=entrancePhotoEstimates.clearWidth/2;
  const pierWidth=.36,pierDepth=.32,pierHeight=2.04;
  const entrance={center,a:at(-halfOpening),b:at(halfOpening),
   clearWidth:entrancePhotoEstimates.clearWidth,photoEstimates:entrancePhotoEstimates};
  const woodlandEndPost=at(-halfOpening-.64),woodlandPole=at(-halfOpening-.80);
  const fenceConnections={
   woodland:at(-halfOpening-pierWidth),classroom:at(halfOpening+pierWidth)
  };
  const firstPost=at(3.42);
  const rt01Frontage={points:[fenceConnections.classroom,firstPost,nearTank,behindTank,endOfTankRun],
   estimated:true,sources:['owner-overhead-2026-11-29','oct26_b_tank','p_0515_0039','p_0515_0043','p_0515_0058']};
  fenceConnections.classroomPost=firstPost;
  const frontageHandles=['BOUNDARY-0b','BOUNDARY-RT01-POSTS','BOUNDARY-RT01-TANK','BOUNDARY-RT01-RETURN'];
  const runsAlong=(vertices,handles)=>vertices.slice(0,-1).map((start,i)=>({handle:handles[i],start,end:vertices[i+1]}));
  const rt01Runs=runsAlong(rt01Frontage.points,frontageHandles);
  const westRuns=runsAlong([...westFront,entrance.a],['BOUNDARY-W1','BOUNDARY-W2','BOUNDARY-W3','BOUNDARY-W4','BOUNDARY-0a']);
  const eastRuns=runsAlong([endOfTankRun,...eastFront,...eastSide],
   ['BOUNDARY-1','BOUNDARY-E1','BOUNDARY-E2','BOUNDARY-E3','BOUNDARY-2','BOUNDARY-E4','BOUNDARY-E5','BOUNDARY-E6','BOUNDARY-E7']);
  const fenceRuns=[...westRuns,...rt01Runs,...eastRuns];
  for(let i=3;i<points.length;i++)fenceRuns.push({
   handle:'BOUNDARY-'+i,start:points[i],end:i===points.length-1?westStart:points[i+1]
  });
  // WA0024 looks along the kitchen's rear wall. Restore the original E0B
  // line at the reported setback without changing the newer perimeter.
  const kitchenPassage=kitchenRearFence?{...kitchenRearFence,photo:'wa27_0024'}:null;
  const physicalRuns=kitchenPassage?[...fenceRuns,kitchenPassage]:fenceRuns;
  const gardenRuns=scene.r28.fences().filter(run=>run.handle==='224'||run.handle==='225');
  // Follow the drawn corner: the rear kitchen fence continues along the
  // side wall, then turns along the edge of the garden and courtyard path.
  const kitchenGardenPoints=[kitchenPassage?.end??[1.2,55.34],[2.10,46.42],[23.00,43.94]];
  const kitchenGardenFence={points:kitchenGardenPoints,height:1.32,
   sources:['owner-overhead-2026-11-29','wa27_0020','wa27_0026','wa27_0027'],estimated:true};
  const kitchenGardenRuns=runsAlong(kitchenGardenPoints,['KITCHEN-GARDEN-SIDE','KITCHEN-GARDEN-PATH']);
  kitchenGardenFence.runs=kitchenGardenRuns;
  const walkingRuns=[...gardenRuns,...kitchenGardenRuns,...physicalRuns];
  const oldPerimeter=/^R28-FENCE-(?:POST|WIRE)-(?:BA0|BA1|E0B|E0C|E0D|D14|446|447|52B)-/;
  for(const m of [...meshes,...lines]){
   if(oldPerimeter.test(m.id)||/^V46-STREET-FENCE-/.test(m.id)||/^V36-SITE-KITCHEN-FENCE-/.test(m.id)||/^V18-BOUNDARY-/.test(m.id)||m.id==='V40-PHOTO14-RT01-CHAIN-LINK'||m.id==='fence-lines'){
    m.hidden=true;m.hopeBoundaryRetired=true;retired.push(m.id);
   }
  }
  function mesh(id,raw,color,material=9,cat='landscape'){
   const m=pushRuntimeMesh(id,cat,color,1,raw,false,false);m.v8Material=material;m.hopeBoundaryFence=cat==='landscape'&&!id.startsWith('HOPE-KITCHEN-');created.push(m);return m;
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
  const footprint=fenceRuns.map(run=>run.start);
  const polygon=footprint.map(p=>[...p]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const area=polygon.reduce((s,p,i)=>s+p[0]*polygon[(i+1)%polygon.length][1]-polygon[(i+1)%polygon.length][0]*p[1],0);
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
   const rt01Index=rt01Runs.indexOf(run);
   const openingAtStart=rt01Index===0,openingAtEnd=b===entrance.a;
   const frontage=rt01Index>=0||openingAtEnd||run.handle==='BOUNDARY-1';
   const lastVertex=run===fenceRuns.at(-1);
   const woodland=openingAtEnd;
   let stations=rt01Index>=0&&rt01Index<3?[0,len]:Array.from({length:regularCount+1},(_,j)=>len*j/regularCount);
   if(woodland){
    // Both WA0039 and WA0043 place the next blue post 5.3 m beyond the
    // inner pier face when rectified to the pair of piers. WA0043 also
    // shows two farther posts. Those distances are photo estimates.
    const fromOpening=[18,12.6,5.3,.64,0].filter(offset=>offset<len-.20);
    stations=stations.filter(s=>s<len-fromOpening[0]-1)
     .concat(fromOpening.map(offset=>len-offset));
   }
   const n=stations.length-1;
   // The near woodland end post is upright. The next posts lean toward
   // the opening, as seen against the adjacent pier in the two road views.
   const woodlandLeansFromPier=[0,0,.12,.14,.24];
   const leanAt=j=>woodland?(woodlandLeansFromPier[n-j]??0):0;
   function wovenPoint(start,end,j,s,y){
    const t=(s-start)/(end-start),lean=leanAt(j)*(1-t)+leanAt(j+1)*t;
    return p(s+lean*(y+.245)/2.275,y);
   }
   for(let j=0;j<=n;j++){
    const q=p(stations[j],0);
    // The two concrete piers replace steel posts at the clear opening.
    if(distance([q[0],q[2]],entrance.a)<.06||j===0&&run!==fenceRuns[0]&&!kitchen||lastVertex&&j===n)continue;
    const lean=leanAt(j),endPost=woodland&&j===n-1;
    const top=endPost?2.04:lean||openingAtStart&&j===1?2.03:rt01Index===1?1.86:1.92,halfWidth=endPost?.024:.026;
    const steel=boxRaw(q[0]-halfWidth,kitchen?-.035:endPost?-.25:-.245,q[2]-halfWidth,q[0]+halfWidth,top,q[2]+halfWidth);
    if(lean)for(let k=0;k<steel.length;k+=6){
     const offset=lean*(steel[k+1]+.245)/(top+.245);
     steel[k]+=ux*offset;steel[k+2]+=uz*offset;
    }
    posts.push(...steel);
   }
   const panels=frontage?n:1, height=kitchen?1.57:frontage?1.68:1.72;
   for(let j=0;j<panels;j++){
    const start=frontage?stations[j]:0;
    const end=openingAtEnd&&j===n-1?len-pierWidth+.004:frontage?stations[j+1]:len;
    const span=end-start;
    const point=(s,y)=>wovenPoint(start,end,j,s,y);
    // Read against the visible post height. About ten complete diamonds fit
    // vertically in the clear cloth in 0039. Fit complete links to each bay.
    const width=frontage?span/Math.max(1,Math.round(span/.165)):kitchen?.16:.24;
    const rise=frontage?height/10:width;
    const close=woodland&&j>=n-2||rt01Index>=0&&rt01Index<3||run.handle==='BOUNDARY-1'&&j<3;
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
  {
   const height=kitchenGardenFence.height,postHalfWidth=.034,postLean=-.14;
   const posts=[],cloth=[],tension=[];
   const low=.06,high=1.23;
   for(const [index,{start,end}] of kitchenGardenRuns.entries()){
    const length=distance(start,end),count=Math.ceil(length/3.6),bay=length/count;
    const leaningFrom=index===0?s=>postLean*s/length:()=>postLean;
    const point=(s,y)=>[
     start[0]+(end[0]-start[0])*s/length+leaningFrom(s)*y/height,
     y,start[1]+(end[1]-start[1])*s/length
    ];
    // The rear fence already supplies the first post. The second leg uses
    // the same corner post, so both panels terminate on a single upright.
    for(let j=1;j<=count;j++){
     const [x,,z]=point(j*bay,0);
     const raw=boxRaw(x-postHalfWidth,-.06,z-postHalfWidth,x+postHalfWidth,height,z+postHalfWidth);
     const shear=leaningFrom(j*bay)/height;
     for(let k=0;k<raw.length;k+=6){
      raw[k]+=shear*raw[k+1];
      const nx=raw[k+3],ny=raw[k+4]-shear*nx,nz=raw[k+5],normalLength=Math.hypot(nx,ny,nz);
      raw[k+3]=nx/normalLength;raw[k+4]=ny/normalLength;raw[k+5]=nz/normalLength;
     }
     posts.push(...raw);
    }
    const linkWidth=bay/Math.round(bay/.16);
    for(let i=0;i<count;i++)weave(cloth,point,i*bay,(i+1)*bay,low,high-low,linkWidth,(high-low)/9,.003);
    for(const y of [low,.66,high])tube(tension,point(0,y),point(length,y),.006,4);
   }
   mesh('HOPE-KITCHEN-GARDEN-FENCE-POSTS',posts,'#27678a');
   mesh('HOPE-KITCHEN-GARDEN-FENCE-MESH',cloth,'#89958b');
   mesh('HOPE-KITCHEN-GARDEN-FENCE-TENSION',tension,'#747e77');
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
  mesh('HOPE-BOUNDARY-ENTRANCE-GATE-HINGES',hinges,'#32698a',9,'existing').hopeIllustrativeGateHardware=true;
  // From the courtyard, WA0071 shows two dark, flat tabs on the inner edge
  // of the Block B pier. Their sizes, depth and heights are photo estimates.
  const tabs=[],tabProjection=.09,embed=.012,tabDepth=.045;
  const tabCenter=at(halfOpening+(embed-tabProjection)/2);
  const courtyardOffset=pierDepth/2-tabDepth/2-.008;
  tabCenter[0]-=u[1]*courtyardOffset;
  tabCenter[1]+=u[0]*courtyardOffset;
  for(const y of [.30,1.45])orientedBox(tabs,tabCenter,embed+tabProjection,tabDepth,y-.018,y+.018);
  mesh('HOPE-PHOTO-ENTRANCE-CLASSROOM-PIER-TABS',tabs,'#594737',9,'existing').hopePhotoGateMounts=true;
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
  const [stayHead,nextPost]=rt01Frontage.points.slice(1,3);
  const stayFoot=stayHead.map((q,i)=>q+.85*(nextPost[i]-q)/distance(stayHead,nextPost));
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
  const report={points:referencePoints.map(p=>[...p]),footprint,fenceRuns,entrance,piers:{source:pierSource,reused:2,width:pierWidth,depth:pierDepth,height:pierHeight,centers:pierCenters},retired,gateMeshes,scale:1.943729766,schematic:true,upi:'5/03/10/01/774',officialUrl:'https://landinformation.lands.rw/',source:'Adjusted 17 November DXF with an aligned street frontage',status:'Approximate planning outline. Official parcel coordinates are separate.'};
  report.entrance.fenceConnections=fenceConnections;
  report.entrance.landmarks={sources:['p_0515_0039','p_0515_0043','p_0515_0071'],meshEndPost:woodlandEndPost,timberPole:{center:woodlandPole,baseRadius:poleRadius,tipRadius,height:poleTop-poleBase,estimated:true}};
  report.rt01Frontage=rt01Frontage;
  report.kitchenPassage=kitchenPassage;
  report.kitchenGardenFence=kitchenGardenFence;
  const copy=v=>JSON.parse(JSON.stringify(v));
  report.gardenPassage={sources:['oct26_garden','wa27_0031'],runs:gardenRuns,panels:gardenPanels};
  scene.r28.fences=()=>copy(walkingRuns);
  const entities=scene.entities;
  if(entities.boundary)Object.assign(entities.boundary,{pos:[center[0],1.2,center[1]],desc:'The fence and gate follow the annotated campus view near RT01. The red line shows the parcel plan used for reference.'});
  function blocked(x,z,feet=0){
   if(feet>=1.9)return false;
   if(Math.hypot(x-px,z-pz)<poleRadius+.22)return true;
   for(const [cx,cz] of pierCenters){
    const dx=x-cx,dz=z-cz;
    const across=Math.max(0,Math.abs(dx*u[0]+dz*u[1])-pierWidth/2);
    const depth=Math.max(0,Math.abs(dz*u[0]-dx*u[1])-pierDepth/2);
    if(Math.hypot(across,depth)<.22)return true;
   }
   for(const run of walkingRuns){
    if(feet>=kitchenGardenFence.height&&kitchenGardenRuns.includes(run)||feet>=1.25&&gardenRuns.includes(run))continue;
    const {start:a,end:b}=run;
    const dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.23)return true;
   }
   return false;
  }
  return {get:()=>copy(report),blocked,referenceMesh:created.find(m=>m.hopeBoundaryFence),projectPoint:scene.projectPoint};
 }};
})(typeof window!=='undefined'?window:globalThis);
