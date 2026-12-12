const CLIENT_MEDIA = [
  'assets/img/client-photos/01-home-hero.jpg',
  'assets/img/client-photos/02-home-wildlife.jpg',
  'assets/img/client-photos/03-home-journey.jpg',
  'assets/img/client-photos/04-home-travel-ideas.jpg',
  'assets/img/client-photos/05-what-safari.jpg',
  'assets/img/client-photos/06-who-about.jpg'
];

function preloadAndDecode(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = async () => {
      try {
        if (typeof image.decode === 'function') await image.decode();
        resolve({ url, ok: true });
      } catch {
        resolve({ url, ok: true });
      }
    };
    image.onerror = () => resolve({ url, ok: false });
    image.src = url;
  });
}

async function prepareMedia() {
  const mediaPromise = Promise.all(CLIENT_MEDIA.map(preloadAndDecode));
  const fontsPromise = document.fonts?.ready || Promise.resolve();

  // Wait until the client photos are downloaded/decoded and fonts are ready.
  // A safety timer prevents one broken connection from trapping visitors forever.
  const safetyTimer = new Promise(resolve => setTimeout(() => resolve('timeout'), 30000));
  const ready = Promise.all([mediaPromise, fontsPromise]);
  await Promise.race([ready, safetyTimer]);

  document.documentElement.classList.remove('media-loading');
  document.documentElement.classList.add('media-ready');
}

prepareMedia();

const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.main-nav');
const header = document.querySelector('.site-header');
let lastScrollY = window.scrollY;
let revealTimer;

function showHeader() {
  if (!header) return;
  header.classList.remove('nav-hidden');
  header.classList.add('nav-visible');
}

function hideHeader() {
  if (!header || window.scrollY < 70 || nav?.classList.contains('open')) return;
  header.classList.add('nav-hidden');
  header.classList.remove('nav-visible');
}

function scheduleHide() {
  clearTimeout(revealTimer);
  if (window.scrollY > 70) revealTimer = setTimeout(hideHeader, 900);
}

if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    showHeader();
    clearTimeout(revealTimer);
    nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', nav.classList.contains('open'));
  });
  document.querySelectorAll('.main-nav a').forEach(a => {
    a.addEventListener('click', () => nav.classList.remove('open'));
  });
}

window.addEventListener('scroll', () => {
  if (!header) return;
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 24);

  if (y < 70) {
    showHeader();
    clearTimeout(revealTimer);
  } else if (y < lastScrollY - 8) {
    showHeader();
    scheduleHide();
  } else if (y > lastScrollY + 8) {
    hideHeader();
  }
  lastScrollY = y;
}, { passive: true });

document.addEventListener('mousemove', (event) => {
  if (!header) return;
  if (event.clientY <= 90) {
    showHeader();
    scheduleHide();
  }
});

document.addEventListener('mouseleave', () => {
  if (window.scrollY > 70) scheduleHide();
});

showHeader();

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

const form = document.querySelector('#enquiry-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const subject = encodeURIComponent('African GoGo website enquiry');
    const body = encodeURIComponent(
`Name: ${d.get('name')}
Email: ${d.get('email')}
Phone: ${d.get('phone')}
Interest: ${d.get('interest')}

Message:
${d.get('message')}`);
    window.location.href = `mailto:paola@africangogo.com?subject=${subject}&body=${body}`;
  });
}
