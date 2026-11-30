'use strict';
// Rebuild after the checked photo ledger changes. No runtime fetch or storage.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),ledger=JSON.parse(fs.readFileSync(path.join(root,'docs/qa/photo-positioning-audit-81.json'),'utf8'));
const rows=ledger.photos.filter(p=>p.active!==false),counts=Object.fromEntries(['good','needs_work','unverified'].map(status=>[status,rows.filter(p=>p.status===status).length]));
assert.equal(rows.length,ledger.denominator);assert.deepEqual(counts,ledger.counts);assert.equal(new Set(rows.map(p=>p.key)).size,rows.length);
const percent=counts.good/rows.length*100;assert.equal(percent,ledger.confirmedGoodPercent);
const manual=JSON.parse(fs.readFileSync(path.join(root,'docs/qa/photo-manual-review-de.json'),'utf8'));
const changedCameraKeys=new Set(Object.entries(ledger.savedCameraImport?.records||{})
 .filter(([,record])=>record.effect==='changed_view').map(([key])=>key));
const cameraBasis=changedCameraKeys.size
 ?changedCameraKeys.size+' saved camera angles were updated. The totals reflect the last visual checks.'
 :'';
const openRows=rows.filter(row=>row.status!=='good');
for(const row of openRows)for(const field of ['title','reference','start','check']){
 assert(manual[row.key]?.[field]?.trim(),row.key+' requires a manual alignment '+field);
}
const data={date:ledger.date,total:rows.length,counts,percent,cameraBasis,photos:Object.fromEntries(rows.map(p=>[p.key,{
 status:p.status,reason:p.reasonAfter||p.reason||'',...(p.status==='good'?{}:{manual:manual[p.key]}),
 ...(changedCameraKeys.has(p.key)?{previousVisualReview:true}:{})
}]))};
const manualEnglish={
  "oct26_office_tank": {
    "title": "Block A office and RT03",
    "start": "Align the tip of the upper blue roof edge and the base of the mint-green corner column where it meets the dark plinth. Then use the right edge of the blue office window.",
    "check": "The window, office door and wall light line up better from the adjusted viewpoint. Distances to the corner column would help position the roof edge and RT03."
  },
  "wa27_0015": {
    "title": "Classroom facing the woods",
    "start": "Trees are visible through the windows on the left. First align this side facing the woods and the corner of the blackboard on the right.",
    "check": "Check the wooden cabinet to the right of the blackboard. A photo of the entrance or a room identifier would be the best way to confirm the exact classroom number."
  },
  "wa27_0021": {
    "title": "Kitchen entrance with blue doors",
    "start": "Align the top and bottom corners of the door frame on the right. Then use the foot of the rear green canopy post.",
    "check": "Compare the red diagonal brace on the middle green post with the photo. Then check the distance between the two blue roof edges."
  },
  "wa27_0022": {
    "title": "Drain inside the kitchen",
    "start": "The suggested angle follows both channel edges and the floor joint at the back. Also check where the brick wall on the left meets the rear wall.",
    "check": "A second interior view or a dimensioned floor plan is needed to locate the two blue doors precisely."
  },
  "wa27_0025": {
    "title": "Block A seen from the garden",
    "start": "Align both roof tips on the brick end wall and the ends of its dark plinth. Check the top edge of the blue office window at the corner.",
    "check": "A second photo from the same spot that includes a corner of toilet block T01 would help locate the camera."
  },
  "b": {
    "title": "Block B steps and RT01",
    "start": "Align the top and base of the tall mint-green corner column. Then use the three visible step edges.",
    "check": "Check the blue roof edge opposite and the entire stone base of RT01. The tree in the foreground should leave the building corner visible."
  },
  "p_0515_0025": {
    "title": "Block B seen through the plants",
    "start": "Start with the mint-green column about one third of the way across from the left edge of the image. Then match the two blue roof edges to its left.",
    "check": "Check the distance between the shorter canopy edge and the column. Use the plants only as a guide."
  },
  "p_0515_0029": {
    "title": "Blue roof edges seen from the woods",
    "start": "First identify the correct classroom using a second photograph. Then align the high roof edge and the lower blue canopy edge on the right.",
    "check": "Several window bays look alike. A marked window or a wider photo from the same spot would clarify the position."
  },
  "p_0515_0039": {
    "title": "Main entrance with the gate open",
    "start": "The two concrete pillars and the two more distant blue roof edges now line up better.",
    "check": "The nearer roof tip should be outside the frame on the right. Distances from the gate pillars to the mint-green building corner and the flowering tree would help refine the alignment."
  },
  "p_0515_0043": {
    "title": "Block B seen from the entrance",
    "start": "Compare both concrete pillars from top to bottom. Then check the base of the wooden pole and the upper left corner of the banner above the fence.",
    "check": "The nearer mint-green corner of Block B sits too far to the left in the model. WA0071 shows the same corner from the courtyard. One distance from each pillar base to this corner would help locate it."
  },
  "p_0515_0046": {
    "title": "Partly hidden roof at the edge of the woods",
    "start": "Look for the dark stump with two trunk ends to the right of the image centre, the smooth trunk on the left and the sunlit patch of ground below.",
    "check": "A narrow black ribbed strip is visible between the trunks on the right. A wider photo showing the possible tank together with the roof edge or the fence would help pinpoint the location."
  },
  "p_0515_0047": {
    "title": "Woodland fence with blue posts",
    "start": "Align the caps and bases of the three blue posts in front. The reddish mark appears on at least two posts.",
    "check": "Also check the two blue roof strips on the left. A photo following the fence line to an identifiable corner or building would clarify the exact location."
  },
  "p_0515_0058": {
    "title": "Gate and Block B seen from above",
    "start": "The open entrance is visible between the pillars. Use the base of the left pillar and the upper left corner of the banner as reference points. Foliage hides the base of the second pillar.",
    "check": "Follow the long blue roof edge of Block B. It recedes to the left in the photo and to the right in this model view. A distance from each gate pier to the same building corner would help resolve the difference."
  },
  "p_0515_0075": {
    "title": "Roof seen from the edge of the woods",
    "start": "Look for the gnarled stump, the low dark root to its right and the base of the multistemmed tree. All three are also visible in WA0071.",
    "check": "Check the narrow blue strip of roof on the far right. The root positions in the model are approximate."
  },
  "p_0518_0040": {
    "title": "Front of the former kitchen and storeroom",
    "start": "WA0040 and WA0042 were taken from almost the same spot. Compare the blue door and the window on the right with the second view.",
    "check": "The lower roof edge and the side plinth line up better. A distance measured from the front corner of the building to the side column would help position the column, ramp and step."
  },
  "oct26_video_rt02_trees": {
    "title": "RT02 by the storeroom and tree line",
    "start": "Use the foot of TR07, the wide trunk about 62% of the way across the image from the left.",
    "check": "Use the other courtyard views to compare RT02 and the storage corner. This angle is provisional."
  }
};
const source=String.raw`/* Published visual positioning review, generated from the checked photo ledger.
   Camera saves and local adjustments never change these review results. */
(function(root){'use strict';
 const data=__DATA__,labels={good:'Position checked',needs_work:'Needs adjustment',unverified:'Not yet verified'};
 for(const row of Object.values(data.photos)){
  if(row.manual)Object.freeze(row.manual);
  Object.freeze(row);
 }
 Object.freeze(data.photos);Object.freeze(data.counts);Object.freeze(data);
 const statusFor=key=>data.photos[key]?{...data.photos[key],active:true,label:labels[data.photos[key].status]}:{status:'reference',active:false,label:'Reference only · not counted',reason:'Archived references and measurement images are outside the positioning total.'};
 // Only the displayed hints use the English source text. The published review records keep their original wording.
 const manualEnglish=__HINTS__;
 const doc=root.document,bridge=root.hopeCameraFitBridge,dock=doc?.getElementById('v27ReviewDock');
 let panel=null,status=null,manualHelp=null,firstPoint=null,holdout=null,listLink=null,photoKey=null;
 function sync(){
  if(!panel)return;
  const state=bridge.state(),item=statusFor(state.photoKey);
  panel.hidden=!state.open;panel.dataset.quality=item.status;
  status.textContent=item.previousVisualReview?'Previous visual review · '+item.label:'Published: '+item.label;status.title=item.reason;
  manualHelp.hidden=!item.manual;
  if(photoKey!==state.photoKey){
   photoKey=state.photoKey;
   manualHelp.open=false;
   firstPoint.textContent=manualEnglish[photoKey]?.start||item.manual?.start||'';
   holdout.textContent=manualEnglish[photoKey]?.check||item.manual?.check||'';
   if(listLink){const href='photo-abgleich.html'+(item.manual?'#'+photoKey:'');listLink.href=root.hopeLanguage?.linkForLanguage(href)||href;}
  }
 }
 root.hopePhotoPositionReview=Object.freeze({data,statusFor,refresh:sync});
 if(!doc||!dock||!bridge?.subscribe||doc.getElementById('hopePositionReview'))return;
 const make=(tag,text,id)=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(id)e.id=id;return e;};
 const style=make('style');style.id='hopePositionReviewStyle';
 style.textContent='#hopePositionReview{display:block;box-sizing:border-box;max-width:100%;margin:2px 0 9px;padding:7px 9px;border:1px solid #cfdbcf;border-radius:7px;background:#f3f7ef;color:#355947;font:11px/1.35 system-ui;overflow-wrap:anywhere}#hopePositionReview[hidden]{display:none}#hopePositionReview .hope-position-summary{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap}#hopePositionReview strong{font-size:12px;color:#245b42}#hopePositionStatus{display:block;margin-top:2px;font-size:10px;color:#506a59}#hopePositionReview[data-quality=needs_work] #hopePositionStatus{color:#795817}#hopePositionReview[data-quality=unverified] #hopePositionStatus,#hopePositionReview[data-quality=reference] #hopePositionStatus{color:#596b64}@media(max-width:700px){#hopePositionReview{margin-bottom:6px;padding:6px 8px}}';
 style.textContent+='#hopeManualPhotoHint{margin-top:5px;font-size:12px}#hopeManualPhotoHint[hidden]{display:none}#hopeManualPhotoHint summary{cursor:pointer;font-weight:650}#hopeManualPhotoHint p{margin:5px 0 0;line-height:1.4}.hope-manual-link{display:inline-flex;align-items:center;min-height:32px;color:#215d48;text-decoration:underline;font-size:12px;font-weight:650}.v28-gallery-head .hope-manual-link{font-size:14px;min-height:38px}';
 style.textContent+='#hopePositionCameraBasis{display:block;margin:2px 0;color:#506a59}';
 doc.head.appendChild(style);
 panel=make('div',null,'hopePositionReview');panel.setAttribute('role','note');panel.setAttribute('aria-label','Published photo-positioning review');
 panel.title='Published visual review ('+data.date+'). Good means a useful approximate position, not exact measurements. Saved cameras and your local adjustments are separate and do not update this review.';
 const summary=make('span');summary.className='hope-position-summary';
 const percent=Number.isInteger(data.percent)?String(data.percent):String(Number(data.percent.toFixed(2)));
 summary.appendChild(make('strong',percent+'% good','hopePositionPercent'));summary.appendChild(make('span',data.counts.good+'/'+data.total+' photos','hopePositionCount'));
 panel.appendChild(summary);
 if(data.cameraBasis)panel.appendChild(make('span',data.cameraBasis,'hopePositionCameraBasis'));
 status=make('span',null,'hopePositionStatus');panel.appendChild(status);
 manualHelp=make('details',null,'hopeManualPhotoHint');
 firstPoint=make('p',null,'hopeManualPhotoStart');holdout=make('p',null,'hopeManualPhotoCheck');
 manualHelp.appendChild(make('summary',"Reference points for alignment"));
 manualHelp.appendChild(firstPoint);manualHelp.appendChild(holdout);panel.appendChild(manualHelp);
 if(/^https?:$/.test(root.location?.protocol||'')){
  listLink=make('a','Photos to review ('+(data.total-data.counts.good)+')','hopeManualPhotoList');
  listLink.className='hope-manual-link';listLink.href='photo-abgleich.html';listLink.setAttribute('data-hope-language-link','');
  panel.appendChild(listLink);
  const galleryHead=doc.querySelector('.v28-gallery-head > div');
  if(galleryHead){
   const galleryLink=make('a',"Photos still to align and reference points");
   galleryLink.href='photo-abgleich.html';galleryLink.className='hope-manual-link';galleryLink.setAttribute('data-hope-language-link','');
   galleryHead.appendChild(galleryLink);
  }
 }
 const heading=dock.querySelector('.compare-heading');if(heading?.parentNode===dock)dock.insertBefore(panel,heading.nextSibling);else dock.prepend(panel);
 bridge.subscribe(sync);sync();
})(typeof window!=='undefined'?window:globalThis);
`;
const output=source.replace('__DATA__',()=>JSON.stringify(data)).replace('__HINTS__',()=>JSON.stringify(manualEnglish));
fs.writeFileSync(path.join(root,'dist/assets/hope-photo-position-review.js'),output);
console.log('Generated photo positioning review: '+counts.good+'/'+rows.length+' ('+percent+'%).');

const app=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const thumbnails=JSON.parse(app.match(/^const v28PhotoThumbnails=(\{[^\n]+\});/m)[1]);
for(const match of app.matchAll(/^[ \t]*Object\.assign\(v28PhotoThumbnails,(\{[^\n]+?\})\);/gm)){
 Object.assign(thumbnails,JSON.parse(match[1]));
}
const escape=text=>String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function thumbnail(key){
 const src=thumbnails[key];
 assert(src && fs.existsSync(path.join(root,'dist',src)),key+' needs its gallery thumbnail');
 return src;
}
function card(row){
 const hint=manualEnglish[row.key];
 assert(hint?.title && hint.start && hint.check, row.key+' needs English display text for the alignment card');
 const reference=manual[row.key].reference.replace('Oktober · Gartenansicht','October garden view').replace('Oktober · Standbild aus dem Video','October video still').replace('Oktober','October').replace('15. Mai','15 May').replace('18. Mai','18 May').replace('Mai','May');
 const thumb=thumbnail(row.key);
 const key=escape(row.key);
 const image='<img alt="" src="'+escape(thumb)+'" width="160" height="104" loading="lazy" decoding="async">';
 const cameraNote=changedCameraKeys.has(row.key)?'\n <p class="camera-note">Saved camera updated. The field check remains open.</p>':'';
 return `<article id="${key}" class="card">
 <div class="card-head">${image}<div><p class="reference">${escape(reference)}</p><h3>${escape(hint.title)}</h3></div></div>${cameraNote}
 <dl><dt>Align first</dt><dd>${escape(hint.start)}</dd><dt>Then check</dt><dd>${escape(hint.check)}</dd></dl>
 <a class="open" data-hope-language-link href="./?align=${encodeURIComponent(row.key)}">Open comparison<span class="sr-only"> · <span>${escape(hint.title)}</span></span></a>
</article>`;
}
const referenceFirst=openRows.filter(r=>r.status==='unverified'||manual[r.key].needsReference===true);
const refKeys=new Set(referenceFirst.map(r=>r.key));
const adjustRows=openRows.filter(r=>!refKeys.has(r.key));
function section(id,title,items){
 return items.length?`<section id="${id}" aria-labelledby="${id}-title"><h2 id="${id}-title">${title}</h2><div class="cards">${items.map(card).join('\n')}</div></section>`:'';
}
// A single site visit can supply a reference for several photos. As each view is
// signed off, remove its link and hide any field task that no longer has a photo.
const fieldVisits = [
 {place:'Main gate', photo:{src:'assets/gate-survey-wa0043.webp', caption:'A and B mark the starting points. C marks the roof tip above the destination. Both distances end at the foot of the mint-green corner behind the banner.'}, tasks:[
  {keys:['p_0515_0039','p_0515_0043','p_0515_0058'], instruction:'Take two horizontal measurements. Start at the inside street-facing corner at the foot of each gate pillar and measure to the same mint-green corner of Block B, at the veranda end nearest the road. Mark all three points on a photo.'}
 ]},
 {place:'Woodland fence', tasks:[
  {keys:['p_0515_0029','p_0515_0046','p_0515_0047'], instruction:'Take overlapping photos from a known fence corner to the blue posts and the forked stump. Include the roof and a recognisable classroom window where they come into view.'},
  {keys:['p_0515_0075'], instruction:'Measure from the broad forked trunk in WA0075 to two fixed points, such as the woodland-side gate pillar and the nearest corner of Block B. Mark the points in one photo.'}
 ]},
 {place:'Block B', tasks:[
  {keys:['b'], instruction:'Measure the height of each blue roof edge from the same ground level. Mark both ends of the measurements on a side view that also shows the entrance steps and RT01.'},
  {keys:['wa27_0015'], instruction:'Note the classroom number. From its numbered entrance, photograph the timber cupboard and the exit facing the woods together.'}
 ]},
 {place:'Block A garden', tasks:[
  {keys:['wa27_0025','oct26_office_tank'], instruction:'From the garden, take overlapping views from one spot showing the office corner, RT03 and the nearest corner of toilet block T01.'}
 ]},
 {place:'Kitchen', tasks:[
  {keys:['wa27_0021'], instruction:'Photograph the entrance from the side so that both roof edges, the blue door frame and the feet of the green posts are visible together.'},
  {keys:['wa27_0022'], instruction:'From just outside the kitchen, photograph both blue door frames, the drain and the rear wall corner together. If the door blocks the view, add a second photo from inside.'}
 ]},
 {place:'RT02 by the storeroom', tasks:[
  {keys:['oct26_video_rt02_trees'], instruction:'Take one uncropped landscape photo from several metres to the side of the video position. Include the tank lid and base, both tree bases, the green storeroom corner and the roof edge. Mark where you stood on the plan.'}
 ]}
];
const openKeys=new Set(openRows.map(row=>row.key));
const fieldCodes={oct26_office_tank:'RT03',oct26_video_rt02_trees:'RT02',b:'WA0067'};
function fieldLink(key){
 const code=fieldCodes[key]||'WA'+key.split('_').pop();
 return `<a href="#${escape(key)}"><img src="${escape(thumbnail(key))}" width="80" height="53" loading="lazy" decoding="async" alt=""><span translate="no">${escape(code)}</span></a>`;
}
const visitItems=fieldVisits.map(({place,tasks,photo})=>{
 const current=tasks.map(task=>({...task, keys:task.keys.filter(key=>openKeys.has(key))})).filter(task=>task.keys.length);
 if(!current.length)return '';
 const instructions=current.map(task=>`<p>${escape(task.instruction)}</p><div class="field-photos">${task.keys.map(fieldLink).join('')}</div>`).join('');
 const figure=photo?`<figure><img src="${escape(photo.src)}" width="1345" height="650" loading="lazy" decoding="async" alt=""><figcaption>${escape(photo.caption)}</figcaption></figure>`:'';
 return `<li${photo?' class="field-illustrated"':''}><div><h3>${escape(place)}</h3>${instructions}</div>${figure}</li>`;
}).join('');
const languageCatalogs=app.split('\n').filter(line=>line.startsWith('<script type="application/x-hope-lazy" data-hope-group="language')).join('\n');
const page=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Photo alignment · HOPE</title>
<style>
:root{color-scheme:light;font-family:system-ui,-apple-system,sans-serif;color:#183e33;background:#f3f5ef}
*{box-sizing:border-box}
body{margin:0}main{max-width:1120px;margin:auto;padding:24px clamp(16px,4vw,40px) 56px}
a{color:#175844}a:focus-visible,summary:focus-visible{outline:3px solid #2b775c;outline-offset:3px}
nav a{display:inline-flex;align-items:center;min-height:44px;font-size:.95rem;font-weight:650}
h1{margin:16px 0 8px;font-size:clamp(1.9rem,4vw,3rem);letter-spacing:-.045em}
h2{font-size:1.23rem;margin:26px 0 12px;letter-spacing:-.018em}
p,ol{line-height:1.55}.summary{max-width:64ch;margin:0 0 14px}
.field-list .field-illustrated{grid-column:1/-1;display:grid;grid-template-columns:minmax(200px,1fr) minmax(0,1.9fr);gap:18px}.field-illustrated figure{margin:0}.field-illustrated figure img{display:block;width:100%;height:auto;border-radius:5px}.field-illustrated figcaption{font-size:.86rem;line-height:1.45;margin-top:5px;color:#3d5850}.camera-help{margin:14px 0}.camera-help summary{font-weight:650;cursor:pointer;padding:8px 0}.field-list{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}.field-list>li{background:white;border:1px solid #d6e1d7;border-radius:10px;padding:14px}.field-list h3{margin:0}.field-list p{font-size:.94rem;margin:7px 0}.field-photos{display:flex;flex-wrap:wrap;gap:7px}.field-photos a{display:grid;gap:2px;text-align:center;font:600 .78rem/1.5 system-ui}.field-photos img{width:72px;height:46px;object-fit:cover;border-radius:4px}.steps{max-width:75ch;padding-left:1.25rem;margin:0 0 13px}.steps li+li{margin-top:5px}
.groups{display:flex;flex-wrap:wrap;gap:8px 18px;margin:5px 0 0}
.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.card{display:flex;flex-direction:column;align-items:flex-start;gap:12px;background:#fff;border:1px solid #d6e1d7;border-radius:14px;padding:14px;scroll-margin-top:12px}
.card:target{border-color:#257155;box-shadow:0 0 0 2px #b6d3c5}
.card-head{display:flex;align-items:center;gap:12px;min-height:76px}
.card-head img{object-fit:cover;border-radius:7px;width:112px;height:76px;background:#e8eee6}
h3{font-size:1.03rem;line-height:1.26;margin:4px 0 0}
.reference{color:#4b635a;font-size:.84rem;line-height:1.3;margin:0}
.camera-note{color:#4b635a;font-size:.88rem;line-height:1.35;margin:0}
dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:7px 10px;font-size:.94rem;line-height:1.4;margin:0 0 1px}
dt{font-weight:700}dd{margin:0}
.open{margin-top:auto;display:inline-flex;align-items:center;min-height:44px;padding:8px 13px;border-radius:8px;background:#205d49;color:white;font-weight:650;text-decoration:none}
.open:hover{background:#184839}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media(max-width:690px){.field-list .field-illustrated{display:block}.field-illustrated figure{margin-top:12px}.cards{grid-template-columns:1fr}.card-head img{width:96px;height:66px}.card-head{min-height:66px}}
@media print {
 @page{margin:12mm}
 body{background:white;color:black}main{max-width:none;padding:0}
 main>nav,main>h1,main>.summary,main>.camera-help,main>section:not(#field-checks){display:none}
 #field-checks h2{margin-top:0}.field-list{display:block}.field-list>li{break-inside:avoid;border:0;border-bottom:1px solid #bbb;border-radius:0;padding:8px 0}
 .field-list .field-illustrated{display:grid;grid-template-columns:1fr 1.1fr}.field-illustrated figure{margin:0}
 .field-photos a{color:black;text-decoration:none}.field-photos img{width:64px;height:40px}
}
</style>
<link rel="stylesheet" href="assets/hope-language.css?rev=text-fit-1">
${languageCatalogs}
<script defer src="assets/hope-photo-alignment-labels.js?rev=r39-camera-import"></script>
<script defer src="assets/hope-language.js?rev=text-fit-1"></script>
</head>
<body><main>
<nav aria-label="Campus" class="groups"><a data-hope-language-link href="./">Back to the 3D campus</a><a data-hope-language-link href="photo-geometry.html">Compare all ${data.total} photos</a><div data-hope-language-menu></div></nav>
<h1>Photos awaiting alignment</h1>
<p class="summary"><strong>${openRows.length} of ${data.total} views still need alignment.</strong> Each card opens the matching photo and camera view.</p>
${cameraBasis?'<p class="summary">'+escape(cameraBasis)+'</p>':''}
<details class="camera-help"><summary>Adjust a camera in the model</summary>
<ol class="steps">
<li>Open a comparison and line up the first landmarks. Under “More options”, choose the suggested angle if one is available.</li>
<li>Move the camera in 0.1 m steps for fine adjustments. Adjust the lens angle, then check the second landmark.</li>
<li>Choose “Save view” when the landmarks line up. You can download your saved camera angles as a JSON file.</li>
</ol></details>
<nav class="groups" aria-label="Alignment groups">${visitItems?'<a href="#field-checks">On-site photo checklist</a>':''}${adjustRows.length?'<a href="#feinabgleich">Fine adjustments ('+adjustRows.length+')</a>':''}${referenceFirst.length?'<a href="#referenzpunkt">Identify a landmark first ('+referenceFirst.length+')</a>':''}</nav>
${visitItems?`<section id="field-checks" aria-labelledby="field-title"><h2 id="field-title">On-site photo checklist</h2>
<p class="summary">Choose a photo below for its comparison card and camera notes. You can print this list for the site visit.</p><ul class="field-list">${visitItems}</ul></section>`:''}
${section('feinabgleich','Fine adjustments',adjustRows)}
${section('referenzpunkt','Identify a landmark first',referenceFirst)}
</main></body></html>
`;
fs.writeFileSync(path.join(root,'dist/photo-abgleich.html'),page);
