/* Classic scripts work inside the site's opaque, allow-scripts-only iframe. */
(() => {
  'use strict';
  const files = __HOPE_ASSETS__;
  const payloads = new Map();
  const loading = new Map();
  const models = {school: null, campus: null, select};
  window.hopeWebModels = models;
  window.hopeModelPayload = (kind, value) => payloads.set(kind, value);

  const params = new URLSearchParams(location.search);
  const translations = {
    de: ['Campus wird geladen …', 'Der Campus konnte nicht geladen werden.', 'Das 3D-Modell konnte nicht geladen werden.', 'Erneut versuchen'],
    en: ['Loading the campus…', 'The campus could not be loaded.', 'The 3D model could not be loaded.', 'Try again'],
    fr: ['Chargement du campus…', 'Le campus n’a pas pu être chargé.', 'Le modèle 3D n’a pas pu être chargé.', 'Réessayer'],
    es: ['Cargando el campus…', 'No se pudo cargar el campus.', 'No se pudo cargar el modelo 3D.', 'Volver a intentar']
  };
  const copy = translations[params.get('lang') || 'de'] || translations.en;
  const notice = document.createElement('div');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  notice.style.cssText = 'position:absolute;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:max-content;max-width:90%;text-align:center;background:#122720f5;color:#edfff3;padding:10px 14px;border:1px solid #577769;border-radius:9px;font:500 13px/1.4 system-ui,sans-serif';
  const message = document.createElement('span');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = copy[3];
  retry.style.cssText = 'display:block;margin:8px auto 0;padding:7px 11px;border:1px solid #93b99e;border-radius:5px;background:#243f32;color:#fff;font:inherit';
  // The hidden attribute still controls the retry button when it has author styles.
  const hideRetry = () => { retry.hidden = true; retry.style.display = 'none'; };
  notice.append(message, retry);
  document.getElementById('stage').append(notice);
  let current = null;
  let noticeTimer = 0;
  let campusFailed = false;

  function status(text, action) {
    clearTimeout(noticeTimer);
    notice.hidden = !text;
    message.textContent = text || '';
    retry.onclick = action || null;
    if (action) {
      retry.hidden = false;
      retry.style.display = 'block';
    } else hideRetry();
  }

  function script(src) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.onload = () => { tag.remove(); resolve(); };
      tag.onerror = () => { tag.remove(); reject(new Error('Cannot load ' + src)); };
      tag.src = src;
      document.head.append(tag);
    });
  }

  async function packed(kind, encoding) {
    await script(files[kind][encoding]);
    const encoded = payloads.get(kind);
    payloads.delete(kind);
    if (typeof encoded !== 'string') throw new Error('Missing model payload');
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function readModel(kind) {
    let bytes;
    if (typeof DecompressionStream === 'function' && typeof Blob.prototype.stream === 'function') {
      const compressed = await packed(kind, 'gzip');
      try {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
        bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } catch {
        // Some embedded browsers advertise the API yet cannot decode this format.
        bytes = await packed(kind, 'raw');
      }
    } else {
      bytes = await packed(kind, 'raw');
    }
    if (bytes.length !== files[kind].bytes) throw new Error('Incomplete model payload');
    models[kind] = bytes;
    return bytes;
  }

  function ensure(kind) {
    if (models[kind]) return Promise.resolve(models[kind]);
    if (!loading.has(kind)) {
      loading.set(kind, readModel(kind).finally(() => loading.delete(kind)));
    }
    return loading.get(kind);
  }

  function select(scene) {
    const next = scene === 'rain' || scene === 'energy' ? scene : null;
    if (current === next) return;
    current = next;
    campusFailed = false;
    status();
    if (next && !models.campus) loadCampus();
  }

  async function loadCampus() {
    campusFailed = false;
    status();
    noticeTimer = setTimeout(() => { if (current && !models.campus && !campusFailed) status(copy[0]); }, 200);
    try {
      await ensure('campus');
      if (current) {
        status();
        window.dispatchEvent(new Event('hope-campus-ready'));
      }
    } catch {
      if (current) {
        campusFailed = true;
        status(copy[1], loadCampus);
      }
    }
  }

  async function start() {
    status();
    const spinner = document.getElementById('loader');
    spinner.classList.remove('hidden');
    try {
      await ensure('school');
      await script(files.studio);
    } catch {
      spinner.classList.add('hidden');
      status(copy[2], start);
    }
  }

  start();
})();
