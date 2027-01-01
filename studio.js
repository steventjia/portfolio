function mountHome({on, watch, signal}) {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(x,low=0,high=1)=>Math.min(Math.max(x,low),high);
const scene=$('#work'),projects=all('.track .project'),header=$('header');
let smooth;
function go(y,immediate=false){
  if(smooth) smooth.scrollTo(y,{duration:1.18,immediate,easing:t=>1-Math.pow(1-t,4)});
  else window.scrollTo({top:y,behavior:immediate||reduce.matches?'instant':'smooth'});
}
const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'});
function setTime(){$('.clock').textContent=clock.format(new Date())+' WIB'}
setTime();
const clockTimer=setInterval(setTime,15000);
let greetingTimer;
const greetings=['Halo','Hello','Hoi'], greeting=$('.salute b');
let phrase=0;
function type(){
  if(reduce.matches || document.hidden || document.documentElement.classList.contains('welcoming') || scrollY>innerHeight){greetingTimer=setTimeout(type,2000);return}
  let word=greetings[phrase],pos=word.length;
  phrase=(phrase+1)%greetings.length;
  function tick(){
    if(reduce.matches){greeting.textContent='Halo';return}
    if(pos>0) {greeting.textContent=word.slice(0,--pos);greetingTimer=setTimeout(tick,75)}
    else if(greeting.textContent.length<greetings[phrase].length){
      greeting.textContent=greetings[phrase].slice(0,greeting.textContent.length+1);greetingTimer=setTimeout(tick,104);
    }else greetingTimer=setTimeout(type,3200);
  }
  tick();
}
greetingTimer=setTimeout(type,3400);
const words=[];
for(const p of all('.bio')){
  const content=p.textContent;
  p.textContent='';
  for(const word of content.split(' ')){
    const span=document.createElement('span');
    span.textContent=word;
    if(p.firstChild)p.append(' ');
    p.append(span);words.push(span);
  }
}
// Let the first paragraph become legible progressively even if scrolling pauses.
if(!reduce.matches && 'IntersectionObserver' in window){
  const copy=$('.hire p');
  const parts=copy.textContent.split(/(\s+)/);
  copy.replaceChildren(...parts.map((word,i)=>{
    if(i%2)return word;
    const span=document.createElement('span');
    span.textContent=word;
    span.style.setProperty('--word-delay',Math.round(850*i/parts.length)+'ms');
    return span;
  }));
}
if('IntersectionObserver' in window){
  const entry=watch(entries=>{
    entries.forEach(e=>{
      if(!e.isIntersecting)return;
      const el=e.target;
      if(el.matches('.project.pending')&&!reduce.matches){
        el.classList.add('entering');
        el.addEventListener('animationend',()=>el.classList.remove('entering'),{once:true});
      }
      el.classList.remove('pending');
      entry.unobserve(e.target);
    });
  },{rootMargin:'0px 0px -4% 0px'});
  all('[data-rise],.service-preview,.track .project').forEach(el=>{
    if(el.getBoundingClientRect().top>=innerHeight*.97)el.classList.add('pending');
    entry.observe(el);
  });
}
// Offset from the center of the reserved column, never across the text.
const previewMode=matchMedia('(hover:hover) and (pointer:fine) and (min-width:761px)');
const serviceRows=all('.service');
function hidePreview(row){
  row.removeAttribute('data-preview');
  row.style.removeProperty('--dx');
  row.style.removeProperty('--dy');
}
function showPreview(row){
  if(!previewMode.matches)return;
  serviceRows.forEach(other=>{if(other!==row)hidePreview(other)});
  row.setAttribute('data-preview','');
}
for(const row of serviceRows){
  const configure=()=>{
    hidePreview(row);
    if(previewMode.matches)row.tabIndex=0;
    else row.removeAttribute('tabindex');
  };
  configure();
  on(previewMode,'change',configure);
  const follow=e=>{
    if(reduce.matches||e.pointerType==='touch'||!row.hasAttribute('data-preview'))return;
    const bounds=row.getBoundingClientRect();
    const x=clamp((e.clientX-bounds.left)/bounds.width)-.5;
    const y=clamp((e.clientY-bounds.top)/bounds.height)-.5;
    row.style.setProperty('--dx',x*bounds.width*.035+'px');
    row.style.setProperty('--dy',y*16+'px');
  };
  row.addEventListener('pointerenter',e=>{
    if(e.pointerType==='touch')return;
    showPreview(row);
    follow(e);
  });
  row.addEventListener('pointermove',follow);
  row.addEventListener('focus',()=>{
    if(row.matches(':focus-visible'))showPreview(row);
  });
  for(const evt of ['pointerleave','pointercancel','blur'])row.addEventListener(evt,()=>hidePreview(row));
}
on(document,'keydown',e=>{
  if(e.key==='Escape')serviceRows.forEach(hidePreview);
});
const rail = $('.rail');
const copyLogos = $('.brands').cloneNode(true);
copyLogos.setAttribute('aria-hidden','true');
rail.append(copyLogos);
// Start as GoTo comes into view, without waiting for the rest of the strip.
const logoStrip=$('.clients .window');
const firstLogo=rail.querySelector('img');
let stripVisible=false;
function syncRail(){
  rail.classList.toggle('in-view',stripVisible && firstLogo.complete && !document.hidden);
}
if('IntersectionObserver' in window){
  const logoObserver=watch(entries=>{
    stripVisible=entries[entries.length-1].intersectionRatio>=.9;
    syncRail();
  },{rootMargin:'-82px 0px 0px',threshold:.9});
  logoObserver.observe(logoStrip);
}else stripVisible=true;
firstLogo.addEventListener('load',syncRail,{once:true});
firstLogo.addEventListener('error',syncRail,{once:true});
syncRail();
on(document,'visibilitychange',syncRail);
$('#pause').onclick = function () {
  const paused = rail.classList.toggle('paused');
  this.classList.toggle('paused',paused);
  this.setAttribute('aria-label', (paused?'Play':'Pause')+' client logos');
};

const stops=$('.stops'), stories=$('.stories'), panels=all('.stories article');
stops.hidden=false;
stops.setAttribute('role','tablist');
stops.setAttribute('aria-label','Career milestones');
stops.setAttribute('aria-orientation','vertical');
const tabs=panels.map((panel,i)=>{
  const tab=document.createElement('button');
  tab.id='stop-'+i;
  tab.setAttribute('role','tab');
  panel.id='milestone-'+i;
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',tab.id);
  panel.tabIndex=0;
  tab.setAttribute('aria-controls',panel.id);
  const title=document.createElement('span');
  title.textContent=panel.querySelector('h3').textContent;
  tab.append(panel.querySelector('time').cloneNode(true),title);
  tab.addEventListener('click',()=>showStory(i));
  tab.addEventListener('keydown',e=>{
    const keys={ArrowDown:(i+1)%panels.length,ArrowUp:(i+panels.length-1)%panels.length,Home:0,End:panels.length-1};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    showStory(keys[e.key]);
    tabs[keys[e.key]].focus();
  });
  stops.append(tab);
  return tab;
});
let showing=-1;
function showStory(index){
  if(index===showing)return;
  tabs.forEach((tab,i)=>{
    tab.setAttribute('aria-selected',String(i===index));
    tab.tabIndex=i===index?0:-1;
    panels[i].hidden=i!==index;
  });
  if(showing>=0 && !reduce.matches){
    const direction=index>showing?1:-1;
    panels[index].animate([
      {opacity:.4,transform:'translateY('+direction*14+'px) rotateX('+direction*-12+'deg)'},
      {opacity:1,transform:'none'}
    ],{duration:680,easing:'cubic-bezier(.22,.62,.26,1)'});
  }
  showing=index;
}
showStory(panels.length-1);
$('.career').classList.add('interactive');


const slides=all('.quotes figure');
const dots=slides.map((slide,index)=>{
  const dot=document.createElement('button');
  dot.setAttribute('aria-label','Testimonial '+(index+1));
  dot.onclick=()=>review(index);
  $('#dots').append(dot);
  return dot;
});
let selected=0;
// Keep all quotes in the same grid cell so the controls stay put on short quotes.
slides.forEach((slide,i)=>{
  slide.setAttribute('aria-hidden',String(i!==selected));
  slide.hidden=false;
  dots[i].setAttribute('aria-pressed',String(i===selected));
});
function review(n){
  const direction=Math.sign(n-selected);
  if(!direction)return;
  const outgoing=slides[selected];
  selected=(n+slides.length)%slides.length;
  const incoming=slides[selected];
  slides.forEach(slide=>slide.getAnimations().forEach(animation=>animation.cancel()));
  outgoing.setAttribute('aria-hidden','true');
  incoming.setAttribute('aria-hidden','false');
  dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===selected)));
  if(reduce.matches)return;
  const timing={duration:540,easing:'cubic-bezier(.22,.7,.24,1)'};
  const frame=x=>({transform:'translateX('+x+'%)',visibility:'visible'});
  outgoing.animate([frame(0),frame(-105*direction)],timing);
  incoming.animate([frame(105*direction),frame(0)],timing);
}
$('#prev').onclick=()=>review(selected-1);
$('#next').onclick=()=>review(selected+1);
let touch;
$('.quotes').addEventListener('touchstart',e=>touch=e.touches[0],{passive:true});
$('.quotes').addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=touch.clientX-e.changedTouches[0].clientX;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(touch.clientY-e.changedTouches[0].clientY))review(selected+Math.sign(dx));
  touch=null;
},{passive:true});

function layout(){
  smooth?.resize();
  paint();
}
function setMotion(){
  smooth?.destroy();smooth=null;
  if(!reduce.matches && window.Lenis)smooth=new Lenis({autoRaf:true,smoothWheel:true,lerp:.09});
  layout();
}
for(const card of projects){
  const highlight=()=>scene.style.backgroundColor=card.style.getPropertyValue('--tone')||'';
  const clear=()=>scene.style.removeProperty('background-color');
  card.addEventListener('pointerenter',highlight);
  card.addEventListener('pointerleave',clear);
  card.addEventListener('focus',highlight);
  card.addEventListener('blur',clear);
}
const links=all('nav a[href^="#"]').map(a=>({a,node:$(a.hash)}));
const nameLayer=$('.word'),portrait=$('.headshot'),read=$('.read'),toTop=$('.to-top');
let queued=false;
function paint(){
  queued=false;
  const y=scrollY,h=innerHeight;
  header.classList.toggle('scrolled',y>55);
  toTop.classList.toggle('show',y>h*.9 && y+h<document.documentElement.scrollHeight-100);
  const shift=reduce.matches?0:Math.min(y,900);
  nameLayer.style.transform='translateY('+shift*.18+'px)';
  portrait.style.transform='translate(-50%,'+shift*-.05+'px)';
  const r=read.getBoundingClientRect();
  const lit=reduce.matches?words.length:Math.round(words.length*clamp((h*.92-r.top)/(r.height+h*.26)));
  words.forEach((span,i)=>span.classList.toggle('unread',i>=lit));
  for(const {a,node} of links){
    const box=node.getBoundingClientRect();
    if(box.top<h*.4&&box.bottom>h*.4)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
function queue(){if(!queued){requestAnimationFrame(()=>{if(!signal.aborted)paint()});queued=true}}
on(window,'scroll',queue,{passive:true});
on(window,'resize',layout);
on(reduce,'change',setMotion);
setMotion();
document.fonts.ready.then(()=>{if(!signal.aborted)layout()});
const legacy={'#works':'#work','#section-2':'#services','#section-4':'#work','#section-1':'#home','#section-6':'#about'};
function navigate(hash,immediate=false){
  const node=document.getElementById((legacy[hash]||hash).slice(1));
  if(!node)return;
  const offset=node===scene||node.id==='home'?0:64;
  go(node.id==='home'?0:scrollY+node.getBoundingClientRect().top-offset,immediate);
}
all('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  navigate(link.hash);
  const destination=$(link.hash);
  if(destination){destination.tabIndex=-1;destination.focus({preventScroll:true})}
}));



// Start on the back. Count only time when the card is actually in view.
const pass=$('.pass'), turn=pass.querySelector('.turn');
let opening, watcher, cardInView=false;
function finishDeal(){
  watcher?.disconnect();
  document.removeEventListener('visibilitychange',syncOpening);
  pass.removeAttribute('data-deal');
  opening?.cancel();
  opening=null;
}
function syncOpening(){
  if(!pass.hasAttribute('data-deal'))return;
  if(reduce.matches || !turn.animate){finishDeal();return}
  if(document.documentElement.classList.contains('welcoming') || document.hidden || !cardInView){
    opening?.pause();
    return;
  }
  if(!opening){
    opening=turn.animate([
      {transform:'translateZ(0px) rotateY(-180deg)',offset:0,easing:'ease-in'},
      {transform:'translateZ(85px) rotateY(-96deg)',offset:.42,easing:'cubic-bezier(.18,.64,.35,1)'},
      {transform:'translateZ(14px) rotateY(5deg)',offset:.81,easing:'ease-in-out'},
      {transform:'translateZ(0px) rotateY(0deg)'}
    ],{delay:240,duration:1350,fill:'both'});
    opening.onfinish=finishDeal;
  }else if(opening.playState==='paused')opening.play();
}
if('IntersectionObserver' in window){
  watcher=watch(([entry])=>{
    cardInView=entry.intersectionRatio>=.7;
    syncOpening();
  },{threshold:[0,.7]});
  watcher.observe(pass);
}else cardInView=true;
on(window,'portfolio-enter',syncOpening,{once:true});
on(document,'visibilitychange',syncOpening);
syncOpening();
pass.addEventListener('click',()=>{
  if(pass.hasAttribute('data-deal')){finishDeal();return}
  pass.setAttribute('aria-pressed',String(pass.getAttribute('aria-pressed')==='false'));
});
pass.addEventListener('pointermove',e=>{
  if(reduce.matches)return;
  const rect=pass.getBoundingClientRect();
  const x=clamp((e.clientX-rect.left)/rect.width),y=clamp((e.clientY-rect.top)/rect.height);
  pass.style.setProperty('--rx',(0.5-y)*22+'deg');
  pass.style.setProperty('--ry',(x-0.5)*27+'deg');
  pass.style.setProperty('--light',100-x*100+'%');
});
pass.addEventListener('pointerleave',()=>{
  for(const prop of ['--rx','--ry','--light'])pass.style.removeProperty(prop);
});
on(reduce,'change',finishDeal);
signal.addEventListener('abort',()=>{
  clearInterval(clockTimer);
  clearTimeout(greetingTimer);
  finishDeal();
  smooth?.destroy();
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
