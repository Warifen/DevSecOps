const nodemailer = require('nodemailer');

let transporter = null;
let initialized = false;

function init() {
  if (initialized) return;
  initialized = true;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.warn('[email] SMTP not configured — emails will be logged to stdout only');
    return;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT) || 587,
    secure: parseInt(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  transporter.verify()
    .then(() => console.log(`[email] SMTP ready (${SMTP_HOST}:${SMTP_PORT})`))
    .catch((e) => console.error('[email] SMTP verify failed:', e.message));
}

async function send({ to, subject, html, text }) {
  init();
  const from = process.env.SMTP_FROM || `Vault <noreply@${(process.env.FRONTEND_URL || 'localhost').replace(/^https?:\/\//, '')}>`;

  if (!transporter) {
    console.log('───────────────────────────────────────────────');
    console.log(`[email] (no SMTP) → would send to ${to}`);
    console.log(`        subject: ${subject}`);
    console.log(`        ${text || html.replace(/<[^>]+>/g, '').slice(0, 200)}`);
    console.log('───────────────────────────────────────────────');
    return { devMode: true };
  }

  const info = await transporter.sendMail({ from, to, subject, html, text });
  console.log(`[email] sent → ${to} (${info.messageId})`);
  return info;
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
