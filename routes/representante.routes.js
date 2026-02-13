const express = require('express');
const router = express.Router();
const representanteController = require('../controllers/representante.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// GET para el autocompletado del formulario
router.get('/:cedula', verifyToken, representanteController.getRepresentanteByCedula);

// POST para el guardado "inteligente" (Crea o Actualiza)
router.post('/', verifyToken, representanteController.saveOrUpdateRepresentante);

module.exports = router;