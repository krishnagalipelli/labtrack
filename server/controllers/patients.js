const Patient = require('../models/Patient');
const { ApiError } = require('../middleware/errorHandler');

// POST /api/patients  → register a new patient
async function createPatient(req, res) {
  const { name, age, gender, phone } = req.body; // only take the fields we expect
  const patient = await Patient.create({ name, age, gender, phone });
  res.status(201).json(patient);
}

// GET /api/patients?search=ravi  → list patients, optionally searching by name or phone
async function getPatients(req, res) {
  const { search } = req.query;
  let filter = {};
  if (search) {
    // Escape special regex characters so user input is treated as plain text.
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter = { $or: [{ name: { $regex: safe, $options: 'i' } }, { phone: { $regex: safe } }] };
  }
  const patients = await Patient.find(filter).sort({ createdAt: -1 });
  res.json(patients);
}

// GET /api/patients/:id  → one patient
async function getPatient(req, res) {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Patient not found');
  res.json(patient);
}

module.exports = { createPatient, getPatients, getPatient };
