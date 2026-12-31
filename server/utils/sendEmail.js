const nodemailer = require('nodemailer');

const sendSmtpEmail = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !to) {
    return { skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"Duoza" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });

  return { sent: true };
};

const sendMatchEmail = async (toEmail, partnerName) =>
  sendSmtpEmail({
    to: toEmail,
    subject: "It's a New Match!",
    html: `<h2>You matched with ${partnerName}!</h2><p>Open Duoza now to start chatting.</p>`,
  });

const sendVerificationEmail = async (toEmail, name, code) =>
  sendSmtpEmail({
    to: toEmail,
    subject: 'Verify your Duoza email address',
    html: `<h2>Hello ${name},</h2><p>Your Duoza email verification code is: <strong>${code}</strong></p><p>This code expires in 30 minutes.</p>`,
  });

const sendPasswordResetEmail = async (toEmail, name, code) =>
  sendSmtpEmail({
    to: toEmail,
    subject: 'Reset your Duoza password',
    html: `<h2>Hello ${name || 'there'},</h2><p>Use this password reset code to set a new password: <strong>${code}</strong></p><p>This code expires in 20 minutes.</p>`,
  });

module.exports = {
  sendMatchEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
};
