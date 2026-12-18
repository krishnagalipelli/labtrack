const { Order, STATUSES, TEST_CATALOG } = require('../models/Order');
const Patient = require('../models/Patient');
const { ApiError } = require('../middleware/errorHandler');

// GET /api/orders/catalog  → the tests the lab offers (the frontend uses this for checkboxes)
function getCatalog(req, res) {
  res.json({ tests: TEST_CATALOG, statuses: STATUSES });
}

// POST /api/orders  → create a test order for an existing patient
async function createOrder(req, res) {
  const { patientId, tests } = req.body;
  if (!patientId) throw new ApiError(400, 'patientId is required');

  const patient = await Patient.findById(patientId);
  if (!patient) throw new ApiError(404, 'Patient not found');

  const order = await Order.create({ patient: patient._id, tests });
  await order.populate('patient', 'name phone');
  res.status(201).json(order);
}

// GET /api/orders?status=Processing  → list orders, newest first, optionally filtered by status
async function getOrders(req, res) {
  const { status } = req.query;
  const filter = {};
  if (status) {
    if (!STATUSES.includes(status)) throw new ApiError(400, `Unknown status: ${status}`);
    filter.status = status;
  }
  // populate() replaces the patient id with the patient's name and phone.
  const orders = await Order.find(filter).populate('patient', 'name phone').sort({ createdAt: -1 });
  res.json(orders);
}

// GET /api/orders/:id  → one order with full patient details
async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate('patient');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json(order);
}

// PATCH /api/orders/:id/status  → move the order to the next stage
// Body: { "status": "Sample Collected" }
// Rule: only the very next stage is allowed. No skipping, no going back.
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

// GET /api/orders/stats  → how many orders are in each stage (for the dashboard)
async function getStats(req, res) {
  // Aggregation: group all orders by status and count each group.
  const groups = await Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

  const stats = {};
  STATUSES.forEach((s) => (stats[s] = 0)); // start every status at 0
  groups.forEach((g) => (stats[g._id] = g.count));

  const total = Object.values(stats).reduce((a, b) => a + b, 0);
  res.json({ total, byStatus: stats });
}

module.exports = { getCatalog, createOrder, getOrders, getOrder, updateStatus, getStats };
