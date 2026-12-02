const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const script=id=>{const m=html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'));assert(m,id);return m[1]};
const meshes=[],tube=pts=>pts.flatMap(p=>[...p,0,1,0]);
const nodes={};function element(tag){return {tag,hidden:false,innerHTML:'',dataset:{},listeners:{},setAttribute(){},appendChild(e){if(e.id)nodes[e.id]=e},addEventListener(k,f){this.listeners[k]=f},querySelector(){return null},querySelectorAll(){return []}}}
const document={head:element('head'),body:element('body'),createElement:element,getElementById:id=>nodes[id]||null};
const context={window:{},document,Float32Array,Math,Number,Map,Error};vm.createContext(context);vm.runInContext(script('rainwater-model'),context);
const model=context.window.HopeRainModel;model.init({pushRuntimeMesh:(id,cat,color,alpha,raw)=>{const o={id,cat,color,alpha,raw};meshes.push(o);return o},v17TubeRaw:tube,meshes:[],wake(){}});
const absent=['existing-A-main-RT01','existing-A-main-RT03','existing-A-veranda','existing-B-main','existing-former-kitchen'];
for(const variant of ['A','B']){
 const routes=model.getData().variants[variant].routes;
 for(const id of absent){const r=routes.find(x=>x.id===id);assert(r&&r.drawingAbsent&&!r.modelledConnection&&r.area>0,`${variant} ${id} retained as assumption`);assert(!meshes.some(m=>m.hopeRain?.variant===variant&&m.hopeRain.route===id),`${variant} ${id} has no pipe or flow`)}
 model.setVariant(variant);model.setVisible(true);model.setRainAmount(20);model.setAnimating(true);model.tick(1000);
 assert(!meshes.some(m=>!m.hidden&&absent.includes(m.hopeRain?.route)));
}
assert(meshes.some(m=>m.hopeRain?.variant==='A'&&m.hopeRain.route==='A-veranda-candidate'&&m.hopeRain.kind==='conceptPipe'));
assert(html.includes("v17PipeMesh('RAISED-COLLECTOR','RT01'"),'physical RT01 collector preserved');assert(html.includes("v17PipeMesh('VISIBLE-RIM-UPSTAND','RT03'"),'physical RT03 collector preserved');assert(html.includes("replace('V17-RT02-MAIN-ROOF-COLLECTOR'"),'physical RT02 collector preserved');
model.setExistingSplit(25);for(const variant of ['A','B']){const routes=model.getData().variants[variant].routes;assert(Math.abs(routes.find(r=>r.id==='existing-A-main-RT01').area-182.4*.75)<1e-9);assert(Math.abs(routes.find(r=>r.id==='existing-A-main-RT03').area-182.4*.25)<1e-9);assert(Math.abs(routes.find(r=>r.id==='existing-B-main').area-6.85*28.5)<1e-9)}
vm.runInContext(script('rainwater-ui'),context);context.window.HopeRainUI.init({getData:()=>model.getData(),setVisible(){},getProgress:()=>0,getPaused:()=>false,setVariant:v=>model.setVariant(v)});
const panel=nodes.hopeRainPanel;
for(const variant of ['A','B']){const all=model.getData().variants[variant].routes,candidates=all.filter(r=>r.kind==='candidate'),study=[...candidates,...all.filter(r=>!r.drawingAbsent&&r.area>0&&!candidates.some(c=>c.id===r.id+'-candidate'))];const length=study.reduce((n,r)=>n+r.points.slice(1).reduce((v,p,i)=>v+Math.hypot(...p.map((x,k)=>x-r.points[i][k])),0),0);assert(panel.innerHTML.includes(`<tr><th>${variant}</th><td>${length.toFixed(2)} m</td>`),`${variant} length excludes absent drawings`);}
assert(panel.innerHTML.includes('Levels and connections unverified.'));assert(!panel.innerHTML.includes('data-route="existing-A-main-RT01"'));assert(!panel.innerHTML.includes('data-route="existing-B-main"'));assert(!panel.innerHTML.includes('data-route="existing-A-main-RT03"'));assert(!panel.innerHTML.includes('data-route="existing-A-veranda"'));
for(const variant of ['A','B']){const el={dataset:{act:'variant'+variant},closest(){return this}};panel.listeners.click({target:el});assert(!panel.innerHTML.includes('data-route="existing-B-main"'));assert(!panel.innerHTML.includes('data-route="existing-A-main-RT03"'));assert(!panel.innerHTML.includes('data-route="existing-A-veranda"'));}
console.log('PASS: removed five duplicate conceptual pipe drawings and flow in A/B; retained allocations, other routes, UI warnings and controls.');
