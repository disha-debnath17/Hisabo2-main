/**
 * Email service for Hisabo.
 *
 * Uses nodemailer. Configure the following env vars:
 *   SMTP_HOST      – e.g. smtp.gmail.com
 *   SMTP_PORT      – e.g. 587
 *   SMTP_USER      – your Gmail / SMTP address
 *   SMTP_PASS      – app password (Gmail: Settings → Security → App Passwords)
 *   SMTP_FROM      – display address, e.g. "Hisabo <noreply@yourshop.com>"
 *
 * If none of the above are set the service falls back to Ethereal (a free test
 * mail-catcher that logs a preview URL to the console instead of sending real
 * email).  This lets the forgot-password flow work in development without any
 * extra setup.
 */

let nodemailer;
try {
  nodemailer = require('nodemailer');
} catch {
  nodemailer = null;
}

let _transporter = null;

async function getTransporter() {
  if (_transporter) return _transporter;

  if (!nodemailer) {
    throw new Error(
      'nodemailer is not installed. Run: npm install nodemailer   inside hisaab-kitaab-backend/'
    );
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    _transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
  } else {
    // Ethereal fallback — great for hackathon demos
    const testAccount = await nodemailer.createTestAccount();
    _transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    console.log(
      '[emailService] No SMTP_* env vars found. Using Ethereal test account:',
      testAccount.user
    );
  }

  return _transporter;
}

const FROM_ADDRESS =
  process.env.SMTP_FROM || '"Hisabo" <noreply@hisaab-kitaab.app>';

/**
 * Send a password-reset email.
 * @param {string} toEmail  - recipient email
 * @param {string} toName   - recipient display name
 * @param {string} resetUrl - full reset URL containing the token
 */
async function sendPasswordResetEmail(toEmail, toName, resetUrl) {
  const transporter = await getTransporter();

  const info = await transporter.sendMail({
    from: FROM_ADDRESS,
    to: `"${toName}" <${toEmail}>`,
    subject: 'Hisabo – Reset your password',
    text: [
      `Namaste ${toName},`,
      '',
      'We received a request to reset the password for your Hisabo account.',
      '',
      'Click the link below to set a new password (valid for 15 minutes):',
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
      '',
      '— Hisabo'
    ].join('\n'),
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e0ddd5;border-radius:12px;background:#fbf9f4">
        <h2 style="color:#135d47;margin-top:0">Reset your password</h2>
        <p>Namaste <strong>${toName}</strong>,</p>
        <p>We received a request to reset the password for your <strong>Hisabo</strong> account.</p>
        <p>Click the button below to set a new password. This link is valid for <strong>15 minutes</strong>.</p>
        <p style="text-align:center;margin:28px 0">
          <a href="${resetUrl}"
             style="background:#135d47;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:700;font-size:15px;display:inline-block">
            Reset Password
          </a>
        </p>
        <p style="color:#666;font-size:13px">If the button doesn't work, copy and paste this link into your browser:</p>
        <p style="word-break:break-all;font-size:12px;color:#135d47">${resetUrl}</p>
        <hr style="border:none;border-top:1px solid #e0ddd5;margin:24px 0">
        <p style="color:#999;font-size:12px">If you did not request this, you can safely ignore this email. Your password will not change.</p>
      </div>
    `
  });

  // Log Ethereal preview URL in dev
  if (nodemailer.getTestMessageUrl && nodemailer.getTestMessageUrl(info)) {
    console.log('[emailService] Preview URL:', nodemailer.getTestMessageUrl(info));
  }

  return info;
}

module.exports = { sendPasswordResetEmail };
