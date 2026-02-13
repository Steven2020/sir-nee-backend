// backend/controllers/estudiante_nee.controller.js
const { pool } = require('../../db');

// =====================================================
// ASIGNAR UN NEE A UN ESTUDIANTE
// =====================================================
const asignarNee = async (req, res) => {
  try {
    const {
      estudiante_id,
      nee_tipo_id,
      grado_nivel_nee,
      competencia_curricular,
      apoyo_ajustes_requeridos,
      observaciones_iniciales
    } = req.body;

    const creado_por_usuario_id = req.user.id; // Viene del token

    // Inserta un nuevo registro en estudiante_nee
    const result = await pool.query(
      `INSERT INTO estudiante_nee 
        (estudiante_id, nee_tipo_id, grado_nivel_nee, competencia_curricular,
         apoyo_ajustes_requeridos, observaciones_iniciales, estado_registro,
         creado_por_usuario_id, fecha_creacion)
       VALUES ($1,$2,$3,$4,$5,$6,'ACTIVO',$7,NOW())
       RETURNING estudiante_id, nee_tipo_id, grado_nivel_nee, competencia_curricular,
                 apoyo_ajustes_requeridos, observaciones_iniciales, estado_registro`,
      [
        estudiante_id,
        nee_tipo_id,
        grado_nivel_nee || null,
        competencia_curricular,
        apoyo_ajustes_requeridos,
        observaciones_iniciales,
        creado_por_usuario_id
      ]
    );

    res.status(201).json({
      message: 'NEE asignado correctamente',
      estudiante_nee: result.rows[0]
    });
  } catch (error) {
    console.error('Error al asignar NEE:', error);
    res.status(500).json({ message: 'Error al asignar NEE' });
  }
};

// =====================================================
// LISTAR TODOS LOS NEE DE UN ESTUDIANTE
// =====================================================
const getNeeEstudiante = async (req, res) => {
  try {
    const { estudiante_id } = req.params;

    if (!estudiante_id) {
      return res.status(400).json({ message: "Se requiere el ID del estudiante" });
    }

    const query = `
      SELECT 
        en.estudiante_id,
        en.nee_tipo_id,
        en.grado_nivel_nee,
        en.competencia_curricular,
        en.apoyo_ajustes_requeridos,
        en.observaciones_iniciales,
        en.estado_registro,
        n.nombre AS nombre_nee,
        n.descripcion AS descripcion_nee,
        n.requiere_documento_medico
      FROM estudiante_nee AS en
      LEFT JOIN nee_tipos AS n ON en.nee_tipo_id = n.id
      WHERE en.estudiante_id = $1
      ORDER BY en.nee_tipo_id;
    `;

    const result = await pool.query(query, [estudiante_id]);

    res.json(result.rows);
  } catch (error) {
    console.error("Error al listar NEE del estudiante:", error);
    res.status(500).json({ message: "Error al obtener NEE del estudiante" });
  }
};

// =====================================================
// ACTUALIZAR UN NEE ASIGNADO (sin cambiar historial)
// =====================================================
const updateNeeAsignado = async (req, res) => {
  try {
    const { estudiante_id, nee_tipo_id } = req.params;
    const {
      grado_nivel_nee,
      competencia_curricular,
      apoyo_ajustes_requeridos,
      observaciones_iniciales
    } = req.body;

    const result = await pool.query(
      `UPDATE estudiante_nee
       SET grado_nivel_nee = $1,
           competencia_curricular = $2,
           apoyo_ajustes_requeridos = $3,
           observaciones_iniciales = $4
       WHERE estudiante_id = $5 AND nee_tipo_id = $6
       RETURNING *`,
      [
        grado_nivel_nee || null,
        competencia_curricular,
        apoyo_ajustes_requeridos,
        observaciones_iniciales,
        estudiante_id,
        nee_tipo_id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No se encontró el NEE asignado para actualizar' });
    }

    res.json({ message: 'NEE asignado actualizado correctamente', estudiante_nee: result.rows[0] });
  } catch (error) {
    console.error('Error al actualizar NEE asignado:', error);
    res.status(500).json({ message: 'Error al actualizar NEE asignado' });
  }
};

// =====================================================
// DESACTIVAR UN NEE ASIGNADO (no borrar, para historial)
// =====================================================
const desactivarNee = async (req, res) => {
  try {
    const { estudiante_id, nee_tipo_id } = req.params;

    const result = await pool.query(
      `UPDATE estudiante_nee
       SET estado_registro = 'INACTIVO'
       WHERE estudiante_id = $1 AND nee_tipo_id = $2
       RETURNING *`,
      [estudiante_id, nee_tipo_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No se encontró el NEE asignado para desactivar' });
    }

    res.json({ message: 'NEE asignado desactivado correctamente', estudiante_nee: result.rows[0] });
  } catch (error) {
    console.error('Error al desactivar NEE asignado:', error);
    res.status(500).json({ message: 'Error al desactivar NEE asignado' });
  }
};

module.exports = {
  asignarNee,
  getNeeEstudiante,
  updateNeeAsignado,
  desactivarNee
};
