const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Estas URLs deben coincidir con tus axios.get/post del Frontend
router.get('/carga-cursos', adminController.getCargaCursos);
router.post('/asignar-individual', adminController.asignarIndividual);
router.get('/lista-psicologos', adminController.getPsicologos);
router.get('/dashboard-stats', adminController.getDashboardStats);

module.exports = router;



