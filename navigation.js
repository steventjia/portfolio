(() => {
  'use strict';
  const folder = new URL('./', location.href);
  const route = url => url.pathname.split('/').pop() || 'index.html';
  const current = () => new URL(location.href);
  const home = 'index.html';
  const pages = new Map();
  let showing = route(current()), controller, restore, sequence = 0;
  history.scrollRestoration = 'manual';

  function mount() {
    controller = new AbortController();
    const signal = controller.signal;
    const on = (target,type,callback,opts) => target.addEventListener(type,callback,{...opts,signal});
    function watch(callback, opts) {
      const observer = new IntersectionObserver(entries => {
        if (!signal.aborted) callback(entries);
      }, opts);
      signal.addEventListener('abort', () => observer.disconnect());
      return observer;
    }
    const menu = document.querySelector('.nav-toggle');
    const top = document.querySelector('.top');
    const close = () => menu.setAttribute('aria-expanded','false');
    document.querySelector('header .pill').setAttribute('aria-label','Get in touch');
    on(menu,'click',()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true')));
    on(document,'click',e=>{if(!menu.contains(e.target))close()});
    on(document,'focusin',e=>{if(!top.contains(e.target))close()});
    on(document,'keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){close();menu.focus()}});
    soundtrack.bind();
    restore = (showing === home ? mountHome : showing === 'playground.html' ? mountPlayground : mountStudy)({on,watch,signal});
  }

  // Keep the original static URLs usable as direct links. Cache only markup,
  // never live page instances, timers, observers or players.
  function readPage(name) {
    if (!pages.has(name)) {
      const task = fetch(new URL(name,folder)).then(response => {
        if (!response.ok) throw Error('Cannot load '+name);
        return response.text();
      }).catch(error => { pages.delete(name); throw error; });
      pages.set(name, task);
    }
    return pages.get(name);
  }
  async function visit(url, push, y) {
    const request = ++sequence;
    const name = route(url);
    if (name === showing) {
      if (push && location.href !== url.href) history.pushState(null,'',url);
      restore(url.hash, y);
      return;
    }
    try {
      const html = await readPage(name);
      if (request !== sequence) return;
      const next = new DOMParser().parseFromString(html, 'text/html');
      if (!next.querySelector('main#main') || !next.querySelector('.music-toggle')) throw Error('Missing page');
      next.body.querySelectorAll('script,#welcome').forEach(el => el.remove());
      if (push) {
        history.replaceState({y:scrollY},'',location.href);
        history.pushState(null,'',url);
      }
      controller.abort();
      showing = name;
      document.title = next.title;
      document.querySelector('meta[name="description"]').content = next.querySelector('meta[name="description"]').content;
      document.getElementById('study-style').media = name.startsWith('project') ? 'all' : 'not all';
      document.getElementById('tokoplas-style').media = name === 'project6.html' ? 'all' : 'not all';
      document.body.replaceChildren(...next.body.childNodes);
      window.scrollTo({top:0,behavior:'instant'});
      mount();
      restore(url.hash, y);
      const target = document.getElementById(url.hash.slice(1)) || document.querySelector('main');
      target.tabIndex = -1;
      target.focus({preventScroll:true});
    } catch (error) {
      // Preserve standard link navigation if the network or new page fails.
      console.error(error);
      if (request === sequence) location.assign(url);
    }
  }

  document.addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const a = event.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    if (a.getAttribute('href').startsWith('#')) { ++sequence; return; }
    if (event.defaultPrevented) return;
    const url = new URL(a.href);
    if (url.origin !== folder.origin || new URL('.',url).pathname !== folder.pathname ||
        !/^(index|playground|project[1-6])\.html$/.test(route(url))) return;
    event.preventDefault();
    visit(url,true);
  });
  window.addEventListener('popstate', event => {
    document.querySelector('dialog[open]:not(#welcome)')?.close();
    visit(current(),false,event.state?.y);
  });
  // Save a pristine copy before inserting word spans, controls and duplicate logos.
  pages.set(showing, Promise.resolve(document.documentElement.outerHTML));
  if (showing === home) {
    welcomeVisitor();
    document.documentElement.classList.remove('starting');
  }
  else if (showing !== 'playground.html') soundtrack.start();
  mount();
  if (location.hash) {
    if (showing === 'playground.html') { restore(location.hash); return; }
    const initial = location.href;
    const jump = () => { if (initial === location.href) restore(location.hash); };
    window.addEventListener(document.querySelector('#welcome[open]') ? 'portfolio-enter' : 'load', jump, {once:true});
  }
})();
