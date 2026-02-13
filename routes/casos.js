const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');

const {
  crearIntervención,
  //crearCaso,
  getHistorialDeMiEstudiante,
  getCasosAbiertos,
  actualizarEstadoCaso,
  editarSeguimiento
} = require('../controllers/casos.controller');

// ver ruta de agregar una intervención
router.post("/estudiantes/:estudiante_id/seguimiento", verifyToken, crearIntervención);
//router.post('/', verifyToken, crearCaso);

// rutas casos abiertos
router.get('/abiertos', verifyToken, getCasosAbiertos);

// rutas ver historial armarlo
router.get("/estudiantes/:estudiante_id/historial",verifyToken, getHistorialDeMiEstudiante);

// ver ruta de actualizar solo el estado del caso 
router.patch('/:id', verifyToken, actualizarEstadoCaso);

// ver ruta de editar seguiminrto_casos
router.put('/seguimiento/:id', verifyToken, editarSeguimiento);

module.exports = router;
