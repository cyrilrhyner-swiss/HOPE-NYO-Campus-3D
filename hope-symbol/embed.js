// Add data-hope-logo to each logo iframe that may open the larger viewer.
(() => {
  'use strict';
  if (document.querySelector('style[data-hope-logo-host]')) return;
  const style = document.createElement('style');
  style.setAttribute('data-hope-logo-host', '');
  style.textContent = `
    dialog[data-hope-logo-dialog] {box-sizing:border-box;width:min(1040px,96vw);height:min(800px,92vh);
      height:min(800px,92dvh);max-width:none;max-height:none;margin:auto;padding:0;overflow:hidden;
      background:#111a17;color:#f5f4e9;border:1px solid #829e8c67;border-radius:15px}
    dialog[data-hope-logo-dialog]::backdrop {background:#07100dd9}
    dialog[data-hope-logo-dialog] iframe {display:block;width:100%;height:100%;border:0}
    dialog[data-hope-logo-dialog] > button {position:absolute;right:8px;top:max(8px,env(safe-area-inset-top));
      width:44px;height:44px;padding:0;border:1px solid #8ea99a7a;border-radius:50%;background:#13271ff2;
      color:#f7f6ee;cursor:pointer;font:400 26px/1 system-ui}
    dialog[data-hope-logo-dialog] > button:focus-visible {outline:2px solid #76d9b5}
    @media(max-width:600px) {dialog[data-hope-logo-dialog] {width:100vw;height:100vh;height:100dvh;border:0;border-radius:0}}
  `;
  document.head.append(style);
  let active = null;
  const send = (frame, type) => frame.contentWindow?.postMessage(
    type === 'hope-logo:available' ? {type,simulations:true} : {type}, '*');

  function open(source, url, simulation) {
    if (active) {
      if (active.source === source) send(source, 'hope-logo:expanded');
      return;
    }
    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') return;
    const language = url.searchParams.get('lang') || 'de';
    const [title, closeLabel] = ({
      en:['Ngarama classrooms','Close viewer'], de:['Klassenzimmer in Ngarama','Ansicht schließen'],
      fr:['Salles de classe à Ngarama','Fermer la visite'], es:['Aulas de Ngarama','Cerrar la visita']
    })[language] || ['Ngarama classrooms','Close viewer'];
    const view = document.createElement('iframe');
    view.id = 'hope-logo-expanded';
    view.title = title;
    if (source.hasAttribute('sandbox')) view.setAttribute('sandbox',source.getAttribute('sandbox'));
    if (source.hasAttribute('referrerpolicy')) view.referrerPolicy = source.referrerPolicy;
    url.searchParams.set('mode','compact');
    if (['rain','sun','air','energy','people'].includes(simulation)) {
      url.searchParams.delete('reveal');
      url.searchParams.set('simulation',simulation);
    } else {
      url.searchParams.delete('simulation');
      url.searchParams.set('reveal','classroom');
    }
    view.src = url.href;
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label',closeLabel);
    close.textContent = '×';
    close.addEventListener('click',() => dialog.close());
    dialog.setAttribute('data-hope-logo-dialog','');
    dialog.setAttribute('aria-label',title);
    dialog.append(view,close);
    document.body.append(dialog);
    try { dialog.showModal(); } catch { dialog.remove(); return; }
    active = {source,view,dialog};
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.addEventListener('close',() => {
      document.documentElement.style.overflow = previousOverflow;
      active = null;
      dialog.remove();
      if (source.isConnected) { source.focus({preventScroll:true}); send(source,'hope-logo:closed'); }
    }, {once:true});
    dialog.addEventListener('click',event => {
      if (event.target === dialog) dialog.close();
    });
    close.focus({preventScroll:true});
    send(source,'hope-logo:expanded');
  }

  window.addEventListener('message',event => {
    const type = event.data?.type;
    if (type === 'hope-logo:close' && active && event.source === active.view.contentWindow) {
      active.dialog.close();
      return;
    }
    if (type !== 'hope-logo:hello' && type !== 'hope-logo:expand') return;
    const source = Array.from(document.querySelectorAll('iframe[data-hope-logo]'))
      .find(frame => frame.contentWindow === event.source);
    if (!source) return;
    const url = new URL(source.src,document.baseURI);
    if (!['http:','https:','file:'].includes(url.protocol)) return;
    const opaque = source.hasAttribute('sandbox') && !source.sandbox.contains('allow-same-origin');
    if (event.origin !== url.origin && !(opaque && event.origin === 'null')) return;
    if (type === 'hope-logo:hello') send(source,'hope-logo:available');
    else open(source,url,event.data.simulation);
  });
})();
