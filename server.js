require('dotenv').config();
const path = require('path');
const express = require('express');
const nodemailer = require('nodemailer');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const app = express();
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(compression());
app.use(express.json({ limit: '40kb' }));
app.use(express.urlencoded({ extended: false, limit: '40kb' }));

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many enquiry attempts Please wait a few minutes and try again' }
});

function clean(value, max = 1000) {
  return String(value || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}
function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 160;
}

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = String(process.env.SMTP_SECURE || 'true').toLowerCase() === 'true';
  return nodemailer.createTransport({
    host,
    port,
    secure,
    name: process.env.SMTP_HELO || undefined,
    auth: { user, pass },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 20000
  });
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mailConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) });
});

app.post('/api/enquiry', enquiryLimiter, async (req, res) => {
  try {
    // Honeypot field for simple bot suppression. Return success so bots do not retry.
    if (clean(req.body.company, 200)) return res.json({ ok: true });

    const name = clean(req.body.name, 100);
    const email = clean(req.body.email, 160);
    const phone = clean(req.body.phone, 60);
    const interest = clean(req.body.interest, 100);
    const message = clean(req.body.message, 5000);

    if (name.length < 2) return res.status(400).json({ error: 'Please enter your name' });
    if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
    if (message.length < 5) return res.status(400).json({ error: 'Please tell us a little about your trip' });

    const transporter = createTransporter();
    if (!transporter) {
      console.error('African GOGO mail is not configured Check SMTP environment variables');
      return res.status(503).json({ error: 'Email service is temporarily unavailable Please contact Paola directly' });
    }

    const smtpUser = process.env.SMTP_USER;
    const from = process.env.SMTP_FROM || `African GOGO via TimeShift Digital <${smtpUser}>`;
    const to = process.env.ENQUIRY_TO || 'paola@africangogo.com';
    const bcc = clean(process.env.MEDIATOR_BCC, 160) || undefined;
    const subject = `African GOGO website enquiry from ${name}`;
    const safe = {
      name: escapeHtml(name), email: escapeHtml(email), phone: escapeHtml(phone || 'Not supplied'),
      interest: escapeHtml(interest || 'Not specified'), message: escapeHtml(message).replace(/\n/g, '<br>')
    };

    await transporter.sendMail({
      from,
      to,
      bcc,
      replyTo: email,
      subject,
      text: `New African GOGO website enquiry\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not supplied'}\nInterest: ${interest || 'Not specified'}\n\nTrip details:\n${message}\n`,
      html: `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#1f241f"><h2 style="color:#203027">New African GOGO website enquiry</h2><table style="width:100%;border-collapse:collapse"><tr><td style="padding:8px 0;font-weight:bold">Name</td><td>${safe.name}</td></tr><tr><td style="padding:8px 0;font-weight:bold">Email</td><td>${safe.email}</td></tr><tr><td style="padding:8px 0;font-weight:bold">Phone</td><td>${safe.phone}</td></tr><tr><td style="padding:8px 0;font-weight:bold">Interest</td><td>${safe.interest}</td></tr></table><div style="margin-top:22px;padding:18px;background:#f7f3eb;border-radius:12px"><strong>Trip details</strong><p>${safe.message}</p></div><p style="font-size:12px;color:#607661">Sent securely through the African GOGO website via TimeShift Digital</p></div>`
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('African GOGO enquiry send failed', error && error.message ? error.message : error);
    res.status(500).json({ error: 'We could not send your enquiry Please try again or email Paola directly' });
  }
});

app.use(express.static(PUBLIC_DIR, {
  etag: true,
  lastModified: true,
  setHeaders(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.html') res.setHeader('Cache-Control', 'no-cache');
    else if (['.jpg','.jpeg','.png','.webp','.svg'].includes(ext)) res.setHeader('Cache-Control', 'public, max-age=86400');
    else if (['.css','.js'].includes(ext)) res.setHeader('Cache-Control', 'public, max-age=3600');
  }
}));

app.use((req, res) => {
  if (req.accepts('html')) return res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => console.log(`African GOGO app listening on ${PORT}`));
