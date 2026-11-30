'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const script = path.join(__dirname, '../dist/assets/hope-walk-map-v136.js');
const { createProjection, markerPose, isVisible } = require(script);
// Current model-coordinate ranges: [x0,x1,z0,z1], not [x0,z0,x1,z1].
const layout = {
  buildings: [
    {key:'blockA',bounds:[52.533709,58.933709,9,37.5]},
    {key:'blockB',bounds:[15,21.85,8,36.5]},
    {key:'proposal',bounds:[26,46.95,1.459568,12.909568]},
    {key:'kitchenForest',bounds:[-11.57,-1.47,45.18,54.08]},
    {key:'gardenToilet',bounds:[49.689682,55.389682,71.474617,75.474617]}
  ],
  forest:[[-15.87,37.4],[6.7,37.4],[8.3,17],[7.231027,1.235294],[-15.87,2.49805]],
  garden:[24,60],entrance:[12.975,.59]
};
const projection = createProjection(layout);
assert.ok(projection);
const entrance = projection.point(...layout.entrance), garden = projection.point(...layout.garden);
assert.ok(garden[1] < entrance[1], 'garden appears above entrance');
assert.ok(projection.point(55,20)[0] > projection.point(18,20)[0], 'Block A is right of Block B');
const getMarker = forward => markerPose(projection, {eye:[32,1.72,15.7],forward});
assert.equal(getMarker([0,0,1]).angle, 0, '+Z is map-up');
assert.equal(getMarker([1,0,0]).angle, 90, '+X is map-right');
assert.equal(getMarker([0,0,-1]).angle, 180, '-Z is map-down');
assert.equal(getMarker([-1,0,0]).angle, -90, '-X is map-left');
assert.equal(getMarker([0,0,1]).outside, false);
assert.equal(markerPose(projection, {eye:[1000,10,1000],forward:[0,0,1]}).outside, true);
assert.equal(markerPose(projection, {eye:[NaN,0,0],forward:[0,0,1]}), null);
assert.equal(createProjection({}), null);
for(const mode of ['orbit','pan','select']) assert.equal(isVisible(mode,{}),false);
for(const mode of ['walk','fly']) {
  assert.equal(isVisible(mode,{}),true);
  for(const flag of ['simulation','photo','documentHidden']) assert.equal(isVisible(mode,{[flag]:true}),false);
}

// Exercise real DOM handlers and timer lifecycle. Navigation bridge is read-only.
class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.handlers={};this.dataset={};this.hidden=false;this.className='';const classes=new Set();this.classList={contains:x=>classes.has(x),toggle:(x,value)=>{if(value===undefined)value=!classes.has(x);if(value)classes.add(x);else classes.delete(x);return value;},add:x=>classes.add(x),remove:x=>classes.delete(x)};}
  append(...items){items.forEach(x=>this.appendChild(x));}
  appendChild(child){this.children.push(child);child.parentNode=this;return child;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k];}
  addEventListener(k,fn){(this.handlers[k] ||= []).push(fn);}
  dispatch(k,event={}){for(const fn of this.handlers[k]||[])fn(event);}
}
const body=new Element('body'),host=new Element('main');host.id='main';body.appendChild(host);
function find(el,id){if(el.id===id||el.attrs.id===id)return el;for(const child of el.children){const hit=find(child,id);if(hit)return hit;}return null;}
const docEvents={},winEvents={},timers=new Map(),observers=[];let timerId=0;
const document={body,hidden:false,readyState:'complete',getElementById:id=>find(body,id),createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),addEventListener:(k,fn)=>{(docEvents[k]||=[]).push(fn);}};
let pose={mode:'orbit',eye:[32,1.72,15.7],forward:[0,0,1],proposed:true};
let layoutReads=0;
const window={document,hopeCampusNavigation:Object.freeze({pose:()=>structuredClone(pose),mapLayout:()=>{layoutReads++;return structuredClone(layout);}}),setInterval:fn=>{timers.set(++timerId,fn);return timerId;},clearInterval:id=>timers.delete(id),addEventListener:(k,fn)=>{(winEvents[k]||=[]).push(fn);},MutationObserver:class{constructor(fn){observers.push(fn);}observe(){}}};
vm.runInNewContext(fs.readFileSync(script,'utf8'),{window});
const map=window.HOPEWalkMap,aside=find(body,'hopeWalkMap'),toggle=find(body,'hopeWalkMapToggle'),marker=find(body,'hopeWalkMapMarker');
const mutate=()=>observers.forEach(fn=>fn()),tick=()=>[...timers.values()].forEach(fn=>fn());
assert.ok(aside);assert.equal(aside.hidden,true);assert.equal(timers.size,0);
pose.mode='walk';host.classList.add('nav-free');mutate();
assert.equal(aside.hidden,false);assert.equal(timers.size,1);assert.match(marker.attrs.transform,/rotate\(0.0\)/);
const first=map.get().redraws;tick();assert.equal(map.get().redraws,first,'stationary user causes no marker DOM write');
pose.eye[0]+=3;pose.forward=[1,0,0];tick();assert.equal(map.get().redraws,first+1);assert.match(marker.attrs.transform,/rotate\(90.0\)/);
toggle.dispatch('click');assert.equal(map.get().collapsed,true);assert.equal(timers.size,0);assert.equal(find(body,'hopeWalkMapContent').hidden,true);
pose.mode='fly';mutate();assert.equal(timers.size,0,'collapsed map stays asleep after mode change');
toggle.dispatch('click');assert.equal(timers.size,1);assert.equal(toggle.attrs['aria-expanded'],'true');
document.hidden=true;docEvents.visibilitychange.forEach(fn=>fn());assert.equal(timers.size,0);assert.equal(aside.hidden,true);
document.hidden=false;docEvents.visibilitychange.forEach(fn=>fn());assert.equal(timers.size,1);
body.classList.add('simExperienceOpen');mutate();assert.equal(timers.size,0);assert.equal(aside.hidden,true);
body.classList.remove('simExperienceOpen');mutate();assert.equal(timers.size,1);
host.classList.add('comparing');mutate();assert.equal(timers.size,0);host.classList.remove('comparing');mutate();assert.equal(timers.size,1);
pose.eye=[500,20,500];tick();assert.equal(aside.dataset.outside,'true');
pose.mode='orbit';host.classList.remove('nav-free');mutate();assert.equal(timers.size,0);assert.equal(aside.hidden,true);
assert.equal(layoutReads,1,'model footprints are read only once, never per animation frame');
winEvents['hope:scene-ready'].forEach(fn=>fn());assert.equal(layoutReads,1,'ready event cannot duplicate mounted map');
console.log('Walk/Fly map: projection, direction, off-map position, read-only bridge and timer lifecycle passed.');
