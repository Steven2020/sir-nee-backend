// backend/controllers/nee/nee.controller.js
const { pool } = require('../../db');


// LISTAR TODOS LOS TIPOS NEE
const getNee = async (req, res) => {
  try {
    const { activo } = req.query; // Filtrar solo activos si se pasa ?activo=true
    let query = "SELECT * FROM nee_tipos";
    if (activo === "true") query += " WHERE activo = TRUE";
    query += " ORDER BY nombre";

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('❌ Error al listar NEE:', error);
    res.status(500).json({ message: 'Error al obtener tipos de NEE' });
  }
};


// CREAR NUEVO TIPO NEE
const createNee = async (req, res) => {
  try {
    const { nombre, descripcion, requiere_documento_medico } = req.body;

    if (!nombre) {
      return res.status(400).json({ message: "El nombre del tipo NEE es obligatorio" });
    }

    const result = await pool.query(
      `INSERT INTO nee_tipos (nombre, descripcion, requiere_documento_medico)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [nombre, descripcion || null, requiere_documento_medico || false]
    );

    res.status(201).json({ message: "Tipo NEE creado correctamente", nee: result.rows[0] });
  } catch (error) {
    console.error("❌ Error al crear NEE:", error);

    if (error.code === "23505") {
      return res.status(400).json({ message: "Ese tipo de NEE ya existe" });
    }

    res.status(500).json({ message: "Error al crear NEE" });
  }
};


// ACTUALIZAR TIPO NEE
const updateNee = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, requiere_documento_medico } = req.body;

    const result = await pool.query(
      `UPDATE nee_tipos
       SET nombre = COALESCE($1, nombre),
           descripcion = COALESCE($2, descripcion),
           requiere_documento_medico = COALESCE($3, requiere_documento_medico)
       WHERE id = $4
       RETURNING *`,
      [nombre, descripcion, requiere_documento_medico, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Tipo NEE no encontrado" });
    }

    res.json({ message: "Tipo NEE actualizado correctamente", nee: result.rows[0] });
  } catch (error) {
    console.error("❌ Error al actualizar NEE:", error);
    res.status(500).json({ message: "Error al actualizar NEE" });
  }
};


// ACTIVAR / DESACTIVAR TIPO NEE
// PATCH /api/nee/:id/activar
const toggleNee = async (req, res) => {
  try {
    const { id } = req.params;
    const { activo } = req.body; // true o false

    const result = await pool.query(
      `UPDATE nee_tipos
       SET activo = $1
       WHERE id = $2
       RETURNING *`,
      [activo, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Tipo NEE no encontrado" });
    }

    const estado = activo ? "activado" : "desactivado";
    res.json({ message: `Tipo NEE ${estado} correctamente`, nee: result.rows[0] });
  } catch (error) {
    console.error("Error al cambiar estado de NEE:", error);
    res.status(500).json({ message: "Error al cambiar estado de NEE" });
  }
};

module.exports = {
  getNee,
  createNee,
  updateNee,
  toggleNee
};
