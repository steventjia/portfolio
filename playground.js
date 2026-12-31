function mountPlayground({on,signal}) {
  const find = s => document.querySelector(s);
  const deck = find('.pg-deck'), library = find('.pg-library');
  const dialog = find('.pg-modal'), screen = find('.pg-screen');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const header = find('header'), up = find('.to-top');
  const filters = [...library.querySelectorAll('.pg-filters a')];
  const card = find('.pg-card.amber');
  const room = find('.fav-room');
  mountFavorites(room, {on,signal});
  let section = '#home';
  function scrollState() {
    header.classList.toggle('scrolled',scrollY>48);
    up.classList.toggle('show',scrollY>innerHeight*.8);
  }
  on(window,'scroll',scrollState,{passive:true});
  function show(hash,y) {
    const collection = filters.find(a=>a.hash===hash);
    if (hash!=='#contact') {
      room.hidden=hash!=='#favorites';
      section=room.hidden ? collection?.hash || '#home' : '#favorites';
      deck.hidden=!!collection || !room.hidden;
      library.hidden=!collection;
      for (const link of filters) {
        const panel=find('#pg-'+link.hash.slice(1));
        panel.hidden=link!==collection;
        if (panel.hidden) link.removeAttribute('aria-current');
        else {
          link.setAttribute('aria-current','true');
          panel.querySelectorAll('img[data-poster]').forEach(img=>{
            img.addEventListener('error',()=>{img.hidden=true},{once:true});
            img.src=img.dataset.poster;
            delete img.dataset.poster;
          });
        }
      }
      document.title= !room.hidden ? 'My Favorite · Steven Tjia' : (collection?'Hear me sing · Leonard Steven':'Playground · Steven Tjia');
      up.href=section;
      find('footer a[href^="#"]').href=section;
    }
    window.scrollTo({top:y ?? (hash==='#contact'?find('#contact').offsetTop:0),behavior:'instant'});
    scrollState();
  }
  on(document,'click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    if(link.hash==='#main')return;
    e.preventDefault();
    const hash=link.hash;
    if(location.hash!==hash) {
      history.replaceState({y:scrollY},'',location.href);
      history.pushState(null,'',hash);
    }
    const previous=section;
    show(hash);
    const focus = hash==='#favorites'?find('.fav-return'):
      hash==='#home'?(previous==='#favorites'?find('.pg-card.iris'):card):hash==='#contact'?find('.email'):find('.pg-filters [aria-current]');
    focus?.focus({preventScroll:true,focusVisible:false});
  });
  for (const card of deck.querySelectorAll('a.pg-card')) {
    on(card,'pointermove',e=>{
      if(reduce.matches || e.pointerType==='touch')return;
      const b=card.getBoundingClientRect();
      const x=(e.clientX-b.left)/b.width, y=(e.clientY-b.top)/b.height;
      card.style.setProperty('--rx',(0.5-y)*12+'deg');
      card.style.setProperty('--ry',(x-0.5)*16+'deg');
      card.style.setProperty('--shine',100-x*100+'%');
    });
    on(card,'pointerleave',()=>card.removeAttribute('style'));
  }
  on(library,'click',e=>{
    const video=e.target.closest('.pg-video');
    if(!video || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !dialog.showModal)return;
    e.preventDefault();
    const title=video.querySelector('strong').textContent;
    find('#pg-now').textContent=title;
    dialog.querySelector('a').href=video.href;
    const frame=document.createElement('iframe');
    frame.title=title+' · Leonard Steven';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src='https://www.youtube-nocookie.com/embed/'+video.dataset.id+'?autoplay=1&playsinline=1&rel=0';
    dialog.showModal();
    screen.replaceChildren(frame);
  });
  on(dialog.querySelector('button'),'click',()=>dialog.close());
  on(dialog,'click',e=>{if(e.target===dialog)dialog.close()});
  on(dialog,'close',()=>screen.replaceChildren());
  on(window,'pagehide',()=>{if(dialog.open)dialog.close()});
  signal.addEventListener('abort',()=>screen.replaceChildren());
  scrollState();
  return show;
}
