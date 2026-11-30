/* Reversible review UI for camera-only landmark candidates. */
(function(root){'use strict';
const doc=root.document,bridge=root.hopeCameraFitBridge,math=root.HopePhotoCameraFit;
if(!doc||!bridge||!math||doc.getElementById('hopeCameraFitPanel'))return;
const host=doc.getElementById('v27MoreOptions')||doc.getElementById('v25CornerTools');if(!host)return;
const make=(tag,text,id)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(id)n.id=id;return n;};
const panel=make('section',null,'hopeCameraFitPanel');panel.setAttribute('aria-label','Assisted camera alignment');
const style=make('style');style.textContent='#hopeCameraFitPanel{margin:10px 0;padding:12px;border:1px solid #b8d3ce;border-radius:10px;background:#f0f7f4;color:#224e42}#hopeCameraFitPanel h4{margin:0 0 6px;font-size:13px}#hopeCameraFitPanel p{font-size:11px;line-height:1.5;margin:7px 0}#hopeCameraFitPanel .fitActions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#hopeCameraFitPanel button{min-height:34px;border:1px solid #a9c4b7;border-radius:7px;padding:7px 9px;background:white;color:#245443;font:600 11px system-ui;cursor:pointer}#hopeCameraFitPanel button:disabled{opacity:.45;cursor:default}#hopeCameraFitPanel label{display:flex;align-items:center;gap:7px;font-size:11px}#hopeCameraFitPanel button:focus-visible,#hopeCameraFitPanel input:focus-visible{outline:3px solid #c8a45c;outline-offset:2px}#hopeCameraFitStatus{white-space:pre-line}';doc.head.appendChild(style);
panel.appendChild(make('h4','Assisted camera alignment'));
panel.appendChild(make('p','Use at least eight fixed corner pairs spread across the photograph. Preview the suggested camera, compare the whole building, then keep it as an unsaved adjustment.'));
const actions=make('div');actions.className='fitActions';panel.appendChild(actions);
const button=(text,id,host=actions)=>{const b=make('button',text,id);b.type='button';host.appendChild(b);return b;};
const backup=button('Download recovery file','hopeCameraFitBackup'),fit=button('Fit marked corners','hopeCameraFitRun'),pilot=button('Try reviewed alignment','hopeCameraFitPilot');
const label=make('label'),fov=make('input',null,'hopeCameraFitFov');fov.type='checkbox';label.appendChild(fov);label.appendChild(make('span','Also adjust field of view (requires depth references)'));panel.appendChild(label);
const status=make('p',null,'hopeCameraFitStatus');status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.appendChild(status);
const review=make('div');review.className='fitActions';panel.appendChild(review);const preview=button('Preview candidate','hopeCameraFitPreview',review),restore=button('Return to previous view','hopeCameraFitRestore',review),keep=button('Keep as unsaved adjustment','hopeCameraFitKeep',review);
panel.appendChild(make('p','The fit error compares the marked corners. It does not establish surveyed dimensions or validate hidden details.'));host.appendChild(panel);
let attempt=null,message='',busy=false;
const copy=x=>JSON.parse(JSON.stringify(x));
const samePose=(a,b)=>!!a&&!!b&&a.eye.every((v,i)=>Math.abs(v-b.eye[i])<1e-7)&&Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw)))<1e-7&&['el','dist','fovDeg','rollDeg'].every(k=>Math.abs(a[k]-b[k])<1e-7);
const inputKey=s=>JSON.stringify([s.photoKey,s.aspect,s.standard,s.points]);
const percent=x=>Number.isFinite(x)?(x*100).toFixed(2)+'%':'unavailable';
function state(){try{return bridge.state();}catch(e){return {open:false};}}
function sync(){const s=state();panel.hidden=!s.open;if(!s.open){attempt=null;message='';return;}
 if(attempt&&!busy&&(attempt.photoKey!==s.photoKey||attempt.inputKey!==inputKey(s))){const wasPreview=attempt.previewed;attempt=null;if(wasPreview)bridge.restore();message='Photo or marked corners changed. Fit again to compare a new candidate.';}
 if(attempt?.previewed&&!busy&&!samePose(s.pose,attempt.pose)){attempt=null;bridge.restore();message='Preview cancelled and previous view restored. Keep a candidate before adjusting it manually.';}
 fit.disabled=busy||attempt?.previewed||!Array.isArray(s.points)||s.points.length<8;pilot.hidden=!s.pilot||!Array.isArray(s.pilot.points)||s.pilot.points.length<8;pilot.disabled=busy||!!attempt?.previewed||!!(s.pilot?.reviewed&&samePose(s.pose,s.pilot.candidatePose));backup.disabled=busy;fov.disabled=busy||!!attempt?.previewed;
 preview.disabled=busy||!attempt?.acceptable||!!attempt.previewed;restore.disabled=busy||!attempt?.previewed;keep.disabled=busy||!attempt?.previewed;
 if(attempt){status.textContent=attempt.text+(message?'\n'+message:'')+(attempt.previewed?'\nPreview only. Review doors and roof edges before keeping this camera.':'\nYour current view has not been changed.');}
 else status.textContent=message||(s.pilot?.reviewed&&samePose(s.pose,s.pilot.candidatePose)?'Reviewed alignment loaded. Remaining local differences may come from the drawing geometry. Compare using Original saved camera above.':((s.points?.length||0)+' corner pairs available. Fit marked corners after adding at least eight.'));
}
function compute(usePilot){if(busy)return;const s=state();if(!s.open||attempt?.previewed)return;try{
 const points=usePilot?s.pilot?.points:s.points;if(!points||points.length<8)throw Error('At least eight fixed corner pairs are required.');
 const source=usePilot?'Block A reference corners':'Your marked corners',seed=usePilot&&s.pilot.pose?s.pilot.pose:s.pose,result=usePilot&&s.pilot.candidatePose?{pose:copy(s.pilot.candidatePose),valid:true,warnings:[s.pilot.notes||'Reference camera remains approximate.']}:math.fit({pose:seed,points,aspect:s.aspect,standard:s.standard,options:{fitFov:!!fov.checked,fitRoll:false}}),before=math.score(s.pose,points,s.aspect,s.standard),after=math.score(result.pose,points,s.aspect,s.standard);
 const held=usePilot&&s.pilot.holdout?.length?{before:math.score(s.pose,s.pilot.holdout,s.aspect,s.standard),after:math.score(result.pose,s.pilot.holdout,s.aspect,s.standard)}:null;
 const acceptable=(!held||(held.after.rms<held.before.rms&&held.after.max<=held.before.max))&&result.valid&&Number.isFinite(after.rms)&&after.rms<before.rms*.95&&after.max<=before.max+1e-9;
 const text=source+' · RMS error: '+percent(before.rms)+' → '+percent(after.rms)+' of image height.\nWorst corner: '+percent(before.max)+' → '+percent(after.max)+'.'+(held?'\nIndependent check corners: '+percent(held.before.rms)+' → '+percent(held.after.rms)+'.':'')+(result.warnings.length?'\n'+result.warnings.join(' '):'')+(acceptable?'':'\nThis candidate does not improve both error checks enough. Keep the current view.');
 attempt={photoKey:s.photoKey,inputKey:inputKey(s),baselinePose:copy(s.pose),pose:copy(result.pose),acceptable,previewed:false,text};message='';
 }catch(e){attempt=null;message=e.message;}sync();}
fit.addEventListener('click',()=>compute(false));pilot.addEventListener('click',()=>compute(true));
backup.addEventListener('click',async()=>{if(busy)return;busy=true;sync();try{if(await bridge.backup()===false)throw Error('The recovery file could not be prepared.');message='Recovery file prepared. Keep the downloaded file before continuing.';}catch(e){message=e.message;}finally{busy=false;sync();}});
preview.addEventListener('click',async()=>{const candidate=attempt;if(busy||!candidate?.acceptable||candidate.previewed)return;busy=true;sync();try{
 if(await bridge.backup()===false)throw Error('The recovery file could not be prepared. Preview was cancelled.');const s=state();if(attempt!==candidate||s.photoKey!==candidate.photoKey||inputKey(s)!==candidate.inputKey||!samePose(s.pose,candidate.baselinePose))throw Error('The photo, camera or corners changed while preparing recovery. Fit again.');
 candidate.previewed=true;if(bridge.preview(copy(candidate.pose))===false){candidate.previewed=false;throw Error('The candidate could not be previewed.');}
 }catch(e){message=e.message;if(attempt===candidate&&!candidate.previewed)attempt=null;}finally{busy=false;sync();}});
restore.addEventListener('click',()=>{if(busy||!attempt?.previewed)return;busy=true;try{bridge.restore();attempt=null;message='Previous camera restored.';}catch(e){message=e.message;}finally{busy=false;sync();}});
keep.addEventListener('click',()=>{if(busy||!attempt?.previewed)return;const s=state();if(s.photoKey!==attempt.photoKey||!samePose(s.pose,attempt.pose)){attempt=null;message='The view changed. Fit again.';sync();return;}busy=true;try{if(bridge.keep()===false)throw Error('The draft could not be kept.');attempt=null;message='Kept as an unsaved adjustment. Use Save & Next after your visual review to save it.';}catch(e){message=e.message;}finally{busy=false;sync();}});
bridge.subscribe(sync);sync();
root.hopeCameraFitUI={refresh:sync};
})(typeof globalThis!=='undefined'?globalThis:this);
