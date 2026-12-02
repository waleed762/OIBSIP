const router = require('express').Router();
const { Item, Order, STATUSES } = require('../models');
const { auth, adminOnly } = require('../middleware');
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

router.use(auth, adminOnly);

router.get('/inventory', wrap(async (req, res) => {
  res.json(await Item.find().sort('category name'));
}));

router.put('/inventory/:id', wrap(async (req, res) => {
  const { stock, threshold } = req.body;
  const update = {};
  if (stock !== undefined) { if (!(Number(stock) >= 0)) return res.status(400).json({ message: 'Stock must be 0 or more.' }); update.stock = Number(stock); }
  if (threshold !== undefined) { if (!(Number(threshold) >= 0)) return res.status(400).json({ message: 'Threshold must be 0 or more.' }); update.threshold = Number(threshold); }
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found.' });
  Object.assign(item, update);
  if (item.stock >= item.threshold) item.alerted = false; // allow a new alert next time it drops
  await item.save();
  res.json(item);
}));

router.get('/orders', wrap(async (req, res) => {
  res.json(await Order.find({ paid: true }).populate('user', 'name email').sort('-createdAt'));
}));

router.put('/orders/:id/status', wrap(async (req, res) => {
  if (!STATUSES.includes(req.body.status)) return res.status(400).json({ message: 'Invalid status.' });
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  res.json(order);
}));

module.exports = router;
