const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  verifyToken: String,
  resetToken: String,
  resetExpires: Date,
}, { timestamps: true }));

// category: base | sauce | cheese | veggie
const Item = model('Item', new Schema({
  category: { type: String, enum: ['base', 'sauce', 'cheese', 'veggie'], required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  stock: { type: Number, default: 0, min: 0 },
  threshold: { type: Number, default: 20 },
  alerted: { type: Boolean, default: false },
}));

const Pizza = model('Pizza', new Schema({
  name: String, description: String, emoji: String,
  base: { type: Schema.Types.ObjectId, ref: 'Item' },
  sauce: { type: Schema.Types.ObjectId, ref: 'Item' },
  cheese: { type: Schema.Types.ObjectId, ref: 'Item' },
  veggies: [{ type: Schema.Types.ObjectId, ref: 'Item' }],
}));

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const Order = model('Order', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  pizzaName: { type: String, default: 'Custom Pizza' },
  base: { type: Schema.Types.ObjectId, ref: 'Item' },
  sauce: { type: Schema.Types.ObjectId, ref: 'Item' },
  cheese: { type: Schema.Types.ObjectId, ref: 'Item' },
  veggies: [{ type: Schema.Types.ObjectId, ref: 'Item' }],
  summary: String,
  amount: Number,
  paid: { type: Boolean, default: false },
  status: { type: String, enum: STATUSES, default: 'Order Received' },
  razorpayOrderId: String,
  razorpayPaymentId: String,
}, { timestamps: true }));

module.exports = { User, Item, Pizza, Order, STATUSES };
