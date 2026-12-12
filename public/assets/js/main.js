const CLIENT_MEDIA = [
  'assets/img/client-photos/01-home-hero.jpg',
  'assets/img/client-photos/02-home-wildlife.jpg',
  'assets/img/client-photos/03-home-journey.jpg',
  'assets/img/client-photos/04-home-travel-ideas.jpg',
  'assets/img/client-photos/05-what-safari.jpg',
  'assets/img/client-photos/06-who-about.jpg',
  'assets/img/client-photos/07-ideas-wildlife.jpg',
  'assets/img/client-photos/08-ideas-coast.jpg',
  'assets/img/client-photos/09-contact-safari.jpg',
  'assets/img/client-photos/10-contact-landscape.jpg'
];

function preloadAndDecode(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = async () => {
      try { if (typeof image.decode === 'function') await image.decode(); } catch (_) {}
      resolve();
    };
    image.onerror = resolve;
    image.src = url;
  });
}

async function prepareMediaOnce() {
  if (!document.documentElement.classList.contains('media-loading')) return;
  const media = Promise.all(CLIENT_MEDIA.map(preloadAndDecode));
  const safety = new Promise(resolve => setTimeout(resolve, 9000));
  await Promise.race([media, safety]);
  try { sessionStorage.setItem('agogoMediaReady', '1'); } catch (_) {}
  document.documentElement.classList.remove('media-loading');
  document.documentElement.classList.add('media-ready');
}
prepareMediaOnce();

const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.main-nav');
const header = document.querySelector('.site-header');
let lastScrollY = window.scrollY;
let revealTimer;
function showHeader(){ if(!header)return; header.classList.remove('nav-hidden');header.classList.add('nav-visible'); }
function hideHeader(){ if(!header||window.scrollY<70||nav?.classList.contains('open'))return; header.classList.add('nav-hidden');header.classList.remove('nav-visible'); }
function scheduleHide(){ clearTimeout(revealTimer); if(window.scrollY>70) revealTimer=setTimeout(hideHeader,1100); }
if(menuBtn&&nav){menuBtn.addEventListener('click',()=>{showHeader();clearTimeout(revealTimer);nav.classList.toggle('open');menuBtn.setAttribute('aria-expanded',nav.classList.contains('open'));});document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));}
window.addEventListener('scroll',()=>{if(!header)return;const y=window.scrollY;header.classList.toggle('scrolled',y>24);if(y<70){showHeader();clearTimeout(revealTimer)}else if(y<lastScrollY-8){showHeader();scheduleHide()}else if(y>lastScrollY+8){hideHeader()}lastScrollY=y},{passive:true});
document.addEventListener('mousemove',e=>{if(header&&e.clientY<=90){showHeader();scheduleHide();}});showHeader();

const observer = new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add('visible');});},{threshold:.1});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));

// Deterrence against casual image saving or dragging. Browser-delivered images can never be made literally impossible to copy.
document.querySelectorAll('img').forEach(img=>{img.draggable=false;});
document.addEventListener('dragstart',e=>{if(e.target.closest('img,.protected-media'))e.preventDefault();});
document.addEventListener('contextmenu',e=>{if(e.target.closest('img,.protected-media'))e.preventDefault();});

const form = document.querySelector('#enquiry-form');
if(form){
  const status = document.querySelector('#form-status');
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    status.className='form-status';
    status.textContent='Sending your enquiry';
    const button=form.querySelector('button[type="submit"]');
    const original=button.textContent;
    button.disabled=true;button.textContent='Sending';
    try{
      const data=Object.fromEntries(new FormData(form).entries());
      const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)});
      const result=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(result.error||'Unable to send your enquiry');
      form.reset();
      status.className='form-status success';
      status.textContent='Thank you Your enquiry has been sent to Paola';
    }catch(err){
      status.className='form-status error';
      status.textContent=err.message||'Unable to send your enquiry Please try again';
    }finally{button.disabled=false;button.textContent=original;}
  });
}
