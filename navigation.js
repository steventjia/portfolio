(() => {
 const menu = document.querySelector('.nav-toggle');
 const top = document.querySelector('.top');
 const close=()=>menu.setAttribute('aria-expanded','false');
 document.querySelector('header .pill').setAttribute('aria-label','Get in touch');
 menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true')));
 document.addEventListener('click',e=>{if(!menu.contains(e.target))close()});
 document.addEventListener('focusin',e=>{if(!top.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){close();menu.focus()}});
})();
