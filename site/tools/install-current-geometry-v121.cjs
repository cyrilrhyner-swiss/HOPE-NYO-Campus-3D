#!/usr/bin/env node
// Guarded, idempotent scene patch. Keep index edits serialized by the release owner.
const fs=require('node:fs'),path=require('node:path');
const marker='// V121: simulation scenario selects the actual visible and walkable campus.';
function patchHtml(html){
 if(html.includes(marker))return html;
 function section(start,end,edit){const a=html.indexOf(start),b=html.indexOf(end,a+start.length);if(a<0||b<0)throw Error('Missing scene boundary: '+start);html=html.slice(0,a)+edit(html.slice(a,b))+html.slice(b);}
 function once(source,from,to){if(source.split(from).length!==2)throw Error('Expected exactly one scene anchor: '+from.slice(0,105));return source.replace(from,to);}
 section('(function installEvacuationScene(){','// Fictional courtyard activity presentation',s=>{
  s=once(s,'let enabled=false,transitioning=false,prior=null,doorPrior=null;','let enabled=false,transitioning=false,prior=null,doorPrior=null,geometry=\'expanded\';');
  s=once(s,'function get(){return {open:enabled,gpu:!!gl}}','function get(){return {open:enabled,gpu:!!gl,geometry}}');
  s=once(s,'state.existing=true;state.proposed=true;','state.existing=true;state.proposed=geometry!==\'current\';');
  s=once(s,"document.getElementById('lProposed').checked=true;","document.getElementById('lProposed').checked=state.proposed;");
  s=once(s,'function open(){if(enabled)return get();peopleHistory.clear();',"function open(scope='proposal'){if(enabled)return setGeometry(scope);geometry=['current','existing','A','B'].includes(scope)?'current':'expanded';peopleHistory.clear();");
  s=once(s,' function setExistingDoors(mode,scope)',` ${marker}
 function setGeometry(scope='proposal'){const next=['current','existing','A','B'].includes(scope)?'current':'expanded';geometry=next;if(enabled&&state.proposed!==(next!=='current')){state.proposed=next!=='current';document.getElementById('lProposed').checked=state.proposed;v15SyncLayers();syncCompare();v33SyncPlanning();return redraw();}return get();}
 function setExistingDoors(mode,scope)`);
  s=once(s,'function focusScope(scope){state.roofA=', 'function focusScope(scope){setGeometry(scope);state.roofA=');
  s=once(s,'for(const room of data().rooms)for(const b of room.obstacles)result.push(', 'if(geometry!==\'current\')for(const room of data().rooms)for(const b of room.obstacles)result.push(');
  s=once(s,"open,setExits(mode,scope='proposal'){setExistingDoors(mode,scope);","open,setGeometry,setExits(mode,scope='proposal'){setGeometry(scope);setExistingDoors(mode,scope);");
  return s;
 });
 section('(function installLivingSchoolScene(){','// Model-volume extraction and optional schematic ventilation presentation.',s=>{
  s=once(s,"let barriers=[],trunks=[],zone='courtyard';","let barriers=[],trunks=[],zone='courtyard',scenario='expanded';");
  s=once(s,'function get(){return {open:enabled,priorPhotoOpen:!!prior?.compareOpen,gpu:!!gl}}',"function get(){return {open:enabled,priorPhotoOpen:!!prior?.compareOpen,gpu:!!gl,scenario,geometry:scenario==='current'?'current':'expanded'}}");
  s=once(s,'state.existing=true;state.proposed=true;',"state.existing=true;state.proposed=scenario!=='current';");
  s=once(s,"document.getElementById('lProposed').checked=true;","document.getElementById('lProposed').checked=state.proposed;");
  const start=' function open(){if(enabled)return get();peopleHistory.clear();';
  const end="setNavigationMode('orbit');cam={yaw:-2.35,el:.86,dist:39,t:[35,0,23]};";
  const a=s.indexOf(start),b=s.indexOf(end,a);if(a<0||b<0)throw Error('Missing Living obstacle staging anchor');
  s=s.slice(0,a)+` function rebuildObstacles(){
  walkBarrierCache=null;barriers=buildWalkBarriers().filter(b=>canRender(b.o)&&b.y1>.4&&b.y0<1.75);
  for(const q of window.hopeR28Interiors.getInventory())if(!/chair|bench|mat|bowl|laptop|printer|globe/.test(q.kind)){const b=q.bounds;barriers.push({x0:b[0],z0:b[1],x1:b[2],z1:b[3]});}
  if(scenario!=='current')for(const r of window.hopeEvacuationScene.data().rooms)for(const b of r.obstacles)barriers.push({x0:b[0],z0:b[1],x1:b[2],z1:b[3]});
  // This inventory already contains the R28 individuals. Do not add them twice.
  // Match the walking model: faded conflict trees are passable only after expansion.
  trunks=v13TreesAreVisible()?v13TreeInventory.filter(t=>(v51TreeVisibility.near||!v51TreeNear(t))&&!(state.proposed&&t.candidateConstructionConflict)).map(t=>({x:t.x,z:t.z,r:(t.trunkRadius||.10)+.30})):[];
 }
 function setScenario(next='expanded'){const mode=['current','expanded','event','custom'].includes(next)?next:'expanded';const changed=scenario!==mode;scenario=mode;if(enabled&&(changed||state.proposed!==(mode!=='current'))){state.proposed=mode!=='current';document.getElementById('lProposed').checked=state.proposed;v15SyncLayers();syncCompare();v33SyncPlanning();rebuildObstacles();return redraw();}return get();}
 function open(next='expanded'){if(enabled)return setScenario(next);setScenario(next);peopleHistory.clear();prior=capture();livingDoorPrior=window.hopeDoorControls.getState();window.hopeDoorControls.setAll(true);enabled=true;stopV8Tour();stopMovement();if(!comparePanel.hidden)closeCompare();stage();rebuildObstacles();`+s.slice(b);
  s=once(s,'window.hopeLivingSchoolScene={get,open,close,blocked,paint,setZone,','window.hopeLivingSchoolScene={get,open,close,blocked,paint,setZone,setScenario,');
  return s;
 });
 return html;
}
module.exports={patchHtml};
if(require.main===module){const file=path.resolve(process.argv[2]||path.join(__dirname,'../dist/index.html'));const old=fs.readFileSync(file,'utf8'),next=patchHtml(old);if(next!==old)fs.writeFileSync(file,next);console.log(next===old?'Current geometry v121 already installed':'Installed current geometry v121');}
