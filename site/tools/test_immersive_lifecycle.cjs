'use strict';
// Exercise ownership of asynchronous WebXR results without a device or renderer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../dist/assets/hope-immersive.js'), 'utf8');
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((accept, fail) => {resolve = accept; reject = fail;});
  return {promise, resolve, reject};
};
const flush = async () => {for (let index = 0; index < 24; index++) await Promise.resolve();};

function fixture({available = true} = {}) {
  const ids = new Map(), canvases = [], sessions = [];
  let request, nextSession, document;
  class Element {
    constructor(tag) {this.tagName = tag; this.dataset = {}; this.attributes = {}; this.children = []; this.listeners = new Map(); this.textContent = ''; this.open = false; this.isConnected = true;}
    set id(value) {this._id = value; ids.set(value, this);}
    get id() {return this._id;}
    setAttribute(key, value) {
      this.attributes[key] = String(value);
      if (key === 'id') this.id = value;
      if (key.startsWith('data-')) this.dataset[key.slice(5)] = value;
    }
    set innerHTML(value) {
      this.children = [];
      for (const match of value.matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/g)) {
        const child = new Element(match[1]);
        for (const attr of match[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) child.setAttribute(attr[1], attr[2] || '');
        this.children.push(child);
      }
    }
    querySelector(selector) {
      const attr = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
      return this.children.find(child => attr ? Object.hasOwn(child.attributes, attr[1]) && (attr[2] === undefined || child.attributes[attr[1]] === attr[2]) : child.tagName === selector);
    }
    append(child) {this.children.push(child);}
    addEventListener(type, listener) {if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(listener);}
    removeEventListener(type, listener) {this.listeners.get(type)?.delete(listener);}
    emit(type, extra = {}) {const event = {target:this, preventDefault(){}, stopPropagation(){}, ...extra}; for (const listener of [...(this.listeners.get(type) || [])]) listener(event);}
    showModal() {this.open = true;}
    close() {this.open = false;}
    focus() {document.activeElement = this;}
    getClientRects() {return [1];}
    remove() {this.isConnected = false;}
  }
  function graphics() {
    const stats = {lost:false, deletedBuffers:0, deletedPrograms:0};
    return new Proxy(stats, {get(target, key) {
      if (key in target) return target[key];
      if (key === 'isContextLost') return () => target.lost;
      if (key === 'makeXRCompatible') return async () => {};
      if (key === 'getShaderParameter' || key === 'getProgramParameter') return () => true;
      if (key === 'getExtension') return () => ({loseContext(){target.lost = true;}});
      if (key === 'deleteBuffer') return () => target.deletedBuffers++;
      if (key === 'deleteProgram') return () => target.deletedPrograms++;
      if (key === 'createShader' || key === 'createProgram' || key === 'createBuffer') return () => ({});
      if (/^[A-Z_]+$/.test(key)) return 1;
      return () => {};
    }});
  }
  class Session extends Element {
    constructor() {super('session'); this.frames = new Map(); this.frameNumber = 0; this.endCalls = 0; this.hitResult = null; this.renderState = {};}
    async requestReferenceSpace(type) {return {type};}
    requestHitTestSource() {return this.hitResult?.promise || Promise.resolve({cancel(){}});}
    requestAnimationFrame(callback) {this.frames.set(++this.frameNumber, callback); return this.frameNumber;}
    cancelAnimationFrame(id) {this.frames.delete(id);}
    updateRenderState(state) {Object.assign(this.renderState, state);}
    async end() {this.endCalls++; this.emit('end');}
  }
  const more = new Element('button');
  document = {activeElement:more, body:new Element('body'), querySelector:() => more, createElement(tag) {
    const node = new Element(tag);
    if (tag === 'canvas') {node.gl = graphics(); node.getContext = () => node.gl; canvases.push(node);}
    return node;
  }};
  const events = new Element('window');
  const window = {document, isSecureContext:true, navigator:{}, Float32Array,
    addEventListener:events.addEventListener.bind(events),
    XRWebGLLayer:class {constructor(){this.framebuffer = {};} getViewport(){return {x:0,y:0,width:10,height:10};}},
    hopeSpatialScene:{capture:() => ({meshes:[{raw:new Float32Array([0,0,0,0,1,0, 1,0,0,0,1,0, 0,0,1,0,1,0]),color:[.7,.4,.2],alpha:1}],viewpoints:[{key:'courtyard',eye:[0,1.72,0],yaw:0}]})}
  };
  if (available) window.navigator.xr = {
    isSessionSupported:async () => true,
    addEventListener(){},
    requestSession() {
      if (request) {const pending = request; request = null; return pending.promise;}
      const session = nextSession || new Session(); nextSession = null; sessions.push(session); return Promise.resolve(session);
    }
  };
  vm.runInNewContext(source, {window, Float32Array});
  return {api:window.hopeImmersive, ids, canvases, sessions, Session,
    delayRequest(value){request = value;}, useSession(value){nextSession = value;},
    start(kind){ids.get('hopeImmersivePanel').emit('click', {target:{dataset:{xr:kind}}});}
  };
}

(async () => {
  const unsupported = fixture({available:false}); unsupported.api.open(); await flush();
  assert.equal(unsupported.ids.get('hopeImmersivePanel').querySelector('[data-xr="vr"]').disabled, true);
  unsupported.api.close(); assert.equal(unsupported.api.get().open, false);

  const normal = fixture(); normal.api.open(); await flush(); normal.start('vr'); await flush();
  assert.equal(normal.api.get().active, true); assert.equal(normal.api.get().open, false);
  assert.equal(normal.sessions[0].frames.size, 1);
  const canvas = normal.canvases[0]; canvas.gl.lost = true; canvas.emit('webglcontextlost'); await flush();
  assert.equal(normal.api.get().active, false); assert.equal(normal.api.get().open, true);
  assert.equal(normal.sessions[0].endCalls, 1); assert.equal(normal.sessions[0].frames.size, 0);
  assert.match(normal.ids.get('hopeImmersivePanel').querySelector('[data-session-status]').textContent, /Graphics were interrupted/);
  assert.equal(canvas.gl.deletedBuffers, 1); assert.equal(canvas.gl.deletedPrograms, 1);
  assert.equal(canvas.listeners.get('webglcontextlost').size, 0);
  normal.start('vr'); await flush(); assert.equal(normal.api.get().active, true, 'a new session starts after context loss');
  await normal.sessions[1].end(); await flush(); assert.equal(normal.api.get().active, false);

  const delayed = fixture(); delayed.api.open(); await flush();
  const session = new delayed.Session(), hit = deferred(); session.hitResult = hit; delayed.useSession(session);
  delayed.start('ar'); await flush(); assert.equal(delayed.api.get().active, true);
  await session.end(); await flush();
  let cancelled = 0; hit.resolve({cancel(){cancelled++;}}); await flush();
  assert.equal(cancelled, 1, 'a late hit-test source is cancelled after its session ends');
  assert.equal(delayed.api.get().active, false); assert.equal(session.frames.size, 0);

  const stale = fixture(); stale.api.open(); await flush();
  const pending = deferred(); stale.delayRequest(pending); stale.start('vr'); await flush(); stale.api.close();
  assert.equal(stale.api.get().open, false);
  stale.api.open(); await flush(); stale.start('vr'); await flush(); assert.equal(stale.api.get().active, true);
  const older = new stale.Session(); pending.resolve(older); await flush();
  assert.equal(older.endCalls, 1, 'a cancelled request closes its late session');
  assert.equal(stale.api.get().active, true, 'late cleanup cannot close the newer session');
  await stale.sessions[0].end(); await flush();

  const denied = fixture(); denied.api.open(); await flush();
  const rejection = deferred(); denied.delayRequest(rejection); denied.start('vr'); rejection.reject(Error('Permission denied')); await flush();
  assert.equal(denied.api.get().active, false); assert.equal(denied.api.get().open, true);
  assert.match(denied.ids.get('hopeImmersivePanel').querySelector('[data-session-status]').textContent, /could not start/);
  console.log('PASS: unsupported fallback, XR context-loss recovery, normal end cleanup, late hit-source cancellation, stale request ownership and permission failure.');
})().catch(error => {console.error(error); process.exitCode = 1;});
