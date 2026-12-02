const nodemailer = require('nodemailer');

const transporter = process.env.SMTP_HOST ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
}) : null;

async function sendMail(to, subject, html) {
  if (!transporter) {
    console.log(`\n[MAIL - SMTP not configured]\nTo: ${to}\nSubject: ${subject}\n${html.replace(/<[^>]+>/g, ' ')}\n`);
    return;
  }
  await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html });
}
module.exports = { sendMail };
