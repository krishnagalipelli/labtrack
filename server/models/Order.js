const mongoose = require('mongoose');

// The stages an order goes through, in order. An order can only move to the NEXT stage.
const STATUSES = ['Ordered', 'Sample Collected', 'Processing', 'Report Ready', 'Delivered'];

// The tests this lab offers, with prices in rupees.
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
    // A reference to the Patient document (like a foreign key in SQL).
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient is required'],
    },
    tests: {
      type: [{ type: String, enum: { values: Object.keys(TEST_CATALOG), message: 'Unknown test: {VALUE}' } }],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'Select at least one test',
      },
    },
    totalAmount: { type: Number, min: 0 },
    status: { type: String, enum: STATUSES, default: 'Ordered' },
    // A record of every status change and when it happened.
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

// Runs before every save: works out the total from the catalog
// and records the first history entry for a new order (unless one was given).
orderSchema.pre('save', function () {
  if (this.isModified('tests')) {
    this.totalAmount = this.tests.reduce((sum, t) => sum + (TEST_CATALOG[t] || 0), 0);
  }
  if (this.isNew && this.history.length === 0) {
    this.history.push({ status: this.status });
  }
});

const Order = mongoose.model('Order', orderSchema);

module.exports = { Order, STATUSES, TEST_CATALOG };
