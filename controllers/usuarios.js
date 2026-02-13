const db = require('../db');

/**
 * Obtener cursos asignados al usuario logueado
 */
const getMisCursos = async (req, res) => {
  const usuarioId = req.user.id;
  if (!usuarioId) {
    return res.status(401).json({ message: "No se pudo obtener el usuario del token." });
  }

  try {
    const query = `
      SELECT 
        ga.id AS grado_academico_id, 
        ga.curso 
      FROM asignacion_cursos ac
      JOIN grados_academicos ga ON ac.grado_academico_id = ga.id
      WHERE ac.usuario_id = $1
      ORDER BY ga.orden ASC;
    `;
    const { rows } = await db.query(query, [usuarioId]);
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener cursos del usuario:', error);
    res.status(500).json({ message: 'Error interno del servidor.' });
  }
};

/**
 * Obtener TODOS los usuarios (Para el Administrador)
 */
const getAllUsuarios = async (req, res) => {
  try {
    const query = 'SELECT id, nombre, apellidos, cedula, email, rol, activo FROM usuarios ORDER BY id DESC';
    const { rows } = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener lista de usuarios:', error);
    res.status(500).json({ message: 'Error al obtener la lista de usuarios' });
  }
};

/**
 * Obtener UN usuario por ID
 */
const getUsuarioById = async (req, res) => {
  const { id } = req.params;
  try {
    const { rows } = await db.query(
      'SELECT id, nombre, apellidos, cedula, email, rol, activo FROM usuarios WHERE id = $1',
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener el usuario' });
  }
};

/**
 * Actualizar datos de un usuario
 */
const updateUsuario = async (req, res) => {
  const { id } = req.params;
  const { nombre, apellidos, cedula, email, rol, activo } = req.body;
  try {
    const query = `
      UPDATE usuarios 
      SET nombre = $1, apellidos = $2, cedula = $3, email = $4, rol = $5, activo = $6
      WHERE id = $7
      RETURNING *;
    `;
    const { rows } = await db.query(query, [nombre, apellidos, cedula, email, rol, activo, id]);
    res.json({ message: 'Usuario actualizado con éxito', usuario: rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar el usuario' });
  }
};



module.exports = {
  getMisCursos,
  getAllUsuarios,
  getUsuarioById,
  updateUsuario
};



