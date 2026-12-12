'use strict';
const BUILD_VERSION = '20261118-mobile1';

const FORM_I18N = {"en":{"sending":"Sending your enquiry...","sendingShort":"Sending...","sent":"Thank you. Your enquiry has been sent to African GoGo.","failed":"Unable to send your enquiry. Please try again."},"fr":{"sending":"Envoi de votre demande...","sendingShort":"Envoi...","sent":"Merci. Votre demande a été envoyée à African GoGo.","failed":"Impossible d’envoyer votre demande. Veuillez réessayer."},"it":{"sending":"Invio della richiesta...","sendingShort":"Invio...","sent":"Grazie. La tua richiesta è stata inviata ad African GoGo.","failed":"Impossibile inviare la richiesta. Riprova."},"pt":{"sending":"A enviar o seu pedido...","sendingShort":"A enviar...","sent":"Obrigado. O seu pedido foi enviado à African GoGo.","failed":"Não foi possível enviar o seu pedido. Tente novamente."},"es":{"sending":"Enviando tu consulta...","sendingShort":"Enviando...","sent":"Gracias. Tu consulta ha sido enviada a African GoGo.","failed":"No se pudo enviar tu consulta. Inténtalo de nuevo."},"de":{"sending":"Ihre Anfrage wird gesendet...","sendingShort":"Wird gesendet...","sent":"Vielen Dank. Ihre Anfrage wurde an African GoGo gesendet.","failed":"Ihre Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut."},"nl":{"sending":"Uw aanvraag wordt verzonden...","sendingShort":"Verzenden...","sent":"Dank u. Uw aanvraag is naar African GoGo verzonden.","failed":"Uw aanvraag kon niet worden verzonden. Probeer het opnieuw."},"af":{"sending":"Jou navraag word gestuur...","sendingShort":"Stuur...","sent":"Dankie. Jou navraag is aan African GoGo gestuur.","failed":"Jou navraag kon nie gestuur word nie. Probeer asseblief weer."},"zu":{"sending":"Umbuzo wakho uyathunyelwa...","sendingShort":"Iyathumela...","sent":"Siyabonga. Umbuzo wakho uthunyelwe ku-African GoGo.","failed":"Umbuzo wakho awukwazanga ukuthunyelwa. Sicela uzame futhi."},"st":{"sending":"Potso ya hao e a romelwa...","sendingShort":"E a romelwa...","sent":"Re a leboha. Potso ya hao e rometswe ho African GoGo.","failed":"Potso ya hao ha e a kgona ho romelwa. Ka kopo leka hape."},"el":{"sending":"Αποστολή του αιτήματός σας...","sendingShort":"Αποστολή...","sent":"Ευχαριστούμε. Το αίτημά σας στάλθηκε στην African GoGo.","failed":"Δεν ήταν δυνατή η αποστολή του αιτήματός σας. Δοκιμάστε ξανά."}};
const SITE_LANG = document.documentElement.getAttribute('data-site-lang') || document.documentElement.lang || 'en';
const FORM_T = FORM_I18N[SITE_LANG] || FORM_I18N.en;

const MEDIA = [
  '/assets/img/client-photos/01-home-hero.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/02-home-wildlife.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/03-home-journey.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/04-home-travel-ideas.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/05-what-safari.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/06-who-about.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/07-ideas-wildlife.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/08-ideas-coast.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/09-contact-safari.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/10-contact-landscape.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/11-what-hero.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/12-who-hero.jpg?v=' + BUILD_VERSION,
  '/assets/img/client-photos/13-who-meerkat-sunset.jpg?v=' + BUILD_VERSION
];

function setLoadProgress(done, total) {
  const percent = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  document.documentElement.setAttribute('data-media-progress', String(percent));
}

function loadAndDecode(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = async () => {
      try { if (typeof image.decode === 'function') await image.decode(); } catch (_) {}
      resolve({ ok: true, url: image.currentSrc || image.src });
    };
    image.onerror = () => resolve({ ok: false, url });
    image.src = url;
  });
}

async function installPersistentMediaCache() {
  if (!('serviceWorker' in navigator)) return false;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js?v=' + BUILD_VERSION, { scope: '/', updateViaCache: 'none' });
    await registration.update().catch(() => undefined);
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(resolve, 8000))
    ]);
    return true;
  } catch (error) {
    console.warn('African GoGo persistent image cache could not be installed', error);
    return false;
  }
}

function markMediaReady() {
  document.documentElement.classList.remove('media-loading');
  document.documentElement.classList.add('media-ready');
  document.documentElement.setAttribute('data-media-progress', '100');
  try {
    localStorage.setItem('agogoMediaReadyVersion', BUILD_VERSION);
    sessionStorage.setItem('agogoMediaReadyVersion', BUILD_VERSION);
  } catch (_) {}
}

async function warmAllPhotography() {
  let done = 0;
  setLoadProgress(0, MEDIA.length);
  const results = await Promise.all(MEDIA.map((url) => loadAndDecode(url).then((result) => {
    done += 1;
    setLoadProgress(done, MEDIA.length);
    return result;
  })));
  const failed = results.filter((item) => !item.ok);
  if (failed.length) console.warn('Some African GoGo images could not be preloaded', failed.map((item) => item.url));
  return failed.length === 0;
}

async function prepareSiteMedia() {
  const firstOpenThisBuild = document.documentElement.classList.contains('media-loading');
  if (firstOpenThisBuild) {
    // First opening of this build: download and decode every photograph before revealing the site.
    await warmAllPhotography();
    // Then install a persistent cache so later page changes reuse the already-downloaded files.
    await installPersistentMediaCache();
    markMediaReady();
  } else {
    // Returning navigation: never hold the page; ensure the persistent cache remains active.
    installPersistentMediaCache();
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepareSiteMedia, { once: true });
else prepareSiteMedia();

// Safe image fallbacks are implemented here instead of inline onerror handlers so CSP can stay strict.

document.querySelectorAll('img[data-fallback-src]').forEach((img) => {
  img.addEventListener('error', () => {
    const fallback = img.dataset.fallbackSrc;
    if (!fallback || img.dataset.fallbackUsed === '1') return;
    img.dataset.fallbackUsed = '1';
    img.src = fallback;
  });
});

const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.main-nav');
const header = document.querySelector('.site-header');
const hoverNavPage = document.body.classList.contains('hover-nav-page');
const MOBILE_NAV_BREAKPOINT = 1100;
let lastScrollY = window.scrollY;
let revealTimer;
function showHeader() { if (!header) return; header.classList.remove('nav-hidden'); header.classList.add('nav-visible'); }
function hideHeader() { if (!header || nav?.classList.contains('open')) return; header.classList.add('nav-hidden'); header.classList.remove('nav-visible'); }
function scheduleHide(delay = 900) { clearTimeout(revealTimer); revealTimer = setTimeout(() => { if (hoverNavPage && window.innerWidth > MOBILE_NAV_BREAKPOINT) hideHeader(); else if (window.scrollY > 70) hideHeader(); }, delay); }
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    showHeader(); clearTimeout(revealTimer); nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(nav.classList.contains('open')));
  });
  document.querySelectorAll('.main-nav a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));  document.addEventListener('click', (event) => {
    if (window.innerWidth > MOBILE_NAV_BREAKPOINT || !nav.classList.contains('open')) return;
    if (nav.contains(event.target) || menuBtn.contains(event.target)) return;
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.focus();
  });
}

if (hoverNavPage && window.innerWidth > MOBILE_NAV_BREAKPOINT) {
  hideHeader();
  document.addEventListener('mousemove', (e) => {
    if (e.clientY <= 28) { showHeader(); clearTimeout(revealTimer); }
    else if (e.clientY > 118 && !nav?.classList.contains('open')) scheduleHide(450);
  });
  header?.addEventListener('mouseenter', () => { showHeader(); clearTimeout(revealTimer); });
  header?.addEventListener('mouseleave', () => scheduleHide(350));
  window.addEventListener('scroll', () => { if (!nav?.classList.contains('open')) hideHeader(); }, { passive: true });
} else {
  showHeader();
  window.addEventListener('scroll', () => {
    if (!header) return;
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 24);
    if (y < 70) { showHeader(); clearTimeout(revealTimer); }
    else if (y < lastScrollY - 8) { showHeader(); scheduleHide(); }
    else if (y > lastScrollY + 8) hideHeader();
    lastScrollY = y;
  }, { passive: true });
  document.addEventListener('mousemove', (e) => { if (header && e.clientY <= 90) { showHeader(); scheduleHide(); } });
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
} else document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));

// Deterrence against casual image dragging/right-click saving. Public browser images cannot be made impossible to copy.
document.querySelectorAll('img').forEach((img) => { img.draggable = false; });
document.addEventListener('dragstart', (e) => { if (e.target.closest('img,.protected-media')) e.preventDefault(); });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('img,.protected-media')) e.preventDefault(); });

const form = document.querySelector('#enquiry-form');
if (form) {
  const status = document.querySelector('#form-status');
  const startedAt = form.querySelector('input[name="formStartedAt"]');
  const resetStartedAt = () => { if (startedAt) startedAt.value = String(Date.now()); };
  resetStartedAt();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'form-status';
    status.textContent = FORM_T.sending;
    const button = form.querySelector('button[type="submit"]');
    const original = button.textContent;
    button.disabled = true; button.textContent = FORM_T.sendingShort;
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(SITE_LANG === 'en' ? (result.error || 'Unable to send your enquiry') : FORM_T.failed);
      form.reset(); resetStartedAt();
      status.className = 'form-status success';
      status.textContent = FORM_T.sent;
    } catch (err) {
      status.className = 'form-status error';
      status.textContent = FORM_T.failed;
    } finally { button.disabled = false; button.textContent = original; }
  });
}
