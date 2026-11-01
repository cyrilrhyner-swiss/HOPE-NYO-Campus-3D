/* Headless control contract test. Runs the complete UI IIFE, not a DOM renderer. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const start=html.indexOf('(function hopeVisualLightInit(){'),end=html.indexOf('\n})();',start)+6;
assert(start>0&&end>start,'Complete light UI exists');
class Element{
 constructor(tag,doc){this.tagName=tag;this.doc=doc;this.style={};this.attrs={};this.dataset={};this.listeners={};this.children=[];this.hidden=false;this.value='';this.textContent='';this.classList={contains:c=>(this.attrs.class||'').split(' ').includes(c)};}
 set id(v){this.attrs.id=v;this.doc.ids.set(v,this)}get id(){return this.attrs.id}
 set innerHTML(html){this.children=[];for(const match of html.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){const el=new Element(match[1],this.doc);for(const attr of match[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))el.setAttribute(attr[1],attr[2]||'');this.children.push(el);}}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='value')this.value=v;if(k==='hidden')this.hidden=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,a)=>a.toUpperCase())]=String(v);}
 getAttribute(k){return this.attrs[k]}
 querySelectorAll(q){return this.children.filter(el=>q.startsWith('#')?el.id===q.slice(1):q.startsWith('[')?Object.hasOwn(el.attrs,q.slice(1,-1)):el.tagName===q)}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 appendChild(el){this.children.push(el);return el}
 addEventListener(type,fn){(this.listeners[type]||=[]).push(fn)}
 closest(q){return this.tagName===q?this:null}
 fire(type,target=this){for(const fn of this.listeners[type]||[])fn({target})}
}
function setup(withEngine){
 const document={ids:new Map(),getElementById(id){return this.ids.get(id)||null},createElement(tag){return new Element(tag,this)}};document.head=new Element('head',document);document.body=new Element('body',document);const view=new Element('canvas',document);view.id='view';
 const calls=[],settings={lumens:1500,dimmer:1,count:2},window={addEventListener(){}};if(withEngine)window.hopeLightEngine={getSettings:()=>({...settings}),setSettings:p=>{Object.assign(settings,p);calls.push({...p})}};
 const ctx={window,document,Float32Array,hopeRoomPowers:new Float32Array(15),hopeSceneDaylight:1,redrawNow(){}};vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx,{timeout:2000});
 const panel=document.getElementById('hopeLightPanel'),api=window.hopeVisualLight;
 const click=(key,value)=>{const el=panel.querySelectorAll('[data-'+key+']').find(e=>e.dataset[key]===String(value));assert(el,'UI button '+key+'='+value);panel.fire('click',el)};
 const input=(id,value)=>{const el=panel.querySelector('#'+id);el.value=value;el.fire('input')};
 return {ctx,api,click,input,panel,calls,document};
}
for(const withEngine of[false,true]){
 const {ctx,api,click,input,panel,document}=setup(withEngine);
 assert.equal(api.get().roomLights.length,15);
 assert(api.get().roomLights.every(x=>x===0),'lights initially off');
 assert(panel.hidden,'panel starts closed');document.getElementById('hopeLightButton').fire('click');assert(!panel.hidden);document.getElementById('hopeLightButton').fire('click');assert(panel.hidden);
 click('power',1);assert(api.get().roomLights.every(x=>x===1),'all buildings enabled');
 click('power',0);assert(api.get().roomLights.every(x=>x===0),'all buildings disabled');
 let target=panel.querySelector('#hopeLightTarget');target.value='new';target.fire('change');click('power',1);assert.deepEqual(Array.from(api.get().roomLights),[0,0,0,0,0,0,1,1,1,0,0,0,0,0,0]);
 input('hopeDimmer','40');assert.equal(api.get().settings.dimmer,.4);assert.equal(panel.querySelector('#hopeDimmerValue').textContent,'40 %');
 input('hopeLumens','3200');assert.equal(api.get().settings.lumens,3200);
 click('count',6);assert.equal(api.get().settings.count,6);assert.equal(panel.querySelector('#hopeRoomLumens').textContent,(6*3200*.4).toLocaleString('de-CH')+' lm');click('count',2);assert.equal(api.get().settings.count,2);
 click('room',14);assert.equal(api.get().roomLights[14],1,'T02 individually switched');
 click('light','dark');assert.equal(api.get().brightness,.1);
 const before=JSON.stringify(api.get());api.beginRain();assert.equal(api.get().mode,'dark','rain must not brighten night');assert.equal(api.get().brightness,.1);assert(api.get().roomLights.every(x=>x===1));assert(api.get().raining);assert.equal(ctx.window.hopeRainWeatherActive,true);assert(!panel.querySelector('#hopeRainLightStatus').hidden);
 api.beginRain();api.endRain();assert.equal(JSON.stringify(api.get()),before,'repeated start preserves original state and ending restores it');assert(panel.querySelector('#hopeRainLightStatus').hidden);assert.equal(ctx.window.hopeRainWeatherActive,false);
 input('hopeDimmer','0');api.beginRain();assert.equal(api.get().settings.dimmer,1,'zero dimmer temporarily enabled by rain');api.endRain();assert.equal(api.get().settings.dimmer,0,'zero dimmer restored');
 api.endRain();assert.equal(api.get().settings.dimmer,0,'idempotent ending');
 click('light','normal');api.beginRain();assert.equal(api.get().mode,'dim');assert.equal(api.get().brightness,.35,'day becomes overcast');api.endRain();assert.equal(api.get().mode,'normal');assert.equal(api.get().brightness,1);
}
console.log('PASS: complete light UI, all 15 rooms, proposal-only toggle, dimmer/lumens/count, mobile-safe toggle contract, rain snapshot/restore; both initialization orders. DOM is mocked; no visual QA implied.');
