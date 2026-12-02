/* WebXR uses a snapshot of the visible campus, with a separate graphics context. */
(function (root) {
 'use strict';
 const doc = root.document;
 const labels = {
  en: {
   title:'Visit in VR or AR', close:'Close', description:'Explore a snapshot of the current model as a life-size visit or a miniature on a flat surface.',
   vr:'Enter VR', ar:'Place in AR', checking:'Checking this device…', supported:'Available on this device', unavailable:'This browser has no compatible device.',
   preview:'The immersive snapshot uses visible geometry, current sections and material colours. Photo textures and animated simulations are available in the main viewer.',
   start:'Starting the immersive visit…', failed:'The immersive session could not start. Check your browser’s device permissions and try again.',
   plane:'Move your device slowly to find a flat surface.', place:'Tap to place the campus.', placed:'Campus placed. Walk around it to explore.',
   walking:'Use your controller’s select button to move to the next viewpoint.', next:'Next viewpoint', reset:'Place again', end:'Exit immersive view',
   courtyard:'Courtyard', entrance:'Entrance', extension:'New classrooms', extensionSite:'Planned classroom site', lost:'Graphics were interrupted. The immersive view has closed. Try starting it again.', garden:'Garden', ended:'The immersive visit has ended.'
  },
  de: {
   title:'Besuch in VR oder AR', close:'Schliessen', description:'Erlebe eine Momentaufnahme des aktuellen Modells in Originalgrösse oder als Miniatur auf einer ebenen Fläche.',
   vr:'VR starten', ar:'In AR platzieren', checking:'Gerät wird geprüft…', supported:'Auf diesem Gerät verfügbar', unavailable:'Dieser Browser hat kein kompatibles Gerät.',
   preview:'Die immersive Momentaufnahme zeigt sichtbare Geometrie, aktuelle Schnitte und Materialfarben. Fototexturen und animierte Simulationen sind im Hauptmodell verfügbar.',
   start:'Immersiver Besuch wird gestartet…', failed:'Der immersive Besuch konnte nicht starten. Prüfe die Geräteberechtigungen im Browser und versuche es erneut.',
   plane:'Bewege das Gerät langsam, um eine ebene Fläche zu finden.', place:'Tippe, um das Schulgelände zu platzieren.', placed:'Modell platziert. Gehe darum herum, um es zu erkunden.',
   walking:'Mit der Auswahltaste des Controllers wechselst du zum nächsten Standpunkt.', next:'Nächster Standpunkt', reset:'Neu platzieren', end:'Immersive Ansicht beenden',
   courtyard:'Innenhof', entrance:'Eingang', extension:'Neue Klassenzimmer', extensionSite:'Geplanter Bauplatz', lost:'Die Grafikdarstellung wurde unterbrochen. Starte die immersive Ansicht erneut.', garden:'Garten', ended:'Der immersive Besuch ist beendet.'
  },
  fr: {
   title:'Visite en VR ou AR', close:'Fermer', description:'Explorez un instantané du modèle actuel en grandeur nature ou sous forme de maquette sur une surface plane.',
   vr:'Entrer en VR', ar:'Placer en AR', checking:'Vérification de cet appareil…', supported:'Disponible sur cet appareil', unavailable:'Ce navigateur ne dispose pas d’appareil compatible.',
   preview:'L’instantané immersif utilise la géométrie visible, les coupes actuelles et les couleurs des matériaux. Les textures photo et simulations animées sont disponibles dans la vue principale.',
   start:'Démarrage de la visite immersive…', failed:'La visite immersive n’a pas pu démarrer. Vérifiez les autorisations de votre navigateur et réessayez.',
   plane:'Déplacez lentement votre appareil pour trouver une surface plane.', place:'Touchez pour placer le campus.', placed:'Campus placé. Déplacez-vous autour pour l’explorer.',
   walking:'Utilisez le bouton de sélection de votre contrôleur pour changer de point de vue.', next:'Point de vue suivant', reset:'Replacer', end:'Quitter la vue immersive',
   courtyard:'Cour', entrance:'Entrée', extension:'Nouvelles salles', extensionSite:'Site des futures salles', lost:'L’affichage graphique a été interrompu. Relancez la visite immersive.', garden:'Jardin', ended:'La visite immersive est terminée.'
  },
  es: {
   title:'Visita en VR o AR', close:'Cerrar', description:'Explora una instantánea del modelo actual a tamaño real o como una maqueta sobre una superficie plana.',
   vr:'Entrar en VR', ar:'Colocar en AR', checking:'Comprobando este dispositivo…', supported:'Disponible en este dispositivo', unavailable:'Este navegador no tiene un dispositivo compatible.',
   preview:'La instantánea inmersiva usa la geometría visible, los cortes actuales y los colores de los materiales. Las texturas fotográficas y las simulaciones animadas están disponibles en la vista principal.',
   start:'Iniciando la visita inmersiva…', failed:'No se pudo iniciar la visita inmersiva. Revisa los permisos del dispositivo en tu navegador e inténtalo de nuevo.',
   plane:'Mueve el dispositivo lentamente para encontrar una superficie plana.', place:'Toca para colocar la escuela.', placed:'Modelo colocado. Camina a su alrededor para explorarlo.',
   walking:'Usa el botón de selección del mando para pasar al siguiente punto de vista.', next:'Siguiente punto de vista', reset:'Colocar de nuevo', end:'Salir de la vista inmersiva',
   courtyard:'Patio', entrance:'Entrada', extension:'Aulas nuevas', extensionSite:'Emplazamiento de las aulas', lost:'Se interrumpió la visualización gráfica. Inicia de nuevo la visita inmersiva.', garden:'Huerto', ended:'La visita inmersiva ha terminado.'
  }
 };
 const text = key => (labels[root.hopeLanguage?.get()] || labels.en)[key];
 let dialog, overlay, returnFocus, session, gl, program, vertexBuffer, frameId;
 let localSpace, hitSource, hitPose, placement, mode, floorOffset = 0, viewpoint = 0, snapshot;
 let prepared, locations, starting = false, ending = false, probeId = 0, returnAfterSession = false;
 let sessionGeneration = 0, sessionEndReason = 'ended', canvas, contextLostHandler;
 const support = {vr:false, ar:false};

 function identity() {
  return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 }
 function multiply(a, b) {
  const result = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
   for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 4; k++) result[col*4+row] += a[k*4+row] * b[col*4+k];
   }
  }
  return result;
 }
 function packMeshes(meshes) {
  let vertices = 0;
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  const entries = meshes.filter(mesh => mesh.raw?.length && mesh.raw.length % 18 === 0 && mesh.alpha >= .12);
  for (const mesh of entries) vertices += mesh.raw.length / 6;
  if (!vertices) throw Error('No visible campus geometry');
  const data = new Float32Array(vertices * 10);
  let write = 0, opaqueCount = 0;
  // Opaque triangles precede translucent glazing. Both share a single buffer.
  entries.sort((a,b) => (a.alpha < .995) - (b.alpha < .995));
  for (const mesh of entries) {
   if (mesh.alpha >= .995) opaqueCount += mesh.raw.length / 6;
   for (let offset = 0; offset < mesh.raw.length; offset += 6) {
    for (let axis = 0; axis < 3; axis++) {
     const value = mesh.raw[offset+axis];
     if (!Number.isFinite(value)) throw Error('Invalid campus coordinate');
     min[axis] = Math.min(min[axis],value);
     max[axis] = Math.max(max[axis],value);
    }
    data.set(mesh.raw.subarray ? mesh.raw.subarray(offset,offset+6) : mesh.raw.slice(offset,offset+6),write);
    data.set(mesh.color,write+6);
    data[write+9] = mesh.alpha;
    write += 10;
   }
  }
  return {data,vertices,opaqueCount,min,max};
 }
 function makeShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
   gl.deleteShader(shader);
   throw Error('Immersive shader could not compile');
  }
  return shader;
 }
 function prepareGraphics() {
  const vertex = makeShader(gl.VERTEX_SHADER,`
   attribute vec3 position;
   attribute vec3 normal;
   attribute vec4 colour;
   uniform mat4 model;
   uniform mat4 viewProjection;
   varying vec4 shade;
   void main(){
    vec3 n=normalize(mat3(model)*normal);
    float light=.5+.5*abs(dot(n,normalize(vec3(-.45,.85,.35))));
    shade=vec4(colour.rgb*light,colour.a);
    gl_Position=viewProjection*model*vec4(position,1.);
   }`);
  const fragment = makeShader(gl.FRAGMENT_SHADER,`
   precision mediump float;
   varying vec4 shade;
   void main(){gl_FragColor=shade;}`);
  program = gl.createProgram();
  gl.attachShader(program,vertex);
  gl.attachShader(program,fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Immersive shader could not link');
  locations = {
   model:gl.getUniformLocation(program,'model'),
   viewProjection:gl.getUniformLocation(program,'viewProjection')
  };
  vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,prepared.data,gl.STATIC_DRAW);
  for (const [name,size,offset] of [['position',3,0],['normal',3,12],['colour',4,24]]) {
   const attribute = gl.getAttribLocation(program,name);
   gl.enableVertexAttribArray(attribute);
   gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,40,offset);
  }
  prepared.data = null;
 }
 function modelMatrix() {
  const model = identity();
  if (mode === 'ar') {
   const scale = .85 / Math.max(prepared.max[0]-prepared.min[0],prepared.max[2]-prepared.min[2]);
   const x = (prepared.min[0]+prepared.max[0])/2;
   const z = (prepared.min[2]+prepared.max[2])/2;
   model[0] = model[5] = model[10] = scale;
   model[12] = -x*scale;
   model[13] = -prepared.min[1]*scale;
   model[14] = -z*scale;
   return multiply(placement||hitPose,model);
  }
  const spot = snapshot.viewpoints[viewpoint];
  const angle = -spot.yaw, c = Math.cos(angle), s = Math.sin(angle);
  model[0] = c; model[2] = -s; model[8] = s; model[10] = c;
  model[12] = -c*spot.eye[0]-s*spot.eye[2];
  model[13] = -(spot.eye[1]-1.72)-floorOffset;
  model[14] = s*spot.eye[0]-c*spot.eye[2];
  return model;
 }
 function render(time, frame) {
  if (!session || ending || frame.session !== session) return;
  if (gl.isContextLost()) {endSession('lost');return;}
  try {
   frameId = session.requestAnimationFrame(render);
   const pose = frame.getViewerPose(localSpace);
   if (!pose) return;
   if (mode === 'ar' && !placement) {
    const nextPose = frame.getHitTestResults(hitSource)
     .map(result=>result.getPose(localSpace))
     .find(candidate=>candidate && candidate.transform.matrix[5] > .85);
    hitPose = nextPose ? new Float32Array(nextPose.transform.matrix) : null;
    setStatus(hitPose ? 'place' : 'plane');
   }
   const layer = session.renderState.baseLayer;
   gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
   if (mode === 'ar') gl.clearColor(0,0,0,0);
   else gl.clearColor(.78,.85,.88,1);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   if (mode === 'ar' && !placement && !hitPose) return;
   gl.useProgram(program);
   gl.enable(gl.DEPTH_TEST);
   gl.disable(gl.CULL_FACE);
   gl.uniformMatrix4fv(locations.model,false,modelMatrix());
   for (const view of pose.views) {
    const viewport = layer.getViewport(view);
    gl.viewport(viewport.x,viewport.y,viewport.width,viewport.height);
    gl.uniformMatrix4fv(locations.viewProjection,false,multiply(view.projectionMatrix,view.transform.inverse.matrix));
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.drawArrays(gl.TRIANGLES,0,prepared.opaqueCount);
    if (prepared.opaqueCount < prepared.vertices) {
     gl.enable(gl.BLEND);
     gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
     gl.depthMask(false);
     gl.drawArrays(gl.TRIANGLES,prepared.opaqueCount,prepared.vertices-prepared.opaqueCount);
     gl.depthMask(true);
    }
   }
  } catch {endSession('failed');}
 }
 function setStatus(key) {
  const message = overlay?.querySelector('[role="status"]');
  if (!message) return;
  const value = text(key);
  if (message.textContent !== value) message.textContent = value;
 }
 function select() {
  if (!session || ending || !snapshot || !overlay) return;
  if (mode === 'ar') {
   if (!placement && hitPose) {placement = new Float32Array(hitPose);setStatus('placed');}
  } else {
   viewpoint = (viewpoint+1)%snapshot.viewpoints.length;
   overlay.querySelector('[data-place]').textContent = text(snapshot.viewpoints[viewpoint].key);
  }
 }
 function cleanup(ownedSession, generation, reason = sessionEndReason) {
  if (generation !== sessionGeneration || (ownedSession && session !== ownedSession)) return;
  sessionGeneration++;
  const previous = session;
  session = null;
  if (previous && frameId) {try {previous.cancelAnimationFrame(frameId);}catch {}}
  frameId = null;
  try {hitSource?.cancel();}catch {}
  hitSource = hitPose = placement = localSpace = null;
  if (canvas && contextLostHandler) canvas.removeEventListener('webglcontextlost',contextLostHandler);
  contextLostHandler = null;
  if (gl) {
   if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
   if (program) gl.deleteProgram(program);
   if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  gl = program = vertexBuffer = snapshot = prepared = canvas = null;
  overlay?.remove();overlay = null;
  starting = ending = false;
  if (returnAfterSession && dialog && !dialog.open) dialog.showModal();
  returnAfterSession = false;
  if (dialog?.open) {
   dialog.querySelector('[data-session-status]').textContent = text(reason);
   paint();
   dialog.querySelector('[data-close]').focus();
  }
 }
 async function endSession(reason = 'ended') {
  if (ending) return;
  const ownedSession = session, generation = sessionGeneration;
  sessionEndReason = reason;
  ending = true;
  if (ownedSession && frameId) ownedSession.cancelAnimationFrame(frameId);
  frameId = null;
  try {await ownedSession?.end();}
  catch { /* Resource cleanup also runs if the device has already disconnected. */ }
  finally {cleanup(ownedSession,generation,reason);}
 }
 async function start(kind) {
  if (starting || ending || session || !support[kind]) return;
  starting = true;mode = kind;viewpoint = 0;floorOffset = 0;sessionEndReason = 'ended';
  const generation = ++sessionGeneration;
  let ownedSession;
  const ownsSession = () => generation === sessionGeneration && session === ownedSession;
  const status = dialog.querySelector('[data-session-status]');
  status.textContent = text('start');paint();
  overlay = doc.createElement('section');
  overlay.id = 'hopeImmersiveOverlay';overlay.setAttribute('translate','no');
  overlay.innerHTML = `<div><strong data-place></strong><p role="status"></p><button type="button" data-next>${text(kind==='ar'?'reset':'next')}</button><button type="button" data-end>${text('end')}</button></div>`;
  doc.body.append(overlay);
  overlay.addEventListener('beforexrselect',event=>{if(event.target.closest('button'))event.preventDefault();});
  overlay.querySelector('[data-next]').onclick = () => {
   if (mode==='ar') {placement=null;setStatus('plane');}
   else select();
  };
  overlay.querySelector('[data-end]').onclick = () => endSession();
  try {
   // The device request stays in the visitor's button activation.
   ownedSession = await root.navigator.xr.requestSession(kind==='ar'?'immersive-ar':'immersive-vr',{
    requiredFeatures:kind==='ar'?['hit-test']:[],
    optionalFeatures:['local-floor','dom-overlay'],domOverlay:{root:overlay}
   });
   if (generation !== sessionGeneration) {try {await ownedSession.end();}catch {} return;}
   session = ownedSession;
   returnAfterSession = true;
   dialog.close();
   ownedSession.addEventListener('end',() => cleanup(ownedSession,generation),{once:true});
   ownedSession.addEventListener('select',() => {if (ownsSession()) select();});
   canvas = doc.createElement('canvas');
   contextLostHandler = event => {
    event.preventDefault();
    if (ownsSession()) endSession('lost');
   };
   canvas.addEventListener('webglcontextlost',contextLostHandler);
   gl = canvas.getContext('webgl',{alpha:true,antialias:true,xrCompatible:true});
   if (!gl) throw Error('WebGL unavailable');
   await gl.makeXRCompatible();
   if (!ownsSession()) return;
   ownedSession.updateRenderState({baseLayer:new root.XRWebGLLayer(ownedSession,gl,{framebufferScaleFactor:.8}),depthNear:.05,depthFar:300});
   let referenceSpace;
   try {referenceSpace = await ownedSession.requestReferenceSpace('local-floor');}
   catch {
    if (!ownsSession()) return;
    referenceSpace = await ownedSession.requestReferenceSpace('local');
    if (ownsSession()) floorOffset = 1.72;
   }
   if (!ownsSession()) return;
   localSpace = referenceSpace;
   if (kind==='ar') {
    const viewer = await ownedSession.requestReferenceSpace('viewer');
    if (!ownsSession()) return;
    const source = await ownedSession.requestHitTestSource({space:viewer});
    if (!ownsSession()) {source.cancel();return;}
    hitSource = source;
   }
   if (!ownsSession()) return;
   snapshot = root.hopeSpatialScene.capture();
   prepared = packMeshes(snapshot.meshes);
   snapshot.meshes = null;
   prepareGraphics();
   overlay.querySelector('[data-place]').textContent = kind==='ar'?'NYO School':text(snapshot.viewpoints[viewpoint].key);
   setStatus(kind==='ar'?'plane':'walking');
   starting = false;
   frameId = session.requestAnimationFrame(render);
  } catch (error) {
   if (generation !== sessionGeneration) return;
   if (session === ownedSession && session) await endSession('failed');
   else cleanup(null,generation,'failed');
  }
 }
 function paint() {
  if (!dialog) return;
  dialog.querySelector('h2').textContent = text('title');
  dialog.querySelector('[data-description]').textContent = text('description');
  dialog.querySelector('[data-preview]').textContent = text('preview');
  dialog.querySelector('[data-close]').textContent = text('close');
  for (const kind of ['vr','ar']) {
   const button = dialog.querySelector('[data-xr="'+kind+'"]');
   button.textContent = text(kind);button.disabled = !support[kind] || starting || !!session;
   dialog.querySelector('[data-support="'+kind+'"]').textContent = text(support[kind]?'supported':'unavailable');
  }
 }
 async function checkSupport() {
  const request = ++probeId;
  const xr = root.isSecureContext && root.XRWebGLLayer && root.navigator.xr;
  if (!xr) {paint();return;}
  const result = await Promise.allSettled(['immersive-vr','immersive-ar'].map(kind=>xr.isSessionSupported(kind)));
  if (request !== probeId) return;
  result.forEach((value,i)=>{support[i===0?'vr':'ar']=value.status==='fulfilled'&&value.value===true;});
  paint();
 }
 function close() {
  if (!dialog) return;
  if (session) {endSession();return;}
  if (starting) cleanup(null,sessionGeneration);
  dialog.close();
  const target=returnFocus?.isConnected&&returnFocus.getClientRects().length ? returnFocus : doc.querySelector('#hopeSimpleToolbar [data-panel="more"]');
  target?.focus({preventScroll:true});
 }
 function open() {
  if (!dialog) {
   dialog = doc.createElement('dialog');dialog.id='hopeImmersivePanel';dialog.setAttribute('translate','no');dialog.setAttribute('aria-labelledby','hopeImmersiveTitle');
   dialog.innerHTML = '<header><h2 id="hopeImmersiveTitle"></h2><button type="button" data-close></button></header><p data-description></p><div class="hope-xr-options"><section><button type="button" data-xr="vr" disabled></button><p data-support="vr"></p></section><section><button type="button" data-xr="ar" disabled></button><p data-support="ar"></p></section></div><p data-preview class="hope-xr-note"></p><p data-session-status role="status"></p>';
   doc.body.append(dialog);
   dialog.querySelector('[data-close]').onclick=close;
   dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
   dialog.addEventListener('click',event=>{const kind=event.target.dataset.xr;if(kind)start(kind);});
   for (const kind of ['keydown','keyup']) dialog.addEventListener(kind,event=>event.stopPropagation());
   root.hopeLanguage?.subscribe(paint);
   root.navigator.xr?.addEventListener('devicechange',checkSupport);
  }
  if (dialog.open) return;
  returnFocus=doc.activeElement;
  dialog.querySelector('[data-session-status]').textContent='';
  paint();dialog.showModal();
  dialog.querySelector('[data-close]').focus();
  checkSupport();
 }
 if (doc) root.addEventListener('pagehide',() => {returnAfterSession = false;endSession();});
 root.hopeImmersive={open,close,get:()=>({open:!!dialog?.open,active:!!session,support:{...support}})};
 root.HopeImmersiveMath={multiply,packMeshes};
})(window);
