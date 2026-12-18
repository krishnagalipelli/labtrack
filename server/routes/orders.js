const express = require('express');
const {
  getCatalog,
  createOrder,
  getOrders,
  getOrder,
  updateStatus,
  getStats,
} = require('../controllers/orders');

const router = express.Router();

// Fixed paths (/catalog, /stats) must come BEFORE /:id,
// otherwise Express would treat "stats" as an id.
router.get('/catalog', getCatalog);
router.get('/stats', getStats);
router.post('/', createOrder);
router.get('/', getOrders);
router.get('/:id', getOrder);
router.patch('/:id/status', updateStatus);

module.exports = router;
