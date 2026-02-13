// backend/db.js

const { Pool } = require('pg');
require('dotenv').config(); // Para leer las variables del archivo .env

// Configuración de la conexión a PostgreSQL usando variables de entorno
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME, 
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT, // Por defecto es 5432
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false 
    // ^ Usamos SSL en producción, pero no en desarrollo local por ahora.
});

// Función de prueba para verificar la conexión
const testConnection = async () => {
    try {
        await pool.query('SELECT NOW()');
        console.log(' Conexión a PostgreSQL establecida con éxito.');
    } catch (error) {
        // Muestra el error de conexión detallado
        console.error('   ERROR CRÍTICO: Error al conectar a PostgreSQL.');
        console.error('   Verifique que su servidor PostgreSQL esté encendido y que las credenciales en .env sean correctas.');
        console.error('   Detalle del error:', error.message);
        process.exit(1); // Detener la aplicación si no hay conexión a BD
    }
};

testConnection(); 

// Exportar funciones para que otros módulos (como auth.js) puedan hacer consultas
module.exports = {
    // Exportamos la función query para usarla directamente (Ej: db.query(...))
    query: (text, params) => pool.query(text, params),
    pool,
};