const { Order, STATUSES, TEST_CATALOG } = require('../models/Order');
const Patient = require('../models/Patient');
const { ApiError } = require('../middleware/errorHandler');

function getCatalog(req, res) {
  res.json({ tests: TEST_CATALOG, statuses: STATUSES });
}

async function createOrder(req, res) {
  const { patientId, tests } = req.body;
  if (!patientId) throw new ApiError(400, 'patientId is required');

  const patient = await Patient.findById(patientId);
  if (!patient) throw new ApiError(404, 'Patient not found');

  const order = await Order.create({ patient: patient._id, tests });
  await order.populate('patient', 'name phone');
  res.status(201).json(order);
}

async function getOrders(req, res) {
  const { status } = req.query;
  const filter = {};
  if (status) {
    if (!STATUSES.includes(status)) throw new ApiError(400, `Unknown status: ${status}`);
    filter.status = status;
  }
  const orders = await Order.find(filter)
    .populate('patient', 'name phone')
    .sort({ createdAt: -1 });
  res.json(orders);
}

async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate('patient');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json(order);
}

async function updateStatus(req, res) {
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw new ApiError(400, `Unknown status: ${status}`);

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const currentIndex = STATUSES.indexOf(order.status);
  const nextStatus = STATUSES[currentIndex + 1];

  if (!nextStatus) throw new ApiError(400, 'Order is already delivered');
  if (status !== nextStatus) {
    throw new ApiError(400, `Cannot move from "${order.status}" to "${status}". Next allowed: "${nextStatus}"`);
  }

  order.status = status;
  order.history.push({ status });
  await order.save();
  await order.populate('patient', 'name phone');
  res.json(order);
}

async function getStats(req, res) {
  const groups = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // Show empty stages on the dashboard too.
  const byStatus = {};
  for (const status of STATUSES) {
    byStatus[status] = 0;
  }

  for (const group of groups) {
    byStatus[group._id] = group.count;
  }

  let total = 0;
  for (const count of Object.values(byStatus)) {
    total += count;
  }

  res.json({ total, byStatus });
}

module.exports = { getCatalog, createOrder, getOrders, getOrder, updateStatus, getStats };
