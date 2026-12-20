const express = require('express');
const { createPatient, getPatients, getPatient } = require('../controllers/patients');

const router = express.Router();

router.post('/', createPatient);
router.get('/', getPatients);
router.get('/:id', getPatient);

module.exports = router;
