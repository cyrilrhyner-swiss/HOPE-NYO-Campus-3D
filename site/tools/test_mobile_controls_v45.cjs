const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../dist/index.html'),'utf8'),start=html.indexOf('(function installSimulationToolbar(){');
assert(start>0);const src=html.slice(start,html.indexOf('\n})();',start)+6);
const ids=new Map(),events=[],observed=[];
class El{
 constructor(id=''){this.id=id;this.hidden=false;this.attrs={};this.dataset={};this.children=[];this.style={setProperty:(k,v)=>this.attrs[k]=v};this.classes=new Set();this.classList={contains:k=>this.classes.has(k)};this.bottom=0;this.css={display:'block',visibility:'visible'};if(id)ids.set(id,this);}
 setAttribute(k,v){this.attrs[k]=v}
 appendChild(el){this.children.push(el);if(el.id)ids.set(el.id,el)}
 getBoundingClientRect(){return{bottom:this.bottom}}
 focus(){this.focused=true}
}
const main=new El('main');main.dataset.panel='explore';const light=new El('hopeLightButton'),rain=new El('hopeRainButton'),lp=new El('hopeLightPanel'),rp=new El('hopeRainPanel');lp.hidden=rp.hidden=true;
const header=new El();header.bottom=58;const tabs=new El();tabs.bottom=110;const stage=new El();stage.bottom=149;
const document={body:new El(),head:new El(),getElementById:id=>ids.get(id),createElement:()=>new El(),querySelector:q=>({'header':header,'.workspace-tabs':tabs,'.v8-stage':stage}[q]||null)};
const window={addEventListener:(type,fn,capture)=>events.push({type,fn,capture}),visualViewport:{addEventListener(){}}};
const c={window,document,innerWidth:390,getComputedStyle:e=>e.css,Math,Number,MutationObserver:class{constructor(fn){this.fn=fn}observe(el){observed.push(el)}}};vm.createContext(c);vm.runInContext(src,c);
const dock=ids.get('hopeSimulationTools');assert(dock);assert.equal(dock.children.length,2);assert.equal(dock.attrs['--hope-sim-top'],'157px');assert.equal(dock.hidden,false);assert(observed.includes(main)&&observed.includes(lp)&&observed.includes(rp));
lp.hidden=false;window.hopeSimulationToolbar.refresh();assert.equal(light.attrs['aria-expanded'],'true');
const escape=events.find(e=>e.type==='keydown');assert.equal(escape.capture,true);let prevented=false,stopped=false;escape.fn({key:'Escape',preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}});assert(lp.hidden);assert(light.focused);assert(prevented&&stopped);
prevented=stopped=false;escape.fn({key:'Escape',preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}});assert(!prevented&&!stopped,'scene Escape unaffected without preview open');
rp.hidden=false;main.classes.add('v15-photo-frame');window.hopeSimulationToolbar.refresh();assert(dock.hidden&&rp.hidden,'photo review closes and hides simulations');
main.classes.clear();window.hopeSimulationToolbar.refresh();assert(!dock.hidden);assert(rp.hidden,'leaving photos does not reopen simulation panel');
main.dataset.panel='compare';window.hopeSimulationToolbar.refresh();assert(dock.hidden);main.classes.add('panels-closed');window.hopeSimulationToolbar.refresh();assert(!dock.hidden);
stage.bottom=180;events.find(e=>e.type==='resize').fn();assert.equal(dock.attrs['--hope-sim-top'],'188px');
console.log('PASS: phone toolbar stays below stage, photo review hides/closes previews, Escape closes only preview, responsive positioning and ARIA state. DOM mock; no visual test.');
