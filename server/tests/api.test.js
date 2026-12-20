const { describe, test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Patient = require('../models/Patient');
const { Order } = require('../models/Order');

// Tests use a separate database so they never touch real data.
const TEST_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/labtrack_test';

const validPatient = { name: 'Ravi Kumar', age: 34, gender: 'Male', phone: '9876543210' };

before(async () => {
  await mongoose.connect(TEST_URI);
  await Patient.init(); // make sure the unique index on phone exists
});

beforeEach(async () => {
  // Start every test with empty collections.
  await Patient.deleteMany({});
  await Order.deleteMany({});
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Patients', () => {
  test('creates a patient', async () => {
    const res = await request(app).post('/api/patients').send(validPatient);
    assert.equal(res.status, 201);
    assert.equal(res.body.name, 'Ravi Kumar');
    assert.ok(res.body._id);
  });

  test('rejects missing and invalid fields with 400', async () => {
    const res = await request(app).post('/api/patients').send({ name: 'R', age: -5, phone: '123' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Validation failed');
    assert.ok(res.body.details.length >= 4); // name, age, gender, phone
  });

  test('rejects a duplicate phone with 409', async () => {
    await request(app).post('/api/patients').send(validPatient);
    const res = await request(app).post('/api/patients').send({ ...validPatient, name: 'Someone Else' });
    assert.equal(res.status, 409);
  });

  test('searches by name (case-insensitive)', async () => {
    await request(app).post('/api/patients').send(validPatient);
    await request(app).post('/api/patients').send({ name: 'Sita Devi', age: 50, gender: 'Female', phone: '9123456780' });
    const res = await request(app).get('/api/patients?search=ravi');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].name, 'Ravi Kumar');
  });

  test('searches by part of a phone number', async () => {
    await request(app).post('/api/patients').send(validPatient);
    await request(app).post('/api/patients').send({ name: 'Sita Devi', age: 50, gender: 'Female', phone: '9123456780' });
    const res = await request(app).get('/api/patients?search=43210');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].phone, '9876543210');
  });

  test('treats special characters in search as plain text without crashing', async () => {
    await request(app).post('/api/patients').send(validPatient);
    const res = await request(app).get(`/api/patients?search=${encodeURIComponent('(')}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 0);
  });

  test('returns 400 for a malformed id and 404 for an unknown id', async () => {
    assert.equal((await request(app).get('/api/patients/abc')).status, 400);
    const unknownId = new mongoose.Types.ObjectId();
    assert.equal((await request(app).get(`/api/patients/${unknownId}`)).status, 404);
  });
});

describe('Orders', () => {
  let patientId;
  beforeEach(async () => {
    const res = await request(app).post('/api/patients').send(validPatient);
    patientId = res.body._id;
  });

  test('creates an order and calculates the total', async () => {
    const res = await request(app).post('/api/orders').send({ patientId, tests: ['CBC', 'Lipid Profile'] });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'Ordered');
    assert.equal(res.body.totalAmount, 900); // 300 + 600
    assert.equal(res.body.patient.name, 'Ravi Kumar');
    assert.equal(res.body.history.length, 1);
  });

  test('rejects an order with no tests or an unknown test', async () => {
    assert.equal((await request(app).post('/api/orders').send({ patientId, tests: [] })).status, 400);
    assert.equal((await request(app).post('/api/orders').send({ patientId, tests: ['MRI'] })).status, 400);
  });

  test('rejects an order for a patient that does not exist', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ patientId: new mongoose.Types.ObjectId(), tests: ['CBC'] });
    assert.equal(res.status, 404);
  });

  test('moves status forward one stage at a time', async () => {
    const order = (await request(app).post('/api/orders').send({ patientId, tests: ['CBC'] })).body;
    const steps = ['Sample Collected', 'Processing', 'Report Ready', 'Delivered'];
    for (const status of steps) {
      const res = await request(app).patch(`/api/orders/${order._id}/status`).send({ status });
      assert.equal(res.status, 200);
      assert.equal(res.body.status, status);
    }
    const final = await request(app).get(`/api/orders/${order._id}`);
    assert.deepEqual(final.body.history.map((h) => h.status), ['Ordered', ...steps]);
  });

  test('blocks skipping a stage', async () => {
    const order = (await request(app).post('/api/orders').send({ patientId, tests: ['CBC'] })).body;
    const res = await request(app).patch(`/api/orders/${order._id}/status`).send({ status: 'Delivered' });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /Next allowed: "Sample Collected"/);
  });

  test('filters orders by status and reports stats', async () => {
    const a = (await request(app).post('/api/orders').send({ patientId, tests: ['CBC'] })).body;
    await request(app).post('/api/orders').send({ patientId, tests: ['Urine Routine'] });
    await request(app).patch(`/api/orders/${a._id}/status`).send({ status: 'Sample Collected' });

    const filtered = await request(app).get('/api/orders?status=Ordered');
    assert.equal(filtered.body.length, 1);

    const stats = await request(app).get('/api/orders/stats');
    assert.equal(stats.body.total, 2);
    assert.equal(stats.body.byStatus.Ordered, 1);
    assert.equal(stats.body.byStatus['Sample Collected'], 1);
    assert.equal(stats.body.byStatus.Delivered, 0);
  });
});

describe('General', () => {
  test('unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/nothing');
    assert.equal(res.status, 404);
    assert.match(res.body.error, /Route not found/);
  });

  test('bad JSON returns 400', async () => {
    const res = await request(app)
      .post('/api/patients')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    assert.equal(res.status, 400);
  });
});
