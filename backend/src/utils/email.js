/**
 * Email transport — supports two paths:
 *   1) Brevo HTTPS API (preferred — port 443, no SMTP outbound needed)
 *      → set BREVO_API_KEY (starts with xkeysib-)
 *   2) Generic SMTP via nodemailer (fallback)
 *      → set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
 *
 * If neither is configured, codes/links are logged to stdout (dev mode).
 */

const nodemailer = require('nodemailer');

let smtpTransporter = null;
let initialized = false;
let mode = 'none'; // 'api' | 'smtp' | 'none'

function init() {
  if (initialized) return;
  initialized = true;

  if (process.env.BREVO_API_KEY) {
    mode = 'api';
    console.log('[email] Brevo HTTP API ready');
    return;
  }

  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    smtpTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: parseInt(process.env.SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    smtpTransporter.verify()
      .then(() => { mode = 'smtp'; console.log(`[email] SMTP ready (${SMTP_HOST})`); })
      .catch((e) => console.error('[email] SMTP verify failed:', e.message));
    mode = 'smtp';
    return;
  }

  console.warn('[email] No transport configured — emails will be logged to stdout');
}

async function send({ to, subject, html, text }) {
  init();

  // Optional debug logger — set EMAIL_DEBUG=true to also log full email
  // contents to stdout (useful when SMTP/API delivery is being set up).
  // NEVER enable in real production.
  if (process.env.EMAIL_DEBUG === 'true') {
    console.log('━━━━━━━━━━━━━━━ [email DEBUG] ━━━━━━━━━━━━━━━');
    console.log(`  to:      ${to}`);
    console.log(`  subject: ${subject}`);
    console.log(`  text:    ${(text || '').slice(0, 300)}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  }

  const fromRaw = process.env.SMTP_FROM || `Vault <noreply@${(process.env.FRONTEND_URL || 'localhost').replace(/^https?:\/\//, '')}>`;
  // Parse "Name <email@host>" or just "email@host"
  const match = fromRaw.match(/^(.+?)\s*<\s*(.+@.+?)\s*>$/);
  const fromName = match ? match[1].replace(/^["']|["']$/g, '').trim() : 'Vault';
  const fromEmail = match ? match[2].trim() : fromRaw.trim();

  if (mode === 'api') {
    return sendViaApi({ to, subject, html, text, fromName, fromEmail });
  }
  if (mode === 'smtp' && smtpTransporter) {
    const info = await smtpTransporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to, subject, html, text,
    });
    console.log(`[email] (smtp) sent → ${to} (${info.messageId})`);
    return info;
  }

  // Fallback — log
  console.log('───────────────────────────────────────────────');
  console.log(`[email] (no transport) → ${to}`);
  console.log(`        subject: ${subject}`);
  console.log(`        ${(text || '').slice(0, 250)}`);
  console.log('───────────────────────────────────────────────');
  return { devMode: true };
}

async function sendViaApi({ to, subject, html, text, fromName, fromEmail }) {
  const payload = {
    sender: { name: fromName, email: fromEmail },
    to: [{ email: to }],
    subject,
    htmlContent: html,
    textContent: text,
  };
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
      'Accept': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Brevo API ${res.status}: ${txt}`);
  }
  const data = await res.json();
  console.log(`[email] (api) sent → ${to} (${data.messageId || 'ok'})`);
  return data;
}

// ── Templates ────────────────────────────────────────────
function emailLayout({ title, body, accent = '#6366ff' }) {
  return `
<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#0a0b13;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#e5e7eb;">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px;">
    <div style="background:linear-gradient(135deg,rgba(99,102,255,0.12),rgba(168,85,247,0.08));border:1px solid rgba(255,255,255,0.08);border-radius:24px;padding:40px 32px;">
      <div style="text-align:center;margin-bottom:24px;">
        <div style="display:inline-block;width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,${accent},#a855f7);line-height:56px;font-size:28px;">🔐</div>
        <h1 style="margin:16px 0 4px;font-size:24px;font-weight:700;color:#fff;letter-spacing:-0.02em;">Vault</h1>
        <p style="margin:0;color:#9ca3af;font-size:13px;">Password Manager</p>
      </div>
      <h2 style="font-size:20px;font-weight:600;color:#fff;margin:24px 0 12px;">${title}</h2>
      ${body}
      <hr style="border:none;border-top:1px solid rgba(255,255,255,0.08);margin:32px 0 20px;" />
      <p style="font-size:12px;color:#6b7280;line-height:1.5;margin:0;">
        Si tu n'as pas demandé cette opération, ignore ce mail.<br/>
        Email automatique — merci de ne pas y répondre.
      </p>
    </div>
    <p style="text-align:center;font-size:11px;color:#4b5563;margin-top:16px;">© Vault Password Manager · DevSecOps</p>
  </div>
</body></html>`;
}

async function send2FACode(to, code) {
  const html = emailLayout({
    title: 'Ton code de connexion',
    body: `
      <p style="color:#d1d5db;line-height:1.6;">Quelqu'un (probablement toi) tente de se connecter à ton coffre-fort. Saisis ce code pour terminer la connexion :</p>
      <div style="background:#0a0b13;border:1px solid rgba(99,102,255,0.4);border-radius:16px;padding:24px;text-align:center;margin:24px 0;">
        <div style="font-family:'JetBrains Mono',ui-monospace,monospace;font-size:36px;font-weight:600;color:#a3aaff;letter-spacing:0.5em;padding-left:0.5em;">${code}</div>
      </div>
      <p style="color:#9ca3af;font-size:13px;line-height:1.6;">⏱ Ce code expire dans <strong>5 minutes</strong>.<br/>🔒 Ne le partage avec personne.</p>
    `,
  });
  return send({
    to,
    subject: `Code de connexion Vault : ${code}`,
    html,
    text: `Ton code de connexion Vault : ${code}\n\nIl expire dans 5 minutes.`,
  });
}

async function sendResetLink(to, link) {
  const html = emailLayout({
    title: 'Réinitialiser ton mot de passe',
    accent: '#06b6d4',
    body: `
      <p style="color:#d1d5db;line-height:1.6;">On a reçu une demande de réinitialisation pour ce compte. Clique sur le bouton ci-dessous pour choisir un nouveau mot de passe :</p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${link}" style="display:inline-block;background:linear-gradient(135deg,#06b6d4,#6366ff);color:#fff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:12px;">Réinitialiser le mot de passe</a>
      </div>
      <p style="color:#9ca3af;font-size:13px;line-height:1.6;">Ou copie ce lien dans ton navigateur :<br/>
        <a href="${link}" style="color:#22d3ee;word-break:break-all;">${link}</a>
      </p>
      <p style="color:#9ca3af;font-size:13px;line-height:1.6;margin-top:16px;">⏱ Ce lien expire dans <strong>1 heure</strong>.</p>
    `,
  });
  return send({
    to,
    subject: 'Réinitialiser ton mot de passe Vault',
    html,
    text: `Réinitialise ton mot de passe : ${link}\n\nLe lien expire dans 1 heure.`,
  });
}

module.exports = { send2FACode, sendResetLink };
