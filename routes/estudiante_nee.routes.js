// backend/routes/estudiante_nee.routes.js
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');

const {
  asignarNee,
  getNeeEstudiante,
  updateNeeAsignado,
  desactivarNee
} = require('../controllers/estudiante_nee/estudiante_nee.controller');

// Asignar un NEE a un estudiante
router.post('/asignar', verifyToken, asignarNee);

// Listar todos los NEE de un estudiante
router.get('/:estudiante_id', verifyToken, getNeeEstudiante);

// Actualizar un NEE asignado
router.put('/:estudiante_id/:nee_tipo_id', verifyToken, updateNeeAsignado);

// Desactivar un NEE asignado (sin borrar, para historial)
router.patch('/desactivar/:estudiante_id/:nee_tipo_id', verifyToken, desactivarNee);

module.exports = router;
