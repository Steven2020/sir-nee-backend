// index.js
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();


const app = express();
const PORT = process.env.PORT || 3000;


// 1. IMPORTAR LAS RUTAS NECESARIAS
const authRoutes = require('./routes/auth');
const estudianteRoutes = require('./routes/estudiantes');
const neeRoutes = require('./routes/nee');
const estudianteNeeRoutes = require('./routes/estudiante_nee.routes');
const psicopedagogoRoutes = require('./routes/psicopedagogo.routes');
const casosRoutes = require('./routes/casos');
const usuariosRoutes = require('./routes/usuarios.routes'); 
const nivelesRoutes = require('./routes/niveles');
const adminRoutes = require('./routes/adminRoutes');
const representanteRoutes = require('./routes/representante.routes');
const dashboardRoutes = require('./routes/dashboardRoutes');

require('./db'); // Mantiene la conexión a la BD

// MIDDLEWARE GLOBAL
// =======================================================
app.use(cors());
app.use(express.json()); // CRÍTICO: Permite leer JSON en req.body
app.use(morgan('dev'));

app.get('/', (req, res) => {
    res.send('Backend DECE corriendo correctamente.');
});

// DEFINICIÓN DE RUTAS
// =======================================================

// RUTA DE AUTENTICACIÓN (Login y Registro)
app.use('/api/auth', authRoutes);

// RUTA DE ESTUDIANTES CRUD
app.use('/api/estudiantes', estudianteRoutes);

// RUTA DE NEE
app.use('/api/nee', neeRoutes);

// Rutas de estudiante_nee
app.use('/api/estudiante_nee', estudianteNeeRoutes);

// Rutas de psicopedagogo
app.use('/api/psicopedagogos', psicopedagogoRoutes);

// Rutas de caso_seguimiento
app.use('/api/casos', casosRoutes);

// Rutas representante
app.use('/api/representantes', representanteRoutes);

// RUTA DE USUARIOS (Ej: Mis Cursos, Perfil, etc.)
app.use('/api/usuarios', usuariosRoutes); // <-- CRÍTICO: Monta el nuevo endpoint /api/usuarios

// Registra el middleware en la URL /api/niveles
app.use('/api/niveles', nivelesRoutes);

app.use('/api/dashboard', dashboardRoutes);

// Rutas para asignar cursos
app.use('/api/admin', adminRoutes);

// INICIO DEL SERVIDOR
// =======================================================
app.listen(PORT, () => {
    console.log(`Servidor backend escuchando en http://localhost:${PORT}`);
});





