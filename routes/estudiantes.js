// backend/routes/estudiantes.js

const express = require('express');
const { createEstudiante } = require('../controllers/estudiante.controller');
const { getAllEstudiantes } = require('../controllers/estudiante.controller');
const {updateEstudiante} = require('../controllers/estudiante.controller');
const {updateRepresentante} = require('../controllers/estudiante.controller');
const {buscarEstudiantes} = require('../controllers/estudiante.controller');
const {getMatrizEstudiantes} = require('../controllers/estudiante.controller');
const {asignarGradoParalelo} = require('../controllers/estudiante.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const router = express.Router();

// RUTA PROTEGIDA para CREAR estudiantes y Requiere JWT válido en el header 'Authorization: Bearer <token>'
router.post('/registro', verifyToken, createEstudiante);
// RUTA lista de estudiantes
router.get('/', verifyToken, getAllEstudiantes);
// RUTA ACTUALIZAR estudiante ID
router.put('/:id', verifyToken, updateEstudiante);
// RUTA BUSCAR estudiante ID
router.get('/buscar', verifyToken, buscarEstudiantes);
// RUTA MATRIZ GENERAL estusiantes 
router.get('/matriz-general', verifyToken, getMatrizEstudiantes);

router.patch("/:id/asignar-grado-paralelo", verifyToken,  asignarGradoParalelo);

router.put('/:id/representante', verifyToken, updateRepresentante);


module.exports = router;




