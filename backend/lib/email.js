import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST || 'sandbox.smtp.mailtrap.io',
    port: parseInt(process.env.MAILTRAP_PORT || '2525'),
    auth: {
      user: process.env.MAILTRAP_USER,
      pass: process.env.MAILTRAP_PASS,
    },
  });
  return transporter;
}

export async function sendWelcomeEmail(user) {
  try {
    const t = getTransporter();
    await t.sendMail({
      from: `"Unity Beatz Lab" <${process.env.MAIL_FROM || 'noreply@unitybeatzlab.com'}>`,
      to: user.email,
      subject: 'Karibu Unity Beatz Lab!',
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;background:#0f1110;color:#f5efe1;padding:32px;border-radius:16px;">
          <p style="letter-spacing:.2em;color:#d4a017;font-size:12px;margin:0 0 8px">Unity Beatz Lab</p>
          <h1 style="color:#2ecc71;font-size:30px;margin:0 0 8px;">Karibu, ${user.username}!</h1>
          <p style="line-height:1.7;font-size:15px;color:#f5efe1d0;">
            Akaunti yako iko tayari. Sasa unaweza kuunda nyimbo kwa msaada wa AI, kurekodi sauti yako,
            kuchapisha kazi zako, na kugundua beats kutoka kwa producers wa Tanzania.
          </p>
          <a href="${process.env.APP_URL || 'http://localhost:3001'}/create.html"
             style="display:inline-block;background:#1a7a4a;color:#fff;text-decoration:none;
                    padding:12px 24px;border-radius:10px;font-size:15px;margin:16px 0;font-weight:700;">
            Anza Kuunda
          </a>
          <p style="color:#f5efe180;font-size:13px;margin-top:24px;">Sauti ya Umoja. Nguvu ya Ubunifu.</p>
        </div>
      `,
    });
    console.log(`[email] Welcome email sent to ${user.email}`);
  } catch (err) {
    console.error('[email] Failed to send welcome email:', err.message);
  }
}

