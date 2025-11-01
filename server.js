require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const otps = new Map();

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function validEmail(email) {
  return email && email.toLowerCase().endsWith('@matrikiran.online');
}

function transporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_PASS }
  });
}

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

app.post('/send-otp', async (req, res) => {
  const { name, email } = req.body || {};
  if (!name || !email) return res.status(400).json({ ok: false, error: 'Missing fields' });
  if (!validEmail(email)) return res.status(400).json({ ok: false, error: 'Invalid domain' });

  const otp = generateOtp();
  otps.set(email.toLowerCase(), { otp, expires: Date.now() + 600000 });

  try {
    await transporter().sendMail({
      from: process.env.MAIL_FROM || process.env.GMAIL_USER,
      to: email,
      subject: 'Your verification code',
      text: `Hello ${name}, your verification code is ${otp}`,
      html: `<p>Hello ${name},</p><p>Your verification code is <b>${otp}</b></p>`
    });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Email failed' });
  }
});

app.post('/verify-otp', (req, res) => {
  const { email, otp } = req.body || {};
  const entry = otps.get(email?.toLowerCase());
  if (!entry) return res.status(400).json({ ok: false, error: 'No OTP sent' });
  if (Date.now() > entry.expires) return res.status(400).json({ ok: false, error: 'Expired' });
  if (otp !== entry.otp) return res.status(400).json({ ok: false, error: 'Incorrect' });
  otps.delete(email.toLowerCase());
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));
