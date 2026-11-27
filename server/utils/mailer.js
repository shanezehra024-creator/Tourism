import nodemailer from "nodemailer";

// Sends plain-text email through Gmail. If EMAIL_USER / EMAIL_PASS / OWNER_EMAIL are not set
// in .env, it just prints a note and carries on, so the site works without email set up.
let transporter = null;

function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  transporter ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  return transporter;
}

// sendMail({ subject, text, to? })  ->  true if sent, false if skipped
export async function sendMail({ to = process.env.OWNER_EMAIL, subject, text }) {
  const t = getTransporter();
  if (!t || !to) {
    console.log(`[email skipped: set EMAIL_USER, EMAIL_PASS and OWNER_EMAIL in .env] ${subject}`);
    return false;
  }
  await t.sendMail({ from: `"Northern Trails" <${process.env.EMAIL_USER}>`, to, subject, text });
  return true;
}
