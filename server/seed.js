// Warning: npm run seed deletes existing patients and orders first.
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

// Each row has the patient index, tests and number of status changes.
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

  const savedPatients = await Patient.create(patients);

  const stageInterval = 45 * 60 * 1000; // 45 minutes
  for (const [patientIndex, tests, steps] of orders) {
    const start = Date.now() - steps * stageInterval;
    const history = [];
    for (let i = 0; i <= steps; i++) {
      history.push({ status: STATUSES[i], at: new Date(start + i * stageInterval) });
    }
    await Order.create({ patient: savedPatients[patientIndex]._id, tests, status: STATUSES[steps], history });
  }

  console.log(`Seeded ${savedPatients.length} patients and ${orders.length} orders`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
