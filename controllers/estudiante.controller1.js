// backend/controllers/estudiante.controller.js
const { query } = require('../db');

/**
 * [C]REAR Estudiante: Maneja la inserción de un nuevo registro
 */

const createEstudiante = async (req, res) => {
    // El ID del usuario que está logueado se obtiene del token (gracias al middleware)
    const creado_por_usuario_id = req.user.id;
    // Desestructurar todos los campos del formulario de React (req.body)
    const {
        cedula, nombres_apellidos, fecha_nacimiento, sexo, grado_curso,
        tipo_nee, grado_discapacidad, apoyos_ajustes, observaciones_dece
    } = req.body;

    // Validación básica
    if (!cedula || !nombres_apellidos || !fecha_nacimiento || !tipo_nee) {
        return res.status(400).json({ message: 'Campos básicos como cédula, nombre y tipo de NEE son obligatorios.' });
    }

    try {
        const queryText = `
            INSERT INTO estudiantes (
                cedula, nombres_apellidos, fecha_nacimiento, sexo, nacionalidad, grado_academico_id,
                paralelo_id, estado_registro, creado_por_usuario_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING id, nombres_apellidos;`
        const values = [
            cedula, nombres_apellidos, fecha_nacimiento, sexo, grado_curso,
            tipo_nee, grado_discapacidad || null, apoyos_ajustes || null, observaciones_dece || null,
            creado_por_usuario_id
        ];
        const result = await query(queryText, values);
        // Registro en tabla LOGS (Auditoría)
        await query(
            'INSERT INTO logs (usuario_id, accion, tabla_afectada, registro_id) VALUES ($1, $2, $3, $4)',
            [creado_por_usuario_id, 'CREAR', 'estudiantes', result.rows[0].id]
        );

        res.status(201).json({
            message: 'Estudiante registrado con éxito.',
            estudiante: result.rows[0]
        });

        console.log("DATOS A ENVIAR:", formData);

    } catch (error) {
        // Manejar error de CEDULA DUPLICADA (código 23505)
        if (error.code === '23505') {
            return res.status(409).json({ message: 'La cédula ingresada ya existe en el sistema.' });
        }
        console.error('Error al crear estudiante:', error);
        res.status(500).json({ message: 'Error interno del servidor al registrar estudiante.' });
    }
};


module.exports = {
    createEstudiante,
    // (Aquí irán getAllEstudiantes, updateEstudiante, deleteEstudiante más adelante)
};