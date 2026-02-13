const express = require('express');
const router = express.Router();


const { verifyToken } = require('../middleware/auth.middleware');
const { getMisCursos, getAllUsuarios, getUsuarioById, updateUsuario} = require('../controllers/usuarios');


// GET /api/usuarios -> Esta es la que usará tu tabla
router.get('/', verifyToken, getAllUsuarios);

// GET /api/usuarios/mis-cursos
router.get('/mis-cursos', verifyToken, getMisCursos);

// Traer datos del usuario a editar
router.get('/:id', verifyToken, getUsuarioById);

// Guardar los cambios
router.put('/:id', verifyToken, updateUsuario);    

module.exports = router;