const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');

const {
  getParalelos,
  createParalelo,
  updateParalelo,
  deleteParalelo
} = require('../controllers/academico/paralelos.controller');

router.get('/', verifyToken, getParalelos);
router.post('/', verifyToken, createParalelo);
router.put('/:id', verifyToken, updateParalelo);
router.delete('/:id', verifyToken, deleteParalelo);

module.exports = router;
