
'use strict';
const BUILD_VERSION = '20260930-prod1';
const MEDIA = [
  ['/assets/img/client-photos/01-home-hero.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/02-home-wildlife.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/03-home-journey.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/04-home-travel-ideas.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/05-what-safari.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/06-who-about.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/07-ideas-wildlife.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/08-ideas-coast.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/09-contact-safari.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/10-contact-landscape.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/11-what-hero.jpg?v=' + BUILD_VERSION, '/assets/img/client-photos/05-what-safari.jpg?v=' + BUILD_VERSION],
  ['/assets/img/client-photos/12-who-hero.jpg?v=' + BUILD_VERSION, '/assets/img/client-photos/06-who-about.jpg?v=' + BUILD_VERSION]
];

function setLoadProgress(done, total) {
  const percent = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  document.documentElement.setAttribute('data-media-progress', String(percent));
}

function loadAndDecode(primary, fallback) {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    let usedFallback = false;
    image.onload = async () => {
      try { if (typeof image.decode === 'function') await image.decode(); } catch (_) {}
      resolve({ ok: true, url: image.currentSrc || image.src });
    };
    image.onerror = () => {
      if (!usedFallback && fallback) {
        usedFallback = true;
        image.src = fallback;
        return;
      }
      resolve({ ok: false, url: primary });
    };
    image.src = primary;
  });
}

function finishLoader() {
  document.documentElement.classList.remove('media-loading');
  document.documentElement.classList.add('media-ready');
  try { sessionStorage.setItem('agogoMediaReadyVersion', BUILD_VERSION); } catch (_) {}
}

async function prepareAllMediaOnFirstOpen() {
  if (!document.documentElement.classList.contains('media-loading')) return;
  let done = 0;
  setLoadProgress(0, MEDIA.length);
  const tasks = MEDIA.map(([primary, fallback]) => loadAndDecode(primary, fallback).then((result) => {
    done += 1;
    setLoadProgress(done, MEDIA.length);
    return result;
  }));
  const results = await Promise.all(tasks);
  const failed = results.filter((r) => !r.ok);
  if (failed.length) console.warn('Some African GOGO images could not be preloaded', failed.map((r) => r.url));
  finishLoader();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepareAllMediaOnFirstOpen, { once: true });
else prepareAllMediaOnFirstOpen();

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
let lastScrollY = window.scrollY;
let revealTimer;
function showHeader() { if (!header) return; header.classList.remove('nav-hidden'); header.classList.add('nav-visible'); }
function hideHeader() { if (!header || nav?.classList.contains('open')) return; header.classList.add('nav-hidden'); header.classList.remove('nav-visible'); }
function scheduleHide(delay = 900) { clearTimeout(revealTimer); revealTimer = setTimeout(() => { if (hoverNavPage && window.innerWidth > 860) hideHeader(); else if (window.scrollY > 70) hideHeader(); }, delay); }
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    showHeader(); clearTimeout(revealTimer); nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(nav.classList.contains('open')));
  });
  document.querySelectorAll('.main-nav a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));
}
if (hoverNavPage && window.innerWidth > 860) {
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
    status.textContent = 'Sending your enquiry...';
    const button = form.querySelector('button[type="submit"]');
    const original = button.textContent;
    button.disabled = true; button.textContent = 'Sending...';
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to send your enquiry');
      form.reset(); resetStartedAt();
      status.className = 'form-status success';
      status.textContent = 'Thank you. Your enquiry has been sent to Paola.';
    } catch (err) {
      status.className = 'form-status error';
      status.textContent = err.message || 'Unable to send your enquiry. Please try again.';
    } finally { button.disabled = false; button.textContent = original; }
  });
}
