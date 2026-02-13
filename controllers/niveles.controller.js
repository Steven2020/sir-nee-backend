// backend/controllers/niveles.controller.js
const { pool } = require('../db'); 

// --- FUNCIONES PARA GRADOS Y PARALELOS (NIVELES) ---
const getGrados = async (req, res) => {
    try {
        // Asume tabla 'grados_academicos' y columna 'nombre'
        const result = await pool.query("SELECT id, curso FROM grados_academicos ORDER BY orden ASC");
        console.log('✅ DATOS DE GRADOS OBTENIDOS:', result.rows);
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('❌ ERROR al obtener Grados:', error.message);
        res.status(500).json({ message: 'Error interno al obtener grados. (Revisar nombre de tabla)' });
    }
};

const getParalelos = async (req, res) => {
    try {
        // Asume tabla 'paralelos_cursos' y columna 'codigo'
        const result = await pool.query("SELECT id, letra AS letra FROM paralelos ORDER BY letra ASC");
        res.status(200).json(result.rows);
    } catch (error) {   
        console.error('❌ ERROR al obtener Paralelos:', error.message);
        res.status(500).json({ message: 'Error interno al obtener paralelos. (Revisar nombre de tabla)' });
    }
};

// --- FUNCIÓN PARA TIPOS NEE (REFERENCIA) ---
const getTiposNee = async (req, res) => {
    try {
        // Asume tabla 'nee_tipos'
        const result = await pool.query('SELECT id, nombre, descripcion FROM nee_tipos ORDER BY nombre ASC'); 
        console.log('✅ DATOS DE GRADOS OBTENIDOS:', result.rows);
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('❌ ERROR al obtener Tipos NEE:', error.message);
        res.status(500).json({ message: 'Error interno al obtener tipos NEE. (Revisar nombre de tabla)' });
    }
};

module.exports = { 
    getGrados,
    getParalelos,
    getTiposNee 
};




