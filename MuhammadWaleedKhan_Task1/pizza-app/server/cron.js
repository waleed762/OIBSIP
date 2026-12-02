const cron = require('node-cron');
const { Item, User } = require('./models');
const { sendMail } = require('./mailer');

async function checkStock() {
  const low = await Item.find({ $expr: { $lt: ['$stock', '$threshold'] }, alerted: false });
  if (!low.length) return;
  const admins = await User.find({ role: 'admin' });
  const rows = low.map((i) => `<li>${i.name} (${i.category}): <b>${i.stock}</b> left (threshold ${i.threshold})</li>`).join('');
  for (const a of admins) await sendMail(a.email, `Low stock alert: ${low.length} item(s)`, `<p>These items are below their threshold:</p><ul>${rows}</ul>`);
  await Item.updateMany({ _id: { $in: low.map((i) => i._id) } }, { alerted: true });
  console.log(`Low-stock email sent for ${low.length} item(s).`);
}

function start() {
  const schedule = process.env.CRON_SCHEDULE || '*/30 * * * *';
  cron.schedule(schedule, () => checkStock().catch(console.error));
  console.log(`Low-stock job scheduled: ${schedule}`);
  checkStock().catch(console.error);
}
module.exports = { start, checkStock };
