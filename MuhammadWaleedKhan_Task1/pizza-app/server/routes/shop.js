const router = require('express').Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { Item, Pizza, Order } = require('../models');
const { auth, userOnly } = require('../middleware');

const rzp = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

router.get('/catalog', auth, wrap(async (req, res) => {
  const items = await Item.find({ stock: { $gt: 0 } }).select('-alerted -threshold');
  res.json({
    bases: items.filter((i) => i.category === 'base'),
    sauces: items.filter((i) => i.category === 'sauce'),
    cheeses: items.filter((i) => i.category === 'cheese'),
    veggies: items.filter((i) => i.category === 'veggie'),
  });
}));

router.get('/pizzas', auth, wrap(async (req, res) => {
  const pizzas = await Pizza.find().populate('base sauce cheese veggies', 'name price');
  res.json(pizzas.map((p) => ({
    ...p.toObject(),
    price: [p.base, p.sauce, p.cheese, ...p.veggies].reduce((s, i) => s + (i ? i.price : 0), 0),
  })));
}));

async function buildOrder(body) {
  const { base, sauce, cheese, veggies = [] } = body;
  if (!base || !sauce || !cheese) throw Object.assign(new Error('Choose a base, a sauce and a cheese.'), { status: 400 });
  const ids = [base, sauce, cheese, ...veggies];
  const items = await Item.find({ _id: { $in: ids } });
  const by = Object.fromEntries(items.map((i) => [String(i._id), i]));
  const need = {};
  ids.forEach((id) => { need[id] = (need[id] || 0) + 1; });
  for (const id of Object.keys(need)) {
    if (!by[id]) throw Object.assign(new Error('An ingredient is no longer available.'), { status: 400 });
    if (by[id].stock < need[id]) throw Object.assign(new Error(`${by[id].name} is out of stock.`), { status: 409 });
  }
  if (by[base].category !== 'base' || by[sauce].category !== 'sauce' || by[cheese].category !== 'cheese' ||
      veggies.some((v) => by[v].category !== 'veggie')) throw Object.assign(new Error('Invalid selection.'), { status: 400 });
  const amount = ids.reduce((s, id) => s + by[id].price, 0);
  const summary = [by[base].name, by[sauce].name, by[cheese].name, ...veggies.map((v) => by[v].name)].join(', ');
  return { base, sauce, cheese, veggies, amount, summary };
}

// Step 1: create DB order + Razorpay order
router.post('/orders/create', auth, userOnly, wrap(async (req, res) => {
  let data;
  try { data = await buildOrder(req.body); } catch (e) { return res.status(e.status || 500).json({ message: e.message }); }
  const order = await Order.create({ ...data, user: req.user._id, pizzaName: req.body.pizzaName || 'Custom Pizza' });
  const rz = await rzp().orders.create({ amount: data.amount * 100, currency: 'INR', receipt: String(order._id) });
  order.razorpayOrderId = rz.id; await order.save();
  res.json({ orderId: order._id, razorpayOrderId: rz.id, amount: data.amount, key: process.env.RAZORPAY_KEY_ID });
}));

// Step 2: verify signature, confirm order, decrement stock
router.post('/orders/verify', auth, userOnly, wrap(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order || order.razorpayOrderId !== razorpay_order_id) return res.status(404).json({ message: 'Order not found.' });
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  if (expected !== razorpay_signature) return res.status(400).json({ message: 'Payment verification failed.' });
  if (!order.paid) {
    order.paid = true; order.razorpayPaymentId = razorpay_payment_id; order.status = 'Order Received';
    await order.save();
    for (const id of [order.base, order.sauce, order.cheese, ...order.veggies]) {
      await Item.updateOne({ _id: id, stock: { $gt: 0 } }, { $inc: { stock: -1 } });
    }
  }
  res.json({ message: 'Payment successful. Your order is confirmed.', order });
}));

router.get('/orders/mine', auth, userOnly, wrap(async (req, res) => {
  res.json(await Order.find({ user: req.user._id, paid: true }).sort('-createdAt'));
}));

module.exports = router;
