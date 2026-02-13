const express = require('express');
const router = express.Router();


const { getStats, getProximosSeguimientos } = require('../controllers/dashboardController'); 
const { verifyToken } = require('../middleware/auth.middleware');

// 2. CORRECCIÓN: Usa el nombre de la función que desestructuraste
router.get('/stats', verifyToken, getStats);

router.get('/proximos', verifyToken, getProximosSeguimientos);

module.exports = router;
