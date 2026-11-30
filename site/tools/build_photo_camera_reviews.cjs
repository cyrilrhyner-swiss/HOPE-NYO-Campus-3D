// Reproduce reviewed display candidates without changing calibration source records.
const fs=require('node:fs'),path=require('node:path'),M=require('../dist/assets/hope-photo-camera-fit.js');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),embedded=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const originals=Object.fromEntries(embedded.views.map(v=>[v.photoKey,v]));
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name),'utf8'));
const first=read('photo_fit_block_a_pilot.json'),oblique=read('photo_fit_block_a_oblique_check.json'),refined=read('photo_fit_block_a_refined.json'),blockB=read('photo_fit_block_b_pilot.json');
const build=(source,pose,notes)=>({reviewed:true,originalRecord:originals[source.photoKey],points:source.points,holdout:source.holdout,uncertainValidation:source.uncertainValidation||[],candidatePose:pose,photoSha256:source.photoSha256,notes,report:{before:M.score(source.pose,source.points,source.aspect,false),after:M.score(pose,source.points,source.aspect,false),holdoutBefore:M.score(source.pose,source.holdout,source.aspect,false),holdoutAfter:M.score(pose,source.holdout,source.aspect,false)}});
const records={
 oct26_a_overview:build(first,refined.photos.oct26_a_overview.recommendedPose,'Balanced facade alignment: a standing-height courtyard camera with a 75° lens assumption. Local roof, tree and opening differences remain for later drawing review.'),
 oct26_a_oblique:build(oblique,refined.photos.oct26_a_oblique.recommendedPose,'Second-direction facade check, retaining the reviewed 80° lens. Local proportions and terrain height remain approximate.'),
 oct26_b_overview:build(blockB,blockB.candidatePose,'Standing-height Block B facade alignment, retaining the existing 78° lens. Remaining roof, tree and opening differences belong to a later drawing review.')
};
const cornerFile=path.join(__dirname,'photo_fit_block_a_corner.json');
if(fs.existsSync(cornerFile)){const c=JSON.parse(fs.readFileSync(cornerFile,'utf8'));if(c.accepted===true&&c.reviewed===true)records.oct26_a_corner=build(c,c.candidatePose,c.notes);}
const repair=read('rt03_camera_audit.json');
if(repair.accepted===true&&repair.reviewed===true)records[repair.photoKey]={reviewed:true,originalRecord:originals[repair.photoKey],points:[],holdout:[],candidatePose:repair.candidatePose,photoSha256:repair.photoSha256,notes:repair.notes};
fs.writeFileSync(path.join(__dirname,'../dist/assets/hope-photo-fit-pilots.js'),'/* Reviewed camera display defaults. Personal saved views and drafts keep priority. */\nwindow.hopePhotoFitPilots='+JSON.stringify(records)+';\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(records).map(([key,r])=>[key,r.report?{fitRmsPx:r.report.after.rms*(key==='oct26_a_corner'?1600:1200),heldoutRmsPx:r.report.holdoutAfter.rms*(key==='oct26_a_corner'?1600:1200)}:{restoredPriorCamera:true}]))));
