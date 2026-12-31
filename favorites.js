function mountFavorites(room, {on, signal}) {
  const find = selector => room.querySelector(selector);
  const dialog = find('.fav-dialog');
  const stack = find('.fav-stack');
  const strip = find('.fav-strip');
  const positions = new Map();
  const pad = n => String(n).padStart(2,'0');
  let category, thumbs, cards, current, touch;
  function select(index) {
    const n = thumbs.length;
    current = (index + n) % n;
    positions.set(category,current);
    const thumb = thumbs[current];
    find('.fav-caption small').textContent = pad(current+1)+' / '+pad(n);
    find('.fav-caption h3').textContent = thumb.title;
    find('.fav-caption p').textContent = thumb.dataset.info;
    cards.forEach((card,i) => {
      const distance = (i-current+n)%n;
      const offset = distance>n/2 ? distance-n : distance;
      card.dataset.side = offset===0?'center':offset===1?'right':offset===-1?'left':'away';
      if (offset===0) thumbs[i].setAttribute('aria-current','true');
      else thumbs[i].removeAttribute('aria-current');
    });
  }
  function open(key) {
    category = key;
    dialog.dataset.kind = key;
    find('#fav-category').textContent = 'Favorite '+key;
    strip.replaceChildren(find('#fav-'+key).content.cloneNode(true));
    thumbs = [...strip.children];
    cards = thumbs.map((thumb,i) => {
      const card = document.createElement('div');
      card.className = 'fav-cover';
      card.dataset.index = i;
      card.append(thumb.querySelector('img').cloneNode());
      return card;
    });
    stack.replaceChildren(...cards);
    select(positions.get(key) || 0);
    dialog.showModal();
  }
  const story = find('.fav-story');
  const photos = find('.fav-photos');
  function showStory(item) {
    const title = item.querySelector('strong').textContent;
    find('#fav-story-title').textContent = title;
    find('.fav-paper p').textContent = item.querySelector('.fav-note span').textContent;
    const photo = item.dataset.item;
    const gear = photo==='pedals';
    story.dataset.photo = photo;
    photos.replaceChildren();
    function add(src,alt,position) {
      const img = new Image();
      img.src = 'favorites/'+src+'.webp';
      img.alt = alt;
      if (position) img.style.objectPosition='50% '+position;
      if(!gear){photos.append(img);return}
      const button=document.createElement('button');
      button.type='button';
      button.title=alt;
      button.append(img);
      photos.append(button);
    }
    if(gear) {
      add('rig','My five pedals, with the Spark and Tube Screamer together on the left');
      add('board','The flame-grain wooden base and power switch','0%');
      add('board','Power supply and cabling underneath','100%');
      add('pedals','My effects layout with the Skylar, Ditto, Play Acoustic, Spark and Tube Screamer');
    } else add(photo,title);
    story.showModal();
    story.scrollTop=0;
  }
  on(photos,'click',e=>{
    const button = e.target.closest('button');
    if (!button || button===photos.firstElementChild) return;
    const first = photos.firstElementChild;
    const next = button.nextSibling;
    photos.prepend(button);
    photos.insertBefore(first,next);
    button.focus({preventScroll:true});
  });
  on(story,'click', e=>{
    if(e.target===story || e.target.closest('.fav-close')) story.close();
  });
  on(room,'click',e=>{
    const item = e.target.closest('[data-item]');
    if (item) showStory(item);
    const trigger = e.target.closest('[data-shelf]');
    if (trigger) open(trigger.dataset.shelf);
  });
  on(dialog,'click',e=>{
    const target = e.target;
    if (target===dialog || target.closest('.fav-close')) dialog.close();
    else if (target.closest('.fav-prev')) select(current-1);
    else if (target.closest('.fav-next')) select(current+1);
    else if (target.closest('.fav-thumb')) select(thumbs.indexOf(target.closest('.fav-thumb')));
    else if (target.closest('.fav-cover')) select(Number(target.closest('.fav-cover').dataset.index));
  });
  on(dialog,'keydown',e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    e.preventDefault();
    select(current+(e.key==='ArrowLeft'?-1:1));
    if(strip.contains(document.activeElement)) thumbs[current].focus({preventScroll:true});
  });
  on(stack,'touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
  on(stack,'touchend',e=>{
    if (!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if (Math.abs(dx)>Math.max(35,Math.abs(dy))) select(current+(dx<0?1:-1));
  },{passive:true});
  const close=()=>{
    if(dialog.open) dialog.close();
    if(story.open) story.close();
  };
  on(window,'pagehide',close);
  signal.addEventListener('abort',close);
}
