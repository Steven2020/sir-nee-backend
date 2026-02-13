// backend/routes/auth.js

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { verifyToken } = require('../middleware/auth.middleware');

const JWT_SECRET = process.env.JWT_SECRET;
const TOKEN_EXPIRATION = '1h';

/* ===============================
   VERIFICAR TOKEN Y ROL
================================ */
router.get('/verify', verifyToken, (req, res) => {
    // Si pasa el verifyToken, req.user tiene los datos REALES decodificados del JWT
    res.json({
        valid: true,
        user: {
            id: req.user.id,
            nombre: req.user.nombre,
            rol: req.user.rol,
            email: req.user.email
        }
    });
});
/* ===============================
   LOGIN
================================ */
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await query(
            'SELECT id, nombre, email, contrasena, rol FROM usuarios WHERE email=$1 AND activo=TRUE',
            [email]
        );

        const user = result.rows[0];
        if (!user) {
            return res.status(401).json({ message: 'Credenciales inválidas o usuario inactivo' });
        }

        const match = await bcrypt.compare(password, user.contrasena);
        if (!match) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { id: user.id, rol: user.rol, email: user.email },
            JWT_SECRET,
            { expiresIn: TOKEN_EXPIRATION }
        );

        res.json({
            token,
            user: {
                id: user.id,
                nombre: user.nombre,
                rol: user.rol
            }
        });

    } catch (error) {
        console.error('Error login:', error);
        res.status(500).json({ message: 'Error interno del servidor' });
    }
});

/* ===============================
   REGISTRO DE USUARIOS
================================ */
router.post('/register', async (req, res) => {
    const { nombre, apellidos, cedula, email, password, rol } = req.body;

    if (!nombre || !apellidos || !cedula || !email || !password || !rol) {
        return res.status(400).json({ message: 'Todos los campos son obligatorios' });
    }

    const ROLES_VALIDOS = ['ADMINISTRADOR', 'PSICOLOGO'];
    if (!ROLES_VALIDOS.includes(rol)) {
        return res.status(400).json({ message: 'Rol no válido' });
    }

    try {
        const existe = await query(
            'SELECT id FROM usuarios WHERE email=$1',
            [email]
        );
        if (existe.rows.length > 0) {
            return res.status(409).json({ message: 'El email ya está registrado' });
        }

        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        const result = await query(
            `INSERT INTO usuarios
             (nombre, apellidos, cedula, email, contrasena, rol, activo)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE)
             RETURNING id, nombre, apellidos, rol`,
            [nombre, apellidos, cedula, email, hash, rol]
        );

        res.status(201).json({
            message: 'Usuario creado exitosamente',
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Error registro:', error);
        if (error.code === '23505') {
            return res.status(400).json({ message: 'La cédula o el email ya existen' });
        }
        res.status(500).json({ message: 'Error interno del servidor' });
    }
});

/* ===============================
   LISTAR USUARIOS (Nuevo)
================================ */
router.get('/usuarios', async (req, res) => {
    try {
        // Obtenemos los datos necesarios para la tabla (excluyendo la contraseña por seguridad)
        const result = await query(
            'SELECT id, nombre, apellidos, cedula, email, rol, activo FROM usuarios ORDER BY id DESC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener lista de usuarios:', error);
        res.status(500).json({ message: 'Error al obtener la lista de usuarios' });
    }
});

module.exports = router;


