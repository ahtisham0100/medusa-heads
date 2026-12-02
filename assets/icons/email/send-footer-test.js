// Sends a test email with the Medusa Heads footer, icon embedded by CID.
//
//   npm install nodemailer
//   set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO
//   node send-footer-test.js            -> PNG icon (works in Gmail, Outlook, Apple Mail)
//   node send-footer-test.js --svg      -> SVG icon (Apple Mail / iOS only; Gmail and Outlook show nothing)
//
// The footer HTML refers to the icon as src="cid:medusa-mark". The attachment below carries the same cid,
// so the mail client shows it inline instead of as a separate attachment.
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const useSvg = process.argv.includes('--svg');
const icon = useSvg
  ? { filename: 'medusa-mark.svg', file: 'medusa-mark-tile.svg', contentType: 'image/svg+xml' }
  : { filename: 'medusa-mark.png', file: 'medusa-mark-tile-96.png', contentType: 'image/png' };

const footer = fs.readFileSync(path.join(__dirname, 'footer-cid.html'), 'utf8').replace(/<!--[\s\S]*?-->/, '');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

transporter
  .sendMail({
    from: process.env.MAIL_FROM,
    to: process.env.MAIL_TO,
    subject: `Medusa Heads footer test (${useSvg ? 'SVG' : 'PNG'} via CID)`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#111">Hello,<br><br>This is a footer test.</div>${footer}`,
    attachments: [
      {
        filename: icon.filename,
        path: path.join(__dirname, icon.file),
        contentType: icon.contentType,
        cid: 'medusa-mark',          // must match src="cid:medusa-mark"
        contentDisposition: 'inline',
      },
    ],
  })
  .then((info) => console.log('Sent:', info.messageId))
  .catch((err) => { console.error(err.message); process.exit(1); });
