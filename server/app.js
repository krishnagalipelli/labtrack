const express = require('express');
const cors = require('cors');
const patientRoutes = require('./routes/patients');
const orderRoutes = require('./routes/orders');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/patients', patientRoutes);
app.use('/api/orders', orderRoutes);

// Keep these after the API routes.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
