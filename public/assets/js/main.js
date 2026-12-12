
const BUILD_VERSION = '20260930-fix6';
const CLIENT_MEDIA = [
  'assets/img/client-photos/01-home-hero.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/02-home-wildlife.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/03-home-journey.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/04-home-travel-ideas.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/05-what-safari.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/06-who-about.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/07-ideas-wildlife.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/08-ideas-coast.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/09-contact-safari.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/10-contact-landscape.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/11-what-hero.jpg?v=' + BUILD_VERSION,
  'assets/img/client-photos/12-who-hero.jpg?v=' + BUILD_VERSION
];

function preloadImage(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

function finishLoader() {
  document.documentElement.classList.remove('media-loading');
  document.documentElement.classList.add('media-ready');
  try { sessionStorage.setItem('agogoMediaReady', '1'); } catch (_) {}
}

function startBackgroundPreload() {
  CLIENT_MEDIA.forEach((url) => {
    const image = new Image();
    image.src = url;
  });
}

async function prepareMediaOnce() {
  if (!document.documentElement.classList.contains('media-loading')) return;
  const shownBefore = (() => {
    try { return sessionStorage.getItem('agogoLoaderShown') === '1'; } catch (_) { return true; }
  })();

  if (shownBefore) {
    finishLoader();
    startBackgroundPreload();
    return;
  }

  const hero = document.querySelector('main img');
  const heroSrc = hero ? (hero.currentSrc || hero.getAttribute('src') || '') : '';
  const heroPromise = heroSrc ? preloadImage(heroSrc) : Promise.resolve(true);
  const minimumDelay = new Promise((resolve) => setTimeout(resolve, 900));
  const absoluteTimeout = new Promise((resolve) => setTimeout(resolve, 2200));

  await Promise.race([
    Promise.all([heroPromise, minimumDelay]),
    absoluteTimeout
  ]);

  try { sessionStorage.setItem('agogoLoaderShown', '1'); } catch (_) {}
  finishLoader();
  startBackgroundPreload();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', prepareMediaOnce);
} else {
  prepareMediaOnce();
}
window.addEventListener('pageshow', () => {
  if (document.documentElement.classList.contains('media-loading')) finishLoader();
});
window.addEventListener('load', () => {
  if (document.documentElement.classList.contains('media-loading')) finishLoader();
});
setTimeout(() => {
  if (document.documentElement.classList.contains('media-loading')) finishLoader();
}, 2500);


// Remove obsolete prototype concept labels if an older HTML fragment survives an overwrite.
(function removeObsoletePrototypeLabel(){
  const pattern=/Luxury-style redesign concept\s*[·\-:]?\s*African GoGo/i;
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node=>{
    if(pattern.test(node.nodeValue||'')){
      const parent=node.parentElement;
      node.nodeValue=(node.nodeValue||'').replace(pattern,'').trim();
      if(parent && !parent.textContent.trim() && !['BODY','MAIN'].includes(parent.tagName)) parent.remove();
    }
  });
})();

const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.main-nav');
const header = document.querySelector('.site-header');
const hoverNavPage = document.body.classList.contains('hover-nav-page');
let lastScrollY = window.scrollY;
let revealTimer;
function showHeader(){ if(!header)return; header.classList.remove('nav-hidden');header.classList.add('nav-visible'); }
function hideHeader(){ if(!header||nav?.classList.contains('open'))return; header.classList.add('nav-hidden');header.classList.remove('nav-visible'); }
function scheduleHide(delay=900){ clearTimeout(revealTimer); revealTimer=setTimeout(()=>{ if(hoverNavPage && window.innerWidth>860) hideHeader(); else if(window.scrollY>70) hideHeader(); },delay); }
if(menuBtn&&nav){menuBtn.addEventListener('click',()=>{showHeader();clearTimeout(revealTimer);nav.classList.toggle('open');menuBtn.setAttribute('aria-expanded',nav.classList.contains('open'));});document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));}
if(hoverNavPage && window.innerWidth>860){
  hideHeader();
  document.addEventListener('mousemove',e=>{
    if(e.clientY<=28){showHeader();clearTimeout(revealTimer);}
    else if(e.clientY>118 && !nav?.classList.contains('open')){scheduleHide(450);}
  });
  header?.addEventListener('mouseenter',()=>{showHeader();clearTimeout(revealTimer);});
  header?.addEventListener('mouseleave',()=>scheduleHide(350));
  window.addEventListener('scroll',()=>{ if(!nav?.classList.contains('open')) hideHeader(); },{passive:true});
}else{
  showHeader();
  window.addEventListener('scroll',()=>{if(!header)return;const y=window.scrollY;header.classList.toggle('scrolled',y>24);if(y<70){showHeader();clearTimeout(revealTimer)}else if(y<lastScrollY-8){showHeader();scheduleHide()}else if(y>lastScrollY+8){hideHeader()}lastScrollY=y},{passive:true});
  document.addEventListener('mousemove',e=>{if(header&&e.clientY<=90){showHeader();scheduleHide();}});
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add('visible');});},{threshold:.1});
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach(el=>el.classList.add('visible'));
}

document.querySelectorAll('img').forEach(img=>{img.draggable=false;});
document.addEventListener('dragstart',e=>{if(e.target.closest('img,.protected-media'))e.preventDefault();});
document.addEventListener('contextmenu',e=>{if(e.target.closest('img,.protected-media'))e.preventDefault();});

const form = document.querySelector('#enquiry-form');
if(form){
  const status = document.querySelector('#form-status');
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    status.className='form-status';
    status.textContent='Sending your enquiry...';
    const button=form.querySelector('button[type="submit"]');
    const original=button.textContent;
    button.disabled=true;button.textContent='Sending...';
    try{
      const data=Object.fromEntries(new FormData(form).entries());
      const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)});
      const result=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(result.error||'Unable to send your enquiry');
      form.reset();
      status.className='form-status success';
      status.textContent='Thank you. Your enquiry has been sent to Paola.';
    }catch(err){
      status.className='form-status error';
      status.textContent=err.message||'Unable to send your enquiry. Please try again.';
    }finally{button.disabled=false;button.textContent=original;}
  });
}
