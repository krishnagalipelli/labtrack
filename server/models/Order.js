const mongoose = require('mongoose');

const STATUSES = ['Ordered', 'Sample Collected', 'Processing', 'Report Ready', 'Delivered'];

// Prices in rupees
const TEST_CATALOG = {
  CBC: 300,
  'Blood Sugar (Fasting)': 100,
  'Lipid Profile': 600,
  'Thyroid Profile': 500,
  'Liver Function Test': 700,
  'Urine Routine': 150,
};

const orderSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient is required'],
    },
    tests: {
      type: [{ type: String, enum: { values: Object.keys(TEST_CATALOG), message: 'Unknown test: {VALUE}' } }],
      validate: {
        validator: (tests) => tests.length > 0,
        message: 'Select at least one test',
      },
    },
    totalAmount: { type: Number, min: 0 },
    status: { type: String, enum: STATUSES, default: 'Ordered' },
    history: [
      {
        status: { type: String, enum: STATUSES },
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

orderSchema.pre('save', function () {
  if (this.isModified('tests')) {
    let total = 0;
    for (const test of this.tests) {
      total += TEST_CATALOG[test] || 0;
    }
    this.totalAmount = total;
  }

  // Demo orders already have a history.
  if (this.isNew && this.history.length === 0) {
    this.history.push({ status: this.status });
  }
});

const Order = mongoose.model('Order', orderSchema);

module.exports = { Order, STATUSES, TEST_CATALOG };
