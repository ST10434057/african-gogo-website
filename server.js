require('dotenv').config();
const path = require('path');
const express = require('express');
const nodemailer = require('nodemailer');
const helmet = require('helmet');
const compression = require('compression');
const { rateLimit } = require('express-rate-limit');

const app = express();
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);
const APP_BASE_URL = process.env.APP_BASE_URL || 'https://africangogo.com';
const SITE_ENV = String(process.env.SITE_ENV || 'production').toLowerCase();
const BUILD_VERSION = '20261118-headerblend1';

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  if (req.method === 'TRACE' || req.method === 'TRACK') return res.sendStatus(405);
  const hostname = String(req.hostname || '').toLowerCase();
  const isPreview = SITE_ENV !== 'production' || hostname.includes('-preview.') || hostname.startsWith('preview.');
  if (isPreview) res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()');
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'", 'https://timeshiftdigital.co.za', 'https://*.timeshiftdigital.co.za'],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'"],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false,
  frameguard: false,
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: false },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));


const LANGUAGE_DIRS = new Map([
  ['it','it'], ['fr','fr'], ['pt','pt'], ['es','es'], ['de','de'], ['nl','nl'],
  ['af','af'], ['zu','zu'], ['st','st'], ['sot','st'], ['el','el']
]);
const LOCALISABLE_PATHS = new Set(['/', '/index.html', '/what.html', '/who.html', '/ideas.html', '/contact.html']);
function preferredSiteLanguage(req) {
  const raw = String(req.get('accept-language') || '').trim();
  if (!raw) return 'en';
  const ranked = raw.split(',').map((item, index) => {
    const parts = item.trim().split(';');
    const tag = (parts[0] || '').toLowerCase();
    const qMatch = (parts[1] || '').match(/q=([0-9.]+)/i);
    return { tag, q: qMatch ? Number(qMatch[1]) : 1, index };
  }).filter(x => x.tag && Number.isFinite(x.q) && x.q > 0).sort((a,b) => b.q-a.q || a.index-b.index);
  for (const {tag} of ranked) {
    const base = tag.split('-')[0];
    if (LANGUAGE_DIRS.has(base)) return LANGUAGE_DIRS.get(base);
    if (base === 'en') return 'en';
  }
  return 'en';
}
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (!LOCALISABLE_PATHS.has(req.path)) return next();
  if (String(req.query.lang || '').toLowerCase() === 'en') return next();
  const lang = preferredSiteLanguage(req);
  if (lang === 'en') return next();
  const file = req.path === '/' || req.path === '/index.html' ? '' : req.path.slice(1);
  const target = file ? `/${lang}/${file}` : `/${lang}/`;
  return res.redirect(302, target);
});

app.use(compression({ threshold: 512, level: 6 }));
app.use(express.json({ limit: '24kb', strict: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' }
});
const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many enquiry attempts. Please wait a few minutes and try again.' }
});
app.use('/api', apiLimiter);

function cleanLine(value, max = 1000) {
  return String(value || '').normalize('NFKC').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
function cleanMultiline(value, max = 5000) {
  return String(value || '').normalize('NFKC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, max);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
}
function validEmail(value) {
  if (typeof value !== 'string' || value.length < 5 || value.length > 160) return false;
  return /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(value);
}
function allowedOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return true;
  let configured;
  try { configured = new URL(APP_BASE_URL).origin; } catch (_) { configured = ''; }
  let originHost = '';
  try { originHost = new URL(origin).host; } catch (_) { return false; }
  return origin === configured || originHost === req.get('host');
}

const INTERESTS = new Set([
  'Tailor made safari', 'Family holiday', 'Self drive or overland',
  'Coast and islands', 'Culture and adventure', 'Not sure yet'
]);

function createTransporter() {
  const host = cleanLine(process.env.SMTP_HOST, 255);
  const user = cleanLine(process.env.SMTP_USER, 255);
  const pass = String(process.env.SMTP_PASSWORD || '');
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = String(process.env.SMTP_SECURE || 'true').toLowerCase() === 'true';
  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    name: cleanLine(process.env.SMTP_HELO, 255) || undefined,
    auth: { user, pass },
    tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 20000
  });
}
const transporter = createTransporter();

app.get('/api/health', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, service: 'african-gogo', version: BUILD_VERSION });
});

app.post('/api/enquiry', enquiryLimiter, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!req.is('application/json')) return res.status(415).json({ error: 'Unsupported request type.' });
    if (!allowedOrigin(req)) return res.status(403).json({ error: 'Request origin is not allowed.' });
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ error: 'Invalid enquiry.' });

    if (cleanLine(req.body.company, 200)) return res.json({ ok: true });
    const startedAt = Number(req.body.formStartedAt || 0);
    if (!Number.isFinite(startedAt) || startedAt <= 0 || Date.now() - startedAt < 1500) return res.json({ ok: true });

    const name = cleanLine(req.body.name, 100);
    const email = cleanLine(req.body.email, 160).toLowerCase();
    const phone = cleanLine(req.body.phone, 60);
    const rawInterest = cleanLine(req.body.interest, 100);
    const interest = INTERESTS.has(rawInterest) ? rawInterest : 'Not sure yet';
    const message = cleanMultiline(req.body.message, 5000);

    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
    if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (message.length < 5) return res.status(400).json({ error: 'Please tell us a little about your trip.' });
    if (!transporter) return res.status(503).json({ error: 'Email service is temporarily unavailable. Please contact African GoGo directly.' });

    const smtpUser = cleanLine(process.env.SMTP_USER, 255);
    const from = cleanLine(process.env.SMTP_FROM, 300) || `African GoGo via TimeShift Digital <${smtpUser}>`;
    const configuredTo = cleanLine(process.env.ENQUIRY_TO, 160);
    const to = validEmail(configuredTo) ? configuredTo : 'paola@africangogo.com';
    const configuredBcc = cleanLine(process.env.MEDIATOR_BCC, 160);
    const bcc = validEmail(configuredBcc) ? configuredBcc : undefined;
    const subject = `African GoGo website enquiry from ${name}`;
    const safe = {
      name: escapeHtml(name), email: escapeHtml(email), phone: escapeHtml(phone || 'Not supplied'),
      interest: escapeHtml(interest), message: escapeHtml(message).replace(/\n/g, '<br>')
    };

    await transporter.sendMail({
      from,
      to,
      bcc,
      replyTo: email,
      subject,
      disableFileAccess: true,
      disableUrlAccess: true,
      text: `New African GoGo website enquiry\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not supplied'}\nInterest: ${interest}\n\nTrip details:\n${message}\n`,
      html: `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#1f241f"><h2 style="color:#203027">New African GoGo website enquiry</h2><table style="width:100%;border-collapse:collapse"><tr><td style="padding:8px 0;font-weight:bold">Name</td><td>${safe.name}</td></tr><tr><td style="padding:8px 0;font-weight:bold">Email</td><td>${safe.email}</td></tr><tr><td style="padding:8px 0;font-weight:bold">Phone</td><td>${safe.phone}</td></tr><tr><td style="padding:8px 0;font-weight:bold">Interest</td><td>${safe.interest}</td></tr></table><div style="margin-top:22px;padding:18px;background:#f7f3eb;border-radius:12px"><strong>Trip details</strong><p>${safe.message}</p></div><p style="font-size:12px;color:#607661">Sent securely through the African GoGo website via TimeShift Digital</p></div>`
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('African GoGo enquiry send failed', error && error.code ? error.code : 'MAIL_ERROR');
    res.status(500).json({ error: 'We could not send your enquiry. Please try again or email African GoGo directly.' });
  }
});

app.get('/robots.txt', (req, res) => {
  const hostname = String(req.hostname || '').toLowerCase();
  const isPreview = SITE_ENV !== 'production' || hostname.includes('-preview.') || hostname.startsWith('preview.');
  res.type('text/plain').setHeader('Cache-Control', 'public, max-age=3600');
  if (isPreview) return res.send('User-agent: *\nDisallow: /\n');
  res.sendFile(path.join(PUBLIC_DIR, 'robots.txt'));
});

app.use(express.static(PUBLIC_DIR, {
  etag: true,
  lastModified: true,
  fallthrough: true,
  setHeaders(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const base = path.basename(filePath).toLowerCase();
    if (base === 'sw.js') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
    } else if (ext === '.html' || ext === '.xml' || ext === '.txt') {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    } else if (['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(ext)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable, no-transform');
    } else if (['.svg', '.css', '.js'].includes(ext)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }
  }
}));

app.use((req, res) => {
  if (req.accepts('html')) return res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
  res.status(404).json({ error: 'Not found' });
});

const server = app.listen(PORT, () => console.log(`African GoGo production app listening on ${PORT}`));

if (String(process.env.VERIFY_SMTP_ON_START || '').toLowerCase() === 'true' && transporter) {
  transporter.verify().then(() => console.log('African GoGo SMTP verification succeeded')).catch((error) => console.error('African GoGo SMTP verification failed', error && error.code ? error.code : 'SMTP_ERROR'));
}

function shutdown(signal) {
  console.log(`African GoGo received ${signal}`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
