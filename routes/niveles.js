// backend/routes/niveles.js

const express = require('express');
const router = express.Router();

// 🚨 Importa el nuevo controlador
const nivelesController = require('../controllers/niveles.controller'); 

// ----------------------------------------------------
// RUTAS PARA OBTENER LISTAS (URL: /api/niveles/...)
// ----------------------------------------------------

router.get('/grados', nivelesController.getGrados);
router.get('/paralelos', nivelesController.getParalelos);
router.get('/tipos-nee', nivelesController.getTiposNee);


module.exports = router;




