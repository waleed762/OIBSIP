const jwt = require('jsonwebtoken');
const { User } = require('./models');

async function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Please log in to continue.' });
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user) return res.status(401).json({ message: 'Account not found.' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }
}
const adminOnly = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin access only.' });
const userOnly = (req, res, next) =>
  req.user.role === 'user' ? next() : res.status(403).json({ message: 'Use a customer account to order.' });

module.exports = { auth, adminOnly, userOnly };
