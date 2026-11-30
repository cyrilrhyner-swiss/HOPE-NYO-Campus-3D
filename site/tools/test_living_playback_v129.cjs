'use strict';
// Runs the canonical controller and movement engine on a clear courtyard fixture.
// Checks playback scheduling and state; no browser/rendering claim.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ids=new Map(),frames=new Map(),documentEvents=new Map();let nextFrame=0,clock=0,clockCost=0,paintCount=0;
class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.listeners={};this.attributes={};this.hidden=false;this.value='';this.checked=false;this.textContent='';this.disabled=false;}
 set id(value){this._id=value;ids.set(value,this);}get id(){return this._id;}
 setAttribute(key,value){this.attributes[key]=String(value);}getAttribute(key){return this.attributes[key]??null;}
 appendChild(){}focus(){}addEventListener(type,callback){(this.listeners[type]??=[]).push(callback);}
 set innerHTML(value){for(const match of value.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const node=new Element(match[1]);node.id=match[2];node.value=match[0].match(/\bvalue="([^"]*)"/)?.[1]||'';}for(const match of value.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const options=[...match[2].matchAll(/<option\b([^>]*)>/g)],selected=options.find(o=>/\bselected\b/.test(o[1]))||options[0];ids.get(match[1]).value=selected?.[1].match(/\bvalue="([^"]*)"/)?.[1]||'';}}
}
for(const id of ['hopeSunPanel','hopeSimulationsButton']){const el=new Element();el.id=id;}
const document={hidden:false,head:new Element(),body:new Element(),getElementById:id=>ids.get(id),createElement:tag=>new Element(tag),querySelectorAll:()=>[],addEventListener:(type,callback)=>{(documentEvents.get(type)||documentEvents.set(type,[]).get(type)).push(callback);}};
let sceneOpen=false,doorState={front:true};
const scene={blocked:()=>false,open(){sceneOpen=true;},close(){sceneOpen=false;},get:()=>({open:sceneOpen,gpu:true}),setScenario(){},setZone(){},refreshObstacles(){},paint(){paintCount++;}};
const context={document,hopeLivingSchoolScene:scene,hopeDoorControls:{getState:()=>doorState},performance:{now:()=>{clock+=clockCost;return clock;}},requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame;},cancelAnimationFrame:id=>frames.delete(id),addEventListener(){},console};context.window=context;vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-living-school.js'),'utf8'),context);
const api=context.hopeLivingSchool,button=ids.get('hopeLivingPlay');
const fire=(id,type='click')=>{for(const fn of ids.get(id).listeners[type]||[])fn({target:ids.get(id)});};
let now=0;function frame(delta=100){now+=delta;const batch=[...frames.values()];frames.clear();for(const fn of batch)fn(now);}
assert(api.applySettings({scenario:'custom',pupils:6,visitors:false,zone:'courtyard',density:'reduced',activity:'gathering',speed:4}));api.open();
const starts=JSON.stringify(api.get().model.agents.map(a=>[a.id,a.x,a.z])),settings=JSON.stringify(api.getSettings());
assert.equal(button.textContent,'Play');assert.equal(button.getAttribute('aria-pressed'),'false');
fire('hopeLivingPlay');frame();frame();assert(api.get().model.time>0);assert.equal(button.textContent,'Pause');assert.equal(button.getAttribute('aria-pressed'),'true');
api.pause();assert.equal(button.textContent,'Resume');assert.equal(frames.size,0);const pausedTime=api.get().model.time;frame(500);assert.equal(api.get().model.time,pausedTime);
fire('hopeLivingPlay');frame();let turns=0;while(api.get().playing&&turns++<2000)frame();assert(turns<2000,'finite gathering finishes');assert(api.get().model.agents.every(a=>a.arrived||a.unreachable));assert.equal(button.textContent,'Replay');assert.equal(frames.size,0);
fire('hopeLivingPlay');assert(api.get().playing);assert.equal(api.get().model.time,0);assert.equal(JSON.stringify(api.get().model.agents.map(a=>[a.id,a.x,a.z])),starts,'Replay restores original population/starts');assert.equal(JSON.stringify(api.getSettings()),settings,'Replay preserves setup');
frame();const before=api.get().model.time;frame(500);assert(api.get().model.time-before<=.600001,'large delayed frame advances at most twelve fixed steps');assert(api.get().model.time-before>0,'bounded frame still advances');assert.equal(frames.size,1,'remaining work yields to the next animation frame');
// A costly clock permits one complete collision step then yields; never a large dt jump.
clockCost=11;const slowBefore=api.get().model.time;frame(500);assert(Math.abs(api.get().model.time-slowBefore-.05)<1e-8,'time budget yields after one fixed step');clockCost=0;
fire('hopeLivingPlay');assert.equal(button.textContent,'Resume');assert.equal(frames.size,0);
// Changing activity keeps current positions and refreshes the paused control.
const positions=JSON.stringify(api.get().model.agents.map(a=>[a.x,a.z]));ids.get('hopeLivingActivity').value='lesson';fire('hopeLivingActivity','change');assert.equal(JSON.stringify(api.get().model.agents.map(a=>[a.x,a.z])),positions);assert.equal(button.textContent,'Resume');
fire('hopeLivingPlay');frame();document.hidden=true;frame();assert(!api.get().playing);assert.equal(button.textContent,'Resume');assert.equal(frames.size,0);document.hidden=false;
// Door edits must still require a fresh obstacle snapshot before any continuation.
doorState={front:false};fire('hopeLivingPlay');assert(!api.get().playing);assert.match(ids.get('hopeLivingStatus').textContent,/Doors changed/);api.restart();assert.equal(button.textContent,'Play');fire('hopeLivingPlay');assert(api.get().playing);
// State fixtures cover the continuous whole-campus activities: arrival is not completion.
const model=api.get().model;model.campus=true;model.requested=model.agents.length;model.routeQueue=[];model.time=12;for(const a of model.agents)a.arrived=true;
for(const activity of ['break','lunch']){model.activity=activity;api.pause();assert.equal(button.textContent,'Resume',activity+' remains continuous after arrival');}
model.activity='gathering';api.pause();assert.equal(button.textContent,'Replay','whole-campus finite arrival allows Replay');model.routeQueue=[model.agents[0]];api.pause();assert.equal(button.textContent,'Resume','queued routes are not complete');
api.close();assert.equal(frames.size,0);assert(!sceneOpen);assert(paintCount>0);
console.log(JSON.stringify({pass:true,completedSmallGathering:true,framesToFinish:turns,replayRetainsStartsAndSettings:true,fixedStepCap:12,budgetMilliseconds:10,doorAndVisibilityGuards:true,continuousCampusActivities:true}));
