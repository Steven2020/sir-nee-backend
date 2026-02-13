const { pool } = require('../db');


// Crear una nueva intervención
const crearIntervención = async (req, res) => {
  try {
    const { estudiante_id } = req.params;
    const usuario_id = req.user.id;

    const {
      tipo_intervencion,
      hallazgos_observaciones,
      acuerdos_compromisos,
      proxima_cita,
      estado_caso
    } = req.body;

    // Verificar que el estudiante pertenece al psicopedagogo
    const validacion = await pool.query(`
      SELECT e.id
      FROM estudiantes e
      JOIN psicopedagogo_cursos pc 
        ON e.grado_academico_id = pc.grado_academico_id
       AND e.paralelo_id = pc.paralelo_id
      WHERE e.id = $1 AND pc.usuario_id = $2
    `, [estudiante_id, usuario_id]);

    if (validacion.rows.length === 0) {
      return res.status(403).json({ message: "No tienes acceso a este estudiante" });
    }

    // Insertar nueva intervencion seguimiento
    const result = await pool.query(`
      INSERT INTO casos_seguimiento
      (estudiante_id, profesional_a_cargo_id, tipo_intervencion,
       hallazgos_observaciones, acuerdos_compromisos, proxima_cita, estado_caso)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
    `, [
      estudiante_id,
      usuario_id,
      tipo_intervencion,
      hallazgos_observaciones,
      acuerdos_compromisos,
      proxima_cita,
      estado_caso || 'ABIERTO'
    ]);

    res.status(201).json({
      message: "Seguimiento registrado correctamente",
      seguimiento: result.rows[0]
    });

  } catch (error) {
    console.error("❌ Error al crear seguimiento:", error);
    res.status(500).json({ message: "Error al registrar seguimiento" });
  }
};


const crearCaso = async (req, res) => {
  try {
    const {
      estudiante_id,
      tipo_intervencion,
      hallazgos_observaciones,
      acuerdos_compromisos,
      proxima_cita,
      estado_caso
    } = req.body;

    const profesional = req.user.id;

    const result = await pool.query(`
      INSERT INTO casos_seguimiento
      (estudiante_id, profesional_a_cargo_id, tipo_intervencion,
       hallazgos_observaciones, acuerdos_compromisos, proxima_cita, estado_caso)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
    `, [
      estudiante_id,
      profesional,
      tipo_intervencion,
      hallazgos_observaciones,
      acuerdos_compromisos,
      proxima_cita,
      estado_caso || 'ABIERTO'
    ]);

    res.status(201).json(result.rows[0]);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear intervención" });
  }
};


// Historial completo de un estudiante
const getHistorialDeMiEstudiante = async (req, res) => {
  try {
    const { estudiante_id } = req.params;
    const usuario_id = req.user.id;

    const historial = await pool.query(`
      SELECT 
        cs.id,
        cs.fecha_intervencion,
        cs."createdAt",              -- <--- OBLIGATORIO para el cálculo de las 24h
        cs.tipo_intervencion,
        cs.hallazgos_observaciones,
        cs.acuerdos_compromisos,
        cs.proxima_cita,
        cs.estado_caso,
        cs.estado_registro,         -- <--- Para saber si está ACTIVO o ANULADO
        u.nombre AS profesional,

        CASE 
          WHEN cs.profesional_a_cargo_id = $2 THEN true
          ELSE false
        END AS es_mi_caso

      FROM casos_seguimiento cs
      JOIN usuarios u 
        ON cs.profesional_a_cargo_id = u.id

      WHERE cs.estudiante_id = $1
        AND cs.estado_registro = 'ACTIVO' -- <--- Solo mostramos los que no han sido anulados
      ORDER BY cs.fecha_intervencion DESC
    `, [estudiante_id, usuario_id]);

    res.json(historial.rows);

  } catch (error) {
    console.error("Error al obtener historial:", error);
    res.status(500).json({ message: "Error al obtener historial" });
  }
};


// Casos activos
const getCasosAbiertos = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT cs.*, e.nombres_apellidos
      FROM casos_seguimiento cs
      JOIN estudiantes e ON cs.estudiante_id = e.id
      WHERE cs.estado_caso = 'ABIERTO'
      ORDER BY cs.fecha_intervencion DESC
    `);

    res.json(result.rows);

  } catch (error) {
    res.status(500).json({ message: "Error al obtener casos abiertos" });
  }
};


// Cambiar estado de un caso
const actualizarEstadoCaso = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado_caso } = req.body;

    await pool.query(`
      UPDATE casos_seguimiento
      SET estado_caso = $1
      WHERE id = $2
    `, [estado_caso, id]);

    res.json({ message: "Estado actualizado" });

  } catch (error) {
    res.status(500).json({ message: "Error al actualizar estado" });
  }
};


const editarSeguimiento = async (req, res) => {
  try {
    const { id } = req.params;
    const usuario_id = req.user.id;

    const {
      tipo_intervencion,
      hallazgos_observaciones,
      acuerdos_compromisos,
      proxima_cita,
      estado_caso,
      justificacion,      // <--- Recibimos la justificación
      estado_registro     // <--- Recibimos "ACTIVO" o "ANULADO"
    } = req.body;

    // 1. Obtener el registro actual para verificar tiempo y autoría
    const registroPrevio = await pool.query(
      `SELECT profesional_a_cargo_id, fecha_intervencion, estado_registro 
       FROM casos_seguimiento WHERE id = $1`,
      [id]
    );

    if (registroPrevio.rows.length === 0) {
      return res.status(404).json({ message: "Registro no encontrado" });
    }

    const { profesional_a_cargo_id, fecha_intervencion } = registroPrevio.rows[0];

    // 2. Verificar que sea el mismo profesional
    if (profesional_a_cargo_id !== usuario_id) {
      return res.status(403).json({ message: "No tienes permiso para editar este registro" });
    }

    // 3. Lógica de las 24 horas
    const horasTranscurridas = (new Date() - new Date(fecha_intervencion)) / (1000 * 60 * 60);
    
    // Si quiere editar (ACTIVO) pero ya pasaron 24h, bloqueamos
    if (estado_registro !== "ANULADO" && horasTranscurridas > 24) {
      return res.status(403).json({ 
        message: "El plazo de edición (24h) ha expirado. Si hay errores, debe anular el registro." 
      });
    }

    // 4. Ejecutar la actualización
    // Agregamos los campos de auditoría: ultima_justificacion y editado_el
    const result = await pool.query(`
      UPDATE casos_seguimiento
      SET
        tipo_intervencion = $1,
        hallazgos_observaciones = $2,
        acuerdos_compromisos = $3,
        proxima_cita = $4,
        estado_caso = $5,
        estado_registro = $6,
        ultima_justificacion = $7,
        editado_el = NOW()
      WHERE id = $8
      RETURNING *
    `, [
      tipo_intervencion,
      hallazgos_observaciones,
      acuerdos_compromisos,
      proxima_cita,
      estado_caso,
      estado_registro || 'ACTIVO',
      justificacion,
      id
    ]);

    res.json({
      message: estado_registro === "ANULADO" ? "Registro anulado" : "Intervención actualizada",
      seguimiento: result.rows[0]
    });

  } catch (error) {
    console.error("Error al editar seguimiento:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};



module.exports = {
  crearIntervención,
  //crearCaso,
  getHistorialDeMiEstudiante,
  getCasosAbiertos,
  actualizarEstadoCaso,
  editarSeguimiento
};
