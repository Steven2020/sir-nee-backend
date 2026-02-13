const { pool } = require('../db');

const getStats = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.usuario_id;

    if (!userId) {
      return res.status(401).json({ message: "No se encontró el ID" });
    }

    // 1. TOTAL GENERAL DE ESTUDIANTES NEE (Usando tu lógica de Carga DECE)
    const qNee = `
      SELECT COUNT(DISTINCT en.estudiante_id) AS total
      FROM estudiante_nee en
      JOIN estudiantes e ON en.estudiante_id = e.id
      WHERE en.estado_registro = 'ACTIVO' 
      AND e.estado_registro = 'ACTIVO'
    `;

    // 2. TUS CASOS ACTIVOS (Solo los que tú atiendes y no están cerrados)
    const qActivos = `
      SELECT COUNT(DISTINCT estudiante_id) AS total
      FROM casos_seguimiento
      WHERE profesional_a_cargo_id = $1
      AND estado_caso != 'Cerrado'
      AND estado_registro = 'ACTIVO'
    `;

    // 3. TUS ATENCIONES DEL MES
    const qAtenciones = `
      SELECT COUNT(*) AS total
      FROM casos_seguimiento
      WHERE profesional_a_cargo_id = $1
      AND fecha_intervencion >= date_trunc('month', CURRENT_DATE)
      AND estado_registro = 'ACTIVO'
    `;

    // 4. TOTAL ESTUDIANTES EN TUS CURSOS ASIGNADOS
    const qEstudiantesCarga = `
      SELECT COUNT(e.id) AS total
      FROM estudiantes e
      JOIN psicopedagogo_cursos pc ON e.grado_academico_id = pc.grado_academico_id 
        AND e.paralelo_id = pc.paralelo_id
      WHERE pc.usuario_id = $1 
      AND pc.estado_registro = 'ACTIVO'
      AND e.estado_registro = 'ACTIVO'
    `;

    const [resNee, resActivos, resAtenciones, resCarga] = await Promise.all([
      pool.query(qNee),
      pool.query(qActivos, [userId]),
      pool.query(qAtenciones, [userId]),
      pool.query(qEstudiantesCarga, [userId])
    ]);

    const stats = {
      estudiantes: parseInt(resCarga.rows[0]?.total) || 0, // Estudiantes bajo tu cargo
      activos: parseInt(resActivos.rows[0]?.total) || 0,     // Tus casos abiertos
      nee: parseInt(resNee.rows[0]?.total) || 0,           // Total NEE institucional
      atenciones: parseInt(resAtenciones.rows[0]?.total) || 0 // Tus intervenciones mes
    };

    console.log("STATS REALES:", stats);
    res.json(stats);

  } catch (error) {
    console.error("Error en stats:", error.message);
    res.status(500).json({ message: "Error interno" });
  }
};

const getProximosSeguimientos = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.usuario_id || req.user?.id_usuario;

    if (!userId) {
        return res.json([]);
    }

    // Usamos DISTINCT ON (e.id) para que si un niño tiene 3 citas, 
    // solo aparezca la más reciente en la lista y no se vea repetido.
    const query = `
      SELECT DISTINCT ON (e.id)
        e.nombres_apellidos,
        g.curso,
        p.letra AS paralelo,
        cs.proxima_cita
      FROM casos_seguimiento cs
      JOIN estudiantes e ON cs.estudiante_id = e.id
      JOIN grados_academicos g ON e.grado_academico_id = g.id
      JOIN paralelos p ON e.paralelo_id = p.id
      WHERE cs.profesional_a_cargo_id = $1
        AND cs.proxima_cita IS NOT NULL           -- <--- ESTO ELIMINA LOS QUE NO TIENEN CITA
        AND cs.proxima_cita >= CURRENT_DATE      -- <--- ESTO ELIMINA CITAS VIEJAS
        AND cs.estado_registro = 'ACTIVO'
      ORDER BY e.id, cs.proxima_cita ASC
      LIMIT 10
    `;

    const result = await pool.query(query, [userId]);
    
    console.log(`LOG: Próximos seguimientos reales encontrados: ${result.rows.length}`);

    res.set('Cache-Control', 'no-store');
    res.json(result.rows); 
  } catch (error) {
    console.error("ERROR EN SQL PROXIMOS:", error.message);
    res.status(200).json([]); 
  }
};

module.exports = {
  getStats,
  getProximosSeguimientos
};









