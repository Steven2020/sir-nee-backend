// backend/routes/nee.js

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');
const { getNee, createNee, updateNee, toggleNee } = require('../controllers/C.nee/nee.controller');

// Catálogo de NEE
router.get('/', verifyToken, getNee);
router.post('/', verifyToken, createNee);
router.put('/:id', verifyToken, updateNee);
router.patch('/:id/activar', verifyToken, toggleNee);

module.exports = router;
