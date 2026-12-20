// Fills the database with demo patients and orders so the app has something to show.
// Run: npm run seed   (WARNING: deletes all existing patients and orders first)
require('dotenv').config();
const mongoose = require('mongoose');
const Patient = require('./models/Patient');
const { Order, STATUSES } = require('./models/Order');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/labtrack';

const patients = [
  { name: 'Ravi Kumar', age: 34, gender: 'Male', phone: '9876543210' },
  { name: 'Sita Devi', age: 52, gender: 'Female', phone: '9123456780' },
  { name: 'Arjun Reddy', age: 28, gender: 'Male', phone: '9988776655' },
  { name: 'Lakshmi Prasanna', age: 45, gender: 'Female', phone: '9012345678' },
  { name: 'Mohammed Imran', age: 61, gender: 'Male', phone: '8899001122' },
  { name: 'Ananya Sharma', age: 19, gender: 'Female', phone: '7766554433' },
];

// [patient index, tests, how many stages to move forward]
const orders = [
  [0, ['CBC', 'Lipid Profile'], 4],
  [1, ['Thyroid Profile'], 3],
  [2, ['Blood Sugar (Fasting)', 'Urine Routine'], 2],
  [3, ['Liver Function Test'], 1],
  [4, ['CBC', 'Blood Sugar (Fasting)', 'Lipid Profile'], 0],
  [5, ['CBC'], 0],
  [1, ['Urine Routine'], 2],
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  await Patient.deleteMany({});
  await Order.deleteMany({});

  const created = await Patient.create(patients);

  for (const [p, tests, steps] of orders) {
    // Build the history the same way the API would: one stage at a time, in order.
    // Each stage is dated 45 minutes after the previous one so the history looks realistic.
    const start = Date.now() - steps * 45 * 60 * 1000;
    const history = [];
    for (let i = 0; i <= steps; i++) {
      history.push({ status: STATUSES[i], at: new Date(start + i * 45 * 60 * 1000) });
    }
    await Order.create({ patient: created[p]._id, tests, status: STATUSES[steps], history });
  }

  console.log(`Seeded ${created.length} patients and ${orders.length} orders`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
