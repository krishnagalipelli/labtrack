const Patient = require('../models/Patient');
const { ApiError } = require('../middleware/errorHandler');

async function createPatient(req, res) {
  const { name, age, gender, phone } = req.body;
  const patient = await Patient.create({ name, age, gender, phone });
  res.status(201).json(patient);
}

async function getPatients(req, res) {
  const { search } = req.query;
  let filter = {};
  if (search) {
    // Search for characters like "(" literally.
    const searchText = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter = {
      $or: [
        { name: { $regex: searchText, $options: 'i' } },
        { phone: { $regex: searchText } },
      ],
    };
  }
  const patients = await Patient.find(filter).sort({ createdAt: -1 });
  res.json(patients);
}

async function getPatient(req, res) {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Patient not found');
  res.json(patient);
}

module.exports = { createPatient, getPatients, getPatient };
