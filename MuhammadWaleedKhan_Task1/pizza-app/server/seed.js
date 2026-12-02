require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Item, Pizza } = require('./models');

const data = {
  base: [['Classic Hand-Tossed', 120], ['Thin Crust', 130], ['Whole Wheat', 140], ['Cheese Burst', 170], ['Multigrain', 150]],
  sauce: [['Tomato Marinara', 30], ['Pesto Basil', 40], ['Spicy Arrabbiata', 35], ['Garlic Cream', 40], ['Barbecue', 35]],
  cheese: [['Mozzarella', 60], ['Cheddar', 55], ['Parmesan', 65], ['Four-Cheese Blend', 80]],
  veggie: [['Onion', 15], ['Capsicum', 15], ['Mushroom', 25], ['Olives', 25], ['Sweet Corn', 20], ['Tomato', 15], ['Jalapeno', 20], ['Paneer', 40]],
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Item.deleteMany({}), Pizza.deleteMany({})]);
  const items = {};
  for (const [category, list] of Object.entries(data)) {
    for (const [name, price] of list) {
      items[name] = await Item.create({ category, name, price, stock: category === 'base' ? 50 : 40, threshold: category === 'base' ? 20 : 10 });
    }
  }
  const v = (...n) => n.map((x) => items[x]._id);
  await Pizza.insertMany([
    { name: 'Margherita', emoji: '🍕', description: 'Marinara, mozzarella and tomato on a hand-tossed base.', base: items['Classic Hand-Tossed']._id, sauce: items['Tomato Marinara']._id, cheese: items['Mozzarella']._id, veggies: v('Tomato') },
    { name: 'Garden Pesto', emoji: '🌿', description: 'Pesto, parmesan, capsicum, olives and mushroom.', base: items['Thin Crust']._id, sauce: items['Pesto Basil']._id, cheese: items['Parmesan']._id, veggies: v('Capsicum', 'Olives', 'Mushroom') },
    { name: 'Spicy Paneer', emoji: '🌶️', description: 'Arrabbiata, cheddar, paneer, onion and jalapeno.', base: items['Cheese Burst']._id, sauce: items['Spicy Arrabbiata']._id, cheese: items['Cheddar']._id, veggies: v('Paneer', 'Onion', 'Jalapeno') },
    { name: 'Farmhouse', emoji: '🌽', description: 'Four cheeses with corn, onion, capsicum and tomato.', base: items['Multigrain']._id, sauce: items['Garlic Cream']._id, cheese: items['Four-Cheese Blend']._id, veggies: v('Sweet Corn', 'Onion', 'Capsicum', 'Tomato') },
  ]);
  await User.deleteOne({ email: process.env.ADMIN_EMAIL });
  await User.create({ name: 'Admin', email: process.env.ADMIN_EMAIL, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10), role: 'admin', verified: true });
  console.log('Seeded inventory, pizzas and admin:', process.env.ADMIN_EMAIL);
  process.exit(0);
})();
