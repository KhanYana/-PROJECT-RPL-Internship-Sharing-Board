const nodemailer = require('nodemailer');
const { isPlaceholderValue } = require('./aiEmailService');

/**
 * Mengirim email notifikasi hasil verifikasi ke perusahaan melalui SMTP (FR-10 / UC-10).
 * Tidak melempar exception agar kegagalan SMTP tidak menggagalkan penyimpanan verifikasi admin.
 */
const sendVerificationEmail = async ({ to, subject, text, html }) => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!to || typeof to !== 'string' || !to.trim()) {
    return {
      sent: false,
      recipient: null,
      error: 'Email perusahaan tidak ditemukan.',
    };
  }

  if (isPlaceholderValue(host) || isPlaceholderValue(user) || isPlaceholderValue(pass)) {
    return {
      sent: false,
      recipient: to.trim(),
      error: 'Konfigurasi SMTP (SMTP_USER/SMTP_PASS) belum diisi di backend/.env.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: host.trim(),
      port,
      secure: port === 465,
      auth: {
        user: user.trim(),
        pass: pass.trim(),
      },
    });

    const info = await transporter.sendMail({
      from: `"Internship Sharing Board" <${from.trim()}>`,
      to: to.trim(),
      subject,
      text,
      html,
    });

    return {
      sent: true,
      recipient: to.trim(),
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('[EmailService] Gagal mengirim email verifikasi:', error.message);
    return {
      sent: false,
      recipient: to.trim(),
      error: error.message || 'Gagal mengirim email melalui SMTP.',
    };
  }
};

module.exports = {
  sendVerificationEmail,
};
