// Guarded, idempotent migration of the authored inline lighting scene.
const fs=require('node:fs'),path=require('node:path');
const target=process.argv[2]||path.join(__dirname,'../dist/index.html');
let source=fs.readFileSync(target,'utf8');
const marker='// V124 lighting lifecycle and real support-building apertures.';
const initial=source;
function replace(before,after){if(source.split(before).length!==2)throw Error('Expected one lighting patch anchor: '+before.slice(0,110));source=source.replace(before,after);}
// Rain owns its own panel and snapshot. Exit Lighting before that snapshot can be captured.
const rainBefore="const light=document.getElementById('hopeLightPanel');if(light)light.hidden=true;",rainAfter="const light=document.getElementById('hopeLightPanel');if(light&&!light.hidden)window.hopeVisualLight?.leave?.();if(light)light.hidden=true;";
if(!source.includes(rainAfter))replace(rainBefore,rainAfter);
if(source.includes(marker)){if(source!==initial)fs.writeFileSync(target,source);console.log(source===initial?'Lighting v124 already applied.':'Updated Lighting → Rain handoff.');process.exit(0);}
replace(" let mode='normal',rainSnapshot=null,target='all';",`${marker}
 let mode='normal',rainSnapshot=null,target='all',keepOnLeave=false;
 // A simulation exit resets presentation, not lamp specifications or door positions.
 // If rain is already active, only update the state it will restore afterwards.
 function leave(){
  if(keepOnLeave)return false;
  if(rainSnapshot){rainSnapshot.mode='normal';rainSnapshot.rooms=rainSnapshot.rooms.map(()=>0);rainSnapshot.settings={...rainSnapshot.settings,boards:false,veranda:false};return true;}
  hopeRoomPowers.fill(0);setSettings({boards:false,veranda:false});setMode('normal');return true;
 }
 function close(){leave();panel.hidden=true;toggle.setAttribute('aria-expanded','false');}
 function setKeepOnLeave(value){if(typeof value!=='boolean')return keepOnLeave;keepOnLeave=value;window.hopeLightQuickControls?.refresh?.();return keepOnLeave;}`);
replace("toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){const rainPanel=document.getElementById('hopeRainPanel');if(rainPanel)rainPanel.hidden=true;sync();}});", "toggle.addEventListener('click',()=>{if(!panel.hidden){close();return;}panel.hidden=false;toggle.setAttribute('aria-expanded','true');const rainPanel=document.getElementById('hopeRainPanel');if(rainPanel)rainPanel.hidden=true;sync();});");
replace("if(event.key==='Escape'&&!panel.hidden){panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus?.();}","if(event.key==='Escape'&&!panel.hidden){close();toggle.focus?.();}");
replace("if(b.classList.contains('lightClose')){panel.hidden=true;toggle.setAttribute('aria-expanded','false');return;}","if(b.classList.contains('lightClose')){close();return;}");
replace("window.hopeVisualLight={set:setMode,setSettings,setPower,get:()=>({mode,brightness:hopeSceneDaylight", "window.hopeVisualLight={set:setMode,setSettings,setPower,leave,close,setKeepOnLeave,isOpen:()=>!panel.hidden,get:()=>({mode,keepOnLeave,brightness:hopeSceneDaylight");
replace("  refresh:sync};\n sync();\n})();\n\n\n// V45: keep simulation controls", "  refresh:sync};\n // Legacy panels can still be hidden by their own controls; retain a safe fallback.\n let wasVisible=!panel.hidden;new MutationObserver(()=>{const visible=!panel.hidden;if(wasVisible&&!visible)leave();wasVisible=visible;}).observe(panel,{attributes:true,attributeFilter:['hidden']});\n sync();\n})();\n\n\n// V45: keep simulation controls");
replace("if(panel&&!panel.hidden){panel.hidden=true;last=button;}","if(panel&&!panel.hidden){if(panel.id==='hopeLightPanel')window.hopeVisualLight?.leave?.();panel.hidden=true;last=button;}");
replace(" // Soft illustrative pools from the two veranda wall fittings and a much\n // weaker suggestion of light through existing T01 breeze blocks and T02\n // upper transoms. They switch with the corresponding room, and do not\n // claim measured luminance or an actual outdoor luminaire specification.",` // V124: diffuse glow follows the actual ventilation voids, not circles placed
 // outside a toilet wall. T01 uses gaps between modeled piers; T02 uses the
 // authored transom rectangles. High vents may project upwards from the lamps.
 const ventilation=[];
 function ventGlow(q,lo,hi,plane,bottom,top,slot,closedDoorKey=null){
  if(hi-lo<.03||top-bottom<.03)return;
  const lamp=hopeSourcePositions(q.i,true)[slot];if(!lamp)return;
  const pn=q.axis==='x'?0:2,pa=q.axis==='x'?2:0,D=(plane-lamp[pn])*q.out;
  if(D<.08)return;
  const point=(along,y,d)=>q.axis==='x'?[plane+q.out*d,y,along]:[along,y,plane+q.out*d],normal=q.axis==='x'?[q.out,0,0]:[0,0,q.out];
  const raw=[],margin=.009;
  addQuad(raw,point(lo+margin,bottom+margin,.012),point(hi-margin,bottom+margin,.012),point(hi-margin,top-margin,.012),point(lo+margin,top-margin,.012),normal);
  const glow=pushRuntimeMesh('HOPE-VENT-APERTURE-'+q.id,'existing','#ffe4af',.22,raw,false,false);
  const mid=(bottom+top)/2,beam=[],distance=.8,ray=(edge,d)=>point(lamp[pa]+(edge-lamp[pa])*(D+d)/D,mid+(mid-lamp[1])*d/D,d);
  // Two faint outward bands supply visible direction without claiming a lux field.
  for(let band=0;band<2;band++){
   const d0=.015+distance*band/2,d1=distance*(band+1)/2,strip=[];
   addQuad(strip,ray(lo,d0),ray(hi,d0),ray(hi,d1),ray(lo,d1),[0,1,0]);
   beam.push(pushRuntimeMesh('HOPE-VENT-RAY-'+q.id+'-'+band,'existing','#ffe2a0',band?.018:.055,strip,false,false));
  }
  for(const o of [glow,...beam]){o.hopeLightSpill=true;o.hopeWindowLightIdx=q.i;o.hopeSourceSlot=slot;o.hopeDoorClosedKey=closedDoorKey;o.hopeApertureIds=[q.id];o.hopeVentAperture=true;o.v8Material=0;}
  ventilation.push({id:q.id,room:q.i,sourceSlot:slot,axis:q.axis,side:q.out,closedDoorKey,aperture:{lo,hi,plane,bottom,top}});
 }
 const ventGroups=new Map();
 for(const o of candidates){if(o.hidden||!o.raw?.length)continue;let m,key,slot,out;
  if((m=/^R28-T01-PHOTO-VENT-PIER-(\\d+)-\\d+$/.exec(o.id))){key='t01-front-'+m[1];slot=+m[1];out=-1;}
  else if(/^R28-T01-PHOTO-WIDE-VENT-PIER-\\d+$/.test(o.id)){key='t01-wide';slot=4;out=-1;}
  else if(/^V51-T01-REAR-VENT-PIER-\\d+$/.test(o.id)){key='t01-rear';slot=3;out=1;}
  if(!key)continue;if(!ventGroups.has(key))ventGroups.set(key,{slot,out,piers:[]});ventGroups.get(key).piers.push(bounds([o]));
 }
 for(const [key,g]of ventGroups){const piers=g.piers.sort((a,b)=>a.mn[0]-b.mn[0]);for(let i=0;i<piers.length-1;i++){
  const a=piers[i],b=piers[i+1],plane=g.out>0?Math.max(a.mx[2],b.mx[2]):Math.min(a.mn[2],b.mn[2]);
  ventGlow({id:key+'-gap-'+i,i:13,axis:'z',out:g.out},a.mx[0],b.mn[0],plane,Math.max(a.mn[1],b.mn[1]),Math.min(a.mx[1],b.mx[1]),g.slot);
 }}
 for(const o of candidates){if(!o.raw?.length||o.v11DoorLeafState==='open')continue;const m=/^EX-toilet-garden-V22-(FRONT|REAR)-DOOR-(\\d+)-DARK-UPPER-TRANSOM$/.exec(o.id),end=o.id==='EX-toilet-garden-V22-SHORT-END-DOOR-DARK-UPPER-TRANSOM';if(!m&&!end)continue;
  const b=bounds([o]),axis=end?'x':'z',out=end||m[1]==='FRONT'?-1:1,along=axis==='x'?2:0,pn=axis==='x'?0:2,slot=end?0:4-Number(m[2]);
  const key=o.hopeDoorKey||null;o.hopeWindowLightIdx=14;o.hopeSourceSlot=slot;
  ventGlow({id:o.id,i:14,axis,out},b.mn[along],b.mx[along],out>0?b.mx[pn]:b.mn[pn],b.mn[1],b.mx[1],slot,key);
 }
 // Soft pools remain only beneath the two actual exterior veranda wall fittings.`);
replace(" for(const [slot,x]of [[0,34.955857],[1,36.605857],[2,38.255857]])\n  groundGlow('HOPE-T01-VENT-LIGHT-'+slot,13,slot,x,38.06,.40,.46,.028);\n groundGlow('HOPE-T01-VENT-LIGHT-4',13,4,42.096,36.82,.48,.42,.028);\n for(const [slot,x]of [[1,51.87],[2,52.79],[3,53.71],[4,54.63]])\n  groundGlow('HOPE-T02-TRANSOM-LIGHT-'+slot,14,slot,x,72.42,.38,.36,.022);\n for(const o of candidates)if(/^EX-toilet-garden-V22-(?:FRONT|REAR)-DOOR-\\d+-DARK-UPPER-TRANSOM$/.test(o.id))o.hopeWindowLightIdx=14;\n",'');
replace("window.hopeWindowLightPreview={windows:memo,transmissionAssumed:transmission,status:","window.hopeWindowLightPreview={windows:memo,ventilation,transmissionAssumed:transmission,status:");
fs.writeFileSync(target,source);console.log('Applied lighting v124 lifecycle and support apertures.');
