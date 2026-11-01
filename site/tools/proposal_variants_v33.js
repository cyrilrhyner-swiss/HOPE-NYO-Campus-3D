// V33 optional R15 planning variants. Runs late inside the original viewer IIFE.
// Existing campus meshes, tank positions and the photo-refined tree inventory are never edited.
const v33PlanSource = [{"option":"A","walls":[24.4,1.8225284187099875,47.2,9.872528418709988],"roof":[23.7,1.1225284187099875,47.900000000000006,10.572528418709988],"canopy":[24.099999999999998,9.872528418709988,47.5,11.872528418709988],"length_m":22.8,"depth_m":8.05,"veranda_m":2.0,"rooms":[{"id":"CL01","x0":24.599999999999998,"x1":31.966666666666665,"y0":2.0225284187099875,"y1":9.67252841870999,"clear_area_m2":56.355000000000004},{"id":"CL02","x0":32.11666666666667,"x1":39.483333333333334,"y0":2.0225284187099875,"y1":9.67252841870999,"clear_area_m2":56.355000000000004},{"id":"CL03","x0":39.63333333333333,"x1":47.0,"y0":2.0225284187099875,"y1":9.67252841870999,"clear_area_m2":56.355000000000004}],"doors":[{"room":1,"face":"rear","opening":[25.099999999999998,26.2],"wall_y":1.8225284187099875,"hinge":[25.099999999999998,1.8225284187099875],"swing":"outward concept; handing TBD","arc_handle":"4DF","leaf_handle":"4DE"},{"room":1,"face":"courtyard","opening":[25.099999999999998,26.2],"wall_y":9.872528418709988,"hinge":[25.099999999999998,9.872528418709988],"swing":"outward concept; handing TBD","arc_handle":"4EE","leaf_handle":"4ED"},{"room":2,"face":"rear","opening":[32.61666666666667,33.71666666666667],"wall_y":1.8225284187099875,"hinge":[32.61666666666667,1.8225284187099875],"swing":"outward concept; handing TBD","arc_handle":"506","leaf_handle":"505"},{"room":2,"face":"courtyard","opening":[32.61666666666667,33.71666666666667],"wall_y":9.872528418709988,"hinge":[32.61666666666667,9.872528418709988],"swing":"outward concept; handing TBD","arc_handle":"515","leaf_handle":"514"},{"room":3,"face":"rear","opening":[40.13333333333333,41.233333333333334],"wall_y":1.8225284187099875,"hinge":[40.13333333333333,1.8225284187099875],"swing":"outward concept; handing TBD","arc_handle":"52D","leaf_handle":"52C"},{"room":3,"face":"courtyard","opening":[40.13333333333333,41.233333333333334],"wall_y":9.872528418709988,"hinge":[40.13333333333333,9.872528418709988],"swing":"outward concept; handing TBD","arc_handle":"53C","leaf_handle":"53B"}],"windows":[{"room":1,"face":"rear","x":[27.7,30.2],"y":1.8225284187099875},{"room":1,"face":"courtyard","x":[27.7,30.2],"y":9.872528418709988},{"room":2,"face":"rear","x":[35.21666666666667,37.71666666666667],"y":1.8225284187099875},{"room":2,"face":"courtyard","x":[35.21666666666667,37.71666666666667],"y":9.872528418709988},{"room":3,"face":"rear","x":[42.733333333333334,45.233333333333334],"y":1.8225284187099875},{"room":3,"face":"courtyard","x":[42.733333333333334,45.233333333333334],"y":9.872528418709988}],"nominal_side_passage_m":2.549999999999997,"rear_min_gap_m":1.9999999999999996},{"option":"B","walls":[23.35,4.1,48.150000000000006,11.5],"roof":[22.650000000000002,3.3999999999999995,48.85000000000001,12.2],"canopy":[23.05,11.5,48.45,14.2],"length_m":24.8,"depth_m":7.4,"veranda_m":2.7,"rooms":[{"id":"CL01","x0":23.55,"x1":31.583333333333336,"y0":4.3,"y1":11.3,"clear_area_m2":56.233333333333334},{"id":"CL02","x0":31.733333333333334,"x1":39.766666666666666,"y0":4.3,"y1":11.3,"clear_area_m2":56.233333333333334},{"id":"CL03","x0":39.91666666666667,"x1":47.95,"y0":4.3,"y1":11.3,"clear_area_m2":56.233333333333334}],"doors":[{"room":1,"face":"rear","opening":[24.05,25.150000000000002],"wall_y":4.1,"hinge":[24.05,4.1],"swing":"outward concept; handing TBD","arc_handle":"4DF","leaf_handle":"4DE"},{"room":1,"face":"courtyard","opening":[24.05,25.150000000000002],"wall_y":11.5,"hinge":[24.05,11.5],"swing":"outward concept; handing TBD","arc_handle":"4EE","leaf_handle":"4ED"},{"room":2,"face":"rear","opening":[32.233333333333334,33.333333333333336],"wall_y":4.1,"hinge":[32.233333333333334,4.1],"swing":"outward concept; handing TBD","arc_handle":"506","leaf_handle":"505"},{"room":2,"face":"courtyard","opening":[32.233333333333334,33.333333333333336],"wall_y":11.5,"hinge":[32.233333333333334,11.5],"swing":"outward concept; handing TBD","arc_handle":"515","leaf_handle":"514"},{"room":3,"face":"rear","opening":[40.41666666666667,41.51666666666667],"wall_y":4.1,"hinge":[40.41666666666667,4.1],"swing":"outward concept; handing TBD","arc_handle":"52D","leaf_handle":"52C"},{"room":3,"face":"courtyard","opening":[40.41666666666667,41.51666666666667],"wall_y":11.5,"hinge":[40.41666666666667,11.5],"swing":"outward concept; handing TBD","arc_handle":"53C","leaf_handle":"53B"}],"windows":[{"room":1,"face":"rear","x":[26.650000000000002,29.150000000000002],"y":4.1},{"room":1,"face":"courtyard","x":[26.650000000000002,29.150000000000002],"y":11.5},{"room":2,"face":"rear","x":[34.833333333333336,37.333333333333336],"y":4.1},{"room":2,"face":"courtyard","x":[34.833333333333336,37.333333333333336],"y":11.5},{"room":3,"face":"rear","x":[43.01666666666667,45.51666666666667],"y":4.1},{"room":3,"face":"courtyard","x":[43.01666666666667,45.51666666666667],"y":11.5}],"nominal_side_passage_m":1.5,"rear_min_gap_m":4.2011247194458825}];
const v33PlanVariants = Object.create(null);
let v33PlanningChoice='existing',v33PlanningBuilt=false;
const v33PlanLegacyCanRender=canRender;
canRender=function(o){
 if(o.v33PlanVariant){
  if(v33PlanningChoice!==o.v33PlanVariant)return false;
  if(o.v33PlanFurniture&&!state.furniture)return false;
  return v33PlanLegacyCanRender(o);
 }
 if(['proposed','furniture','conflict'].includes(o.cat))return false;
 return v33PlanLegacyCanRender(o);
};
const v33PlanLegacyRoofBias=v10RoofDepthBias;
v10RoofDepthBias=function(o){return o.v33PlanRoofBias===undefined?v33PlanLegacyRoofBias(o):o.v33PlanRoofBias;};
function v33PlanHex(c){return '#'+c.slice(0,3).map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0')).join('');}
function v33PlanMesh(key,id,raw,color,roof=false,material=2,alpha=1){
 const m=pushRuntimeMesh('V33-PLAN-'+key+'-'+id,'proposed',color,alpha,raw,roof,false);
 m.v33PlanVariant=key;m.v8Material=material;v33PlanVariants[key].meshes.push(m);return m;
}
function v33PlanBox(key,id,color,x0,y0,z0,x1,y1,z1,roof=false,material=2){
 if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid planning box: '+id);
 return v33PlanMesh(key,id,boxRaw(x0,y0,z0,x1,y1,z1),color,roof,material);
}
function v33PlanMapped(v,a,b,c,d){return v<a?c+(v-a):v>b?d+(v-b):c+(v-a)*(d-c)/(b-a);}
function v33PlanRoofClone(key,sourceId,id,kind){
 const source=meshes.find(m=>m.id===sourceId);if(!source)throw Error('Missing proposal roof source '+sourceId);
 const cfg=v33PlanVariants[key].config,w=cfg.walls,a=new Float32Array(source.raw),canopy=kind==='canopy';
 for(let i=0;i<a.length;i+=6){
  a[i]=v33PlanMapped(a[i],23.85,48.65,w[0],w[2]);
  a[i+2]=canopy?w[3]+(a[i+2]-8.1)*cfg.veranda_m/2.7:v33PlanMapped(a[i+2],.7,8.1,w[1],w[3]);
 }
 // The plan is wider or shorter, so normals are recomputed from transformed triangles.
 for(let i=0;i<a.length;i+=18){
  const ux=a[i+6]-a[i],uy=a[i+7]-a[i+1],uz=a[i+8]-a[i+2];
  const vx=a[i+12]-a[i],vy=a[i+13]-a[i+1],vz=a[i+14]-a[i+2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nn=Math.hypot(nx,ny,nz)||1;
  nx/=nn;ny/=nn;nz/=nn;
  for(const j of [i,i+6,i+12]){a[j+3]=nx;a[j+4]=ny;a[j+5]=nz;}
 }
 const out=v33PlanMesh(key,id,a,v33PlanHex(source.col),true,sourceId.includes('ROOFLIGHT')?8:3,source.alpha);
 out.v33PlanRoofBias=sourceId.includes('ROOFLIGHT')?-2:-1;return out;
}
function v33PlanGable(key,id,x0,x1,z0,z1){
 const zm=(z0+z1)/2,out=[];
 const tri=(a,b,c,n)=>{for(const p of [a,b,c])out.push(...p,...n);};
 const a=[x0,3.8,z0],b=[x0,5.015,zm],c=[x0,3.8,z1];
 const d=[x1,3.8,z0],e=[x1,5.015,zm],f=[x1,3.8,z1];
 tri(a,c,b,[-1,0,0]);tri(d,e,f,[1,0,0]);
 addQuad(out,a,b,e,d,[0,1,0]);addQuad(out,b,c,f,e,[0,1,0]);addQuad(out,a,d,f,c,[0,-1,0]);
 return v33PlanMesh(key,id,out,'#a66f45',false,1);
}
function v33PlanFacade(key,face,z,xa,xb,doors,windows){
 const t=.20,z0=face==='rear'?z:z-t,z1=z0+t;
 const openings=[...doors.map(d=>({x0:d.opening[0],x1:d.opening[1],y0:0,y1:2.45,kind:'door'})),
                 ...windows.map(w=>({x0:w.x[0],x1:w.x[1],y0:.75,y1:2.55,kind:'window'}))];
 const xs=[...new Set([xa,xb,...openings.flatMap(o=>[o.x0,o.x1])])].sort((a,b)=>a-b);
 for(let j=0;j<xs.length-1;j++){
  const x0=xs[j],x1=xs[j+1],mid=(x0+x1)/2,cut=openings.find(o=>mid>o.x0&&mid<o.x1);
  const spans=cut?[[0,cut.y0],[cut.y1,3.4]]:[[0,3.4]];
  for(let k=0;k<spans.length;k++){const yy=spans[k];if(yy[1]-yy[0]>.00001)v33PlanBox(key,face+'-wall-'+j+'-'+k,'#a66f45',x0,yy[0],z0,x1,yy[1],z1,false,1);}
 }
 v33PlanBox(key,face+'-green-band','#7ebe91',xa,2.56,z0-.015,xb,2.69,z1+.015);
 v33PlanBox(key,face+'-upper-band','#7ebe91',xa,3.25,z0-.015,xb,3.4,z1+.015);
 for(const d of doors){
  const [a,b]=d.opening,tag=face+'-door-'+d.room;
  v33PlanBox(key,tag+'-frameL','#1a74b2',a-.055,0,z0-.025,a,2.51,z1+.025,false,9);
  v33PlanBox(key,tag+'-frameR','#1a74b2',b,0,z0-.025,b+.055,2.51,z1+.025,false,9);
  v33PlanBox(key,tag+'-header','#1a74b2',a,2.45,z0-.025,b,2.51,z1+.025,false,9);
  // Open, outward concept leaves; 1.10 m nominal gaps remain through the facade.
  const ez=face==='rear'?z-1.1:z+1.1;
  v33PlanBox(key,tag+'-open-leaf','#1a74b2',a,.03,Math.min(z,ez),a+.035,2.43,Math.max(z,ez),false,9);
 }
 for(const w of windows){
  const [a,b]=w.x,tag=face+'-window-'+w.room;
  v33PlanBox(key,tag+'-glass','#527d8b',a,.75,(z0+z1)/2-.008,b,2.55,(z0+z1)/2+.008,false,8).alpha=.55;
  for(const xx of [a,b,(a+b)/2,a+(b-a)/4,a+3*(b-a)/4])v33PlanBox(key,tag+'-mullion-'+xx,'#1a74b2',xx-.022,.73,z0-.025,xx+.022,2.57,z1+.025,false,9);
  for(const yy of [.73,2.55])v33PlanBox(key,tag+'-rail-'+yy,'#1a74b2',a-.03,yy,z0-.025,b+.03,yy+.045,z1+.025,false,9);
 }
}
function v33PlanFurniture(key,cfg){
 for(const room of cfg.rooms){
  const span=room.x1-room.x0,depth=room.y1-room.y0;
  // Representative desks only, without a claimed room inventory or seat capacity.
  for(let row=0;row<3;row++)for(let col=0;col<2;col++){
   const x=room.x0+span*(.33+.39*col),z=room.y0+depth*(.26+.25*row),id=room.id+'-'+row+'-'+col;
   for(const [name,color,a,b,c,d,e,f] of [
    ['top','#ac885a',x-.77,.60,z-.27,x+.77,.66,z+.27],
    ['seat','#9c784d',x-.70,.32,z+.44,x+.70,.37,z+.65],
    ['leg1','#796344',x-.64,0,z-.20,x-.57,.60,z-.13],
    ['leg2','#796344',x+.57,0,z+.13,x+.64,.60,z+.20]
   ]){const m=v33PlanBox(key,'furniture-'+id+'-'+name,color,a,b,c,d,e,f,false,6);m.v33PlanFurniture=true;}
  }
  v33PlanBox(key,room.id+'-chalkboard','#18392e',room.x0+.1,1.05,room.y0+.025,room.x0+2.05,2.15,room.y0+.065);
 }
}
function v33PlanningBuild(){
 if(v33PlanningBuilt)return v33PlanningState();
 for(const cfg of v33PlanSource){
  const key=cfg.option,w=cfg.walls,[x0,z0,x1,z1]=w;
  v33PlanVariants[key]={config:cfg,meshes:[]};
  v33PlanBox(key,'floor','#adafa8',x0,-.13,z0,x1,0,z1);
  v33PlanBox(key,'veranda-floor','#b0b1a7',x0,-.13,z1,x1,0,z1+cfg.veranda_m);
  v33PlanBox(key,'plinth','#303030',x0-.045,-.20,z0-.045,x1+.045,-.13,z1+.045);
  v33PlanFacade(key,'rear',z0,x0,x1,cfg.doors.filter(d=>d.face==='rear'),cfg.windows.filter(w=>w.face==='rear'));
  v33PlanFacade(key,'courtyard',z1,x0,x1,cfg.doors.filter(d=>d.face==='courtyard'),cfg.windows.filter(w=>w.face==='courtyard'));
  for(const [n,a,b]of [['west',x0,x0+.2],['east',x1-.2,x1]]){
   v33PlanBox(key,n+'-end-wall','#a66f45',a,0,z0,b,3.8,z1,false,1);v33PlanGable(key,n+'-gable',a,b,z0,z1);
  }
  for(let i=0;i<2;i++)v33PlanBox(key,'partition-'+i,'#b8d6ba',cfg.rooms[i].x1,0,z0+.2,cfg.rooms[i+1].x0,3.4,z1-.2);
  for(let i=0;i<=3;i++){
   const x=x0+.18+(x1-x0-.36)*i/3;
   v33PlanBox(key,'veranda-post-'+i,'#7ebe91',x-.065,0,z1+cfg.veranda_m-.35,x+.065,3.04,z1+cfg.veranda_m-.22);
  }
  v33PlanRoofClone(key,'CAD-3D-ROOF','main-roof','main');
  v33PlanRoofClone(key,'CAD-3D-ROOFLIGHT','rooflight','main');
  v33PlanRoofClone(key,'CAD-3D-CANOPY','veranda-canopy','canopy');
  v33PlanBox(key,'ceiling','#ece8dd',x0+.20,3.39,z0+.20,x1-.20,3.405,z1-.20,true);
  v33PlanFurniture(key,cfg);
 }
 v33PlanningBuilt=true;walkBarrierCache=null;return v33PlanningState();
}
function v33PlanTreeChecks(cfg){
 const trees=typeof v13TreeInventory!=='undefined'?v13TreeInventory:[];
 const inside=(t,b)=>t.x>=b[0]&&t.x<=b[2]&&t.z>=b[1]&&t.z<=b[3];
 const veranda=[cfg.walls[0],cfg.walls[3],cfg.walls[2],cfg.walls[3]+cfg.veranda_m];
 return trees.filter(t=>inside(t,cfg.walls)||inside(t,veranda)).map(t=>({id:t.id,x:t.x,z:t.z,region:inside(t,cfg.walls)?'classroom block':'veranda',positionStatus:'photo-estimated; field verification required'}));
}
function v33PlanningOptions(){return v33PlanSource.map(cfg=>({
 key:cfg.option,option:cfg.option,title:cfg.option==='A'?'Option A · shorter and wider':'Option B · standard length',
 size:[cfg.length_m,cfg.depth_m],walls:[...cfg.walls],roof:[...cfg.roof],verandaDepth:cfg.veranda_m,
 nominalSidePassage:cfg.nominal_side_passage_m,nominalRearStrip:cfg.rear_min_gap_m,
 doorsPerRoom:2,doorNominalWidth:1.1,estimatedBoundary:true,tankRelocationProposed:false,
 treeConflicts:v33PlanTreeChecks(cfg),status:'Unapproved planning study; tree and field clearances unresolved',
 modeledFurniture:'Representative layout only; no verified seat count'
 }));}
function v33PlanningState(){return {selected:v33PlanningChoice,built:v33PlanningBuilt,meshCounts:Object.fromEntries(Object.entries(v33PlanVariants).map(([k,v])=>[k,v.meshes.length])),options:v33PlanningOptions()};}
function v33PlanningSetOption(choice){
 if(!['existing','A','B'].includes(choice))throw Error('Unknown planning option');
 if(choice!=='existing')v33PlanningBuild();
 v33PlanningChoice=choice;state.existing=true;state.tanks=true;state.proposed=choice!=='existing';v8Only=false;
 for(const [id,value] of [['lExisting',true],['lTanks',true],['lProposed',state.proposed]]){const el=document.getElementById(id);if(el)el.checked=value;}
 if(choice!=='existing'){
  const cfg=v33PlanSource.find(c=>c.option===choice);
  if(typeof entities!=='undefined'&&entities.proposal){
   entities.proposal.pos=[(cfg.walls[0]+cfg.walls[2])/2,5.4,(cfg.walls[1]+cfg.walls[3])/2];
   entities.proposal.name='Option '+choice+' · Three-classroom study';
   entities.proposal.desc='Unapproved R15 planning option. Two doors per classroom; actual photo-refined trees conflict with this footprint. No tank or tree relocation is approved.';
  }
  // Picking and camera presets must follow the selected option independently
  // of whether the host viewer exposes a proposal metadata entity.
  if(typeof pickFootprints!=='undefined'){const item=pickFootprints.find(p=>p[0]==='proposal');if(item)item[1]=[cfg.walls[0],cfg.walls[2],cfg.walls[1],cfg.walls[3]+cfg.veranda_m];}
  if(typeof views!=='undefined'&&views.extension)views.extension.t=[(cfg.walls[0]+cfg.walls[2])/2,1.6,(cfg.walls[1]+cfg.walls[3]+cfg.veranda_m)/2];
 }
 walkBarrierCache=null;if(typeof syncCompare==='function')syncCompare();
 if(typeof redrawNow==='function')redrawNow();if(typeof v8Wake==='function')v8Wake();
 if(typeof CustomEvent!=='undefined')window.dispatchEvent(new CustomEvent('hope-planning-optionchange',{detail:v33PlanningState()}));
 return v33PlanningState();
}
window.hopePlanningOptions={build:v33PlanningBuild,getOptions:v33PlanningOptions,setOption:v33PlanningSetOption,getState:v33PlanningState};
Object.assign(v8Info,{planningOptionsV33:{source:'R15 2D planning options, 26 October 2026',default:'existing',tankRelocationProposed:false,treeRelocationApproved:false,fieldStatus:'Estimated boundary, unmeasured tank bases and unresolved current-tree intersections',options:v33PlanningOptions()}});
