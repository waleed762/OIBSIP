const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const { sendMail } = require('../mailer');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e || '');
const passOk = (p) => typeof p === 'string' && p.length >= 8 && /\d/.test(p);

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !emailOk(email)) return res.status(400).json({ message: 'Enter your name and a valid email.' });
  if (!passOk(password)) return res.status(400).json({ message: 'Password needs 8+ characters and at least 1 number.' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists.' });
  const verifyToken = crypto.randomBytes(32).toString('hex');
  // role is always "user" here: admins can never be created through registration
  await User.create({ name, email, password: await bcrypt.hash(password, 10), verifyToken });
  const link = `${process.env.CLIENT_URL}/verify/${verifyToken}`;
  await sendMail(email, 'Verify your Pizza Palace account', `<p>Hi ${name},</p><p>Confirm your email to start ordering: <a href="${link}">${link}</a></p>`);
  res.status(201).json({ message: 'Account created. Check your email for the verification link.' });
});

router.post('/verify', async (req, res) => {
  const user = await User.findOne({ verifyToken: req.body.token });
  if (!user) return res.status(400).json({ message: 'This verification link is invalid or already used.' });
  user.verified = true; user.verifyToken = undefined; await user.save();
  res.json({ message: 'Email verified. You can log in now.' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase(), role: 'user' });
  if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Incorrect email or password.' });
  if (!user.verified) return res.status(403).json({ message: 'Verify your email before logging in.' });
  res.json({ token: sign(user), user: pub(user) });
});

router.post('/admin-login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase(), role: 'admin' });
  if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Incorrect admin credentials.' });
  res.json({ token: sign(user), user: pub(user) });
});

router.post('/forgot', async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || '').toLowerCase(), role: 'user' });
  if (user) {
    user.resetToken = crypto.randomBytes(32).toString('hex');
    user.resetExpires = Date.now() + 3600 * 1000;
    await user.save();
    const link = `${process.env.CLIENT_URL}/reset/${user.resetToken}`;
    await sendMail(user.email, 'Reset your Pizza Palace password', `<p>Reset your password (valid for 1 hour): <a href="${link}">${link}</a></p>`);
  }
  res.json({ message: 'If that email is registered, a reset link is on its way.' });
});

router.post('/reset', async (req, res) => {
  const { token, password } = req.body;
  if (!passOk(password)) return res.status(400).json({ message: 'Password needs 8+ characters and at least 1 number.' });
  const user = await User.findOne({ resetToken: token, resetExpires: { $gt: Date.now() } });
  if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
  user.password = await bcrypt.hash(password, 10);
  user.resetToken = undefined; user.resetExpires = undefined; await user.save();
  res.json({ message: 'Password updated. You can log in now.' });
});

module.exports = router;
