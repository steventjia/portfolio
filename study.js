function mountStudy({on, watch, signal}) {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=n=>Math.min(Math.max(n,0),1);
const header=$('header'),progress=$('.reading-line'),topLink=$('.to-top');
const intro=$('.bio'),product=$('.product'),sky=$('.sky'),workzone=$('.workzone');
const jumps=all('.jump'),sections=all('nav a[href^="#"]');
const dialog=$('dialog'),viewport=$('.viewerbody'),full=$('.viewerbody img');
const [previous,zoom,next,closeButton]=all('.viewerbar button');
const visuals=all('[data-view]');
let smooth,queued=false,current=0;
function motion(){
  smooth?.destroy();
  smooth=!reduced.matches&&window.Lenis?new Lenis({autoRaf:true,smoothWheel:true,lerp:.09}):null;
  repaint();
}
const words=intro.textContent.trim().split(' ').map(word=>{
  const span=document.createElement('span');span.textContent=word;return span;
});
intro.replaceChildren(...words.flatMap((s,i)=>i?[' ',s]:[s]));
if('IntersectionObserver' in window){
  const reveal=watch(entries=>{
    for(const e of entries)if(e.isIntersecting){
      e.target.classList.remove('pending');reveal.unobserve(e.target);
    }
  },{rootMargin:'0px 0px -4% 0px'});
  all('[data-rise]').forEach(el=>{
    if(el.getBoundingClientRect().top>innerHeight*.97)el.classList.add('pending');
    reveal.observe(el);
  });
}
function destination(hash){return document.getElementById(hash.slice(1))}
function active(links,line,sticky=false){
  let selected=null;
  for(const link of links){
    const target=destination(link.hash);
    if(target.getBoundingClientRect().top<=line)selected=link;
  }
  if(sticky&&!selected)selected=links[0];
  for(const link of links){
    if(link===selected)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  return links.indexOf(selected);
}
const colors=['#171c26','#19201e','#241c1a','#191d26','#181e2c','#201c24','#241c18','#191e29','#251d18'];
function repaint(){
  queued=false;
  const y=scrollY,h=innerHeight,run=document.documentElement.scrollHeight-h;
  header.classList.toggle('scrolled',y>55);
  topLink.classList.toggle('show',y>h*.75&&y<run-100);
  progress.style.transform='scaleX('+clamp(y/Math.max(1,run))+')';
  const travel=reduced.matches||innerWidth<760?0:Math.min(y,900);
  product.style.translate='0 '+(-travel*.055)+'px';
  sky.style.translate='-50% calc(-50% + '+travel*.20+'px)';
  const r=intro.getBoundingClientRect();
  const lit=reduced.matches?words.length:Math.round(words.length*clamp((h*.94-r.top)/(r.height+h*.26)));
  words.forEach((span,i)=>span.classList.toggle('unread',i>=lit));
  if(sections.length)active(sections,h*.39);
  workzone.style.backgroundColor=colors[active(jumps,h*.37,true)];
}
function queue(){if(!queued){queued=true;requestAnimationFrame(()=>{if(!signal.aborted)repaint()})}}
function navigate(hash,instant=false){
  const target=destination(hash);
  if(!target)return;
  const offset=target.tagName==='FIGURE'?110:82;
  const top=target.id==='home'?0:scrollY+target.getBoundingClientRect().top-offset;
  if(smooth)smooth.scrollTo(top,{immediate:instant,duration:1.18,easing:t=>1-Math.pow(1-t,4)});
  else window.scrollTo({top,behavior:instant||reduced.matches?'instant':'smooth'});
}
all('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const target=destination(link.hash);
  if(!target)return;
  e.preventDefault();
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  if(!link.matches('.jump')){target.tabIndex=-1;target.focus({preventScroll:true})}
  navigate(link.hash);
}));
on(window,'scroll',queue,{passive:true});
on(window,'resize',queue);


on(reduced,'change',motion);
motion();

// Keep the document at its reading position while viewing original boards.
function setZoom(on){
  viewport.classList.toggle('zoom',on);
  zoom.textContent=on?'−':'+';
  zoom.setAttribute('aria-label',on?'Zoom out':'Zoom in');
  viewport.scrollTo(0,0);
}
function display(index){
  current=(index+visuals.length)%visuals.length;
  const trigger=visuals[current],image=trigger.querySelector('.phone img')||trigger.querySelector('img');
  const isMac=trigger.matches('.finder');
  if(isMac && !viewport.querySelector('.viewer-frame')){
    const frame=document.createElement('div');
    frame.className='viewer-frame';
    viewport.replaceChildren(frame);
    frame.append(full);
  }else if(!isMac && viewport.querySelector('.viewer-frame'))viewport.replaceChildren(full);
  viewport.classList.toggle('mac-view',isMac);
  full.src=image.dataset.full || image.src;
  full.alt=image.alt;
  viewport.classList.toggle("tall", Number(image.getAttribute("height"))>Number(image.getAttribute("width"))*1.4);
  $('.viewerbar strong').textContent=trigger.closest('figure')?.querySelector('figcaption').textContent||image.alt;
  setZoom(false);
}
visuals.forEach((trigger,i)=>trigger.addEventListener('click',()=>{
  smooth?.stop();
  dialog.showModal();
  display(i);
}));
dialog.addEventListener('close',()=>{smooth?.start();full.removeAttribute('src')});
closeButton.onclick=()=>dialog.close();
previous.onclick=()=>display(current-1);
next.onclick=()=>display(current+1);
zoom.onclick=full.onclick=()=>setZoom(!viewport.classList.contains('zoom'));
viewport.onclick=e=>{if(e.target===viewport)dialog.close()};
dialog.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();display(current+(e.key==='ArrowRight'?1:-1));
  }
});


// Load the performance on demand and stop playback when the dialog closes.
const player=$('#performance-player');
if(player && player.showModal){
  const trigger=$('.performance'),slot=player.querySelector('.video-slot');
  trigger.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const frame=document.createElement('iframe');
    frame.title='A song for our CEO · Steven Tjia';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src='https://www.youtube-nocookie.com/embed/sgbuZ4MIR10?autoplay=1&playsinline=1&rel=0';
    smooth?.stop();
    player.showModal();
    slot.replaceChildren(frame);
  });
  player.querySelector('button').onclick=()=>player.close();
  player.addEventListener('click',e=>{if(e.target===player)player.close()});
  player.addEventListener('close',()=>{
    slot.replaceChildren();
    smooth?.start();
    trigger.focus({preventScroll:true});
  });
  on(window,'pagehide',()=>{if(player.open)player.close()});
}
signal.addEventListener('abort',()=>{
  smooth?.destroy();
  player?.querySelector('.video-slot')?.replaceChildren();
});
return (hash, y) => {
  smooth?.resize();
  if (y != null) {
    if (smooth) smooth.scrollTo(y, {immediate:true});
    else window.scrollTo({top:y,behavior:'instant'});
  } else navigate(hash || '#home', true);
  queue();
};
}
