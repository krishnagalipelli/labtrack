const express = require('express');
const cors = require('cors');
const patientRoutes = require('./routes/patients');
const orderRoutes = require('./routes/orders');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The Express app is built here and exported, so tests can use it
// without starting a real server (see tests/api.test.js).
const app = express();

app.use(cors()); // allow the React app (on another port) to call this API
app.use(express.json()); // read JSON request bodies into req.body

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/patients', patientRoutes);
app.use('/api/orders', orderRoutes);

// These two must be last: unknown URLs, then the error handler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
