const { pool } = require('../db');


// ASIGNAR CURSO A PSICOPEDAGOGO
const asignarCurso = async (req, res) => {
  // Ahora el Frontend envía un objeto que contiene un array llamado "cambios"
  const { cambios } = req.body;

  // Validación de seguridad
  if (!cambios || !Array.isArray(cambios)) {
    return res.status(400).json({ message: "No se recibió la lista de cambios correctamente" });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // RECORREMOS CADA CAMBIO QUE MANDÓ EL ADMIN
    for (const cambio of cambios) {
      const { usuario_id, grado_academico_id, paralelo_id } = cambio;

      // 1. Borramos la asignación actual de ese curso específico
      await client.query(
        `DELETE FROM psicopedagogo_cursos 
         WHERE grado_academico_id = $1 AND paralelo_id = $2`,
        [grado_academico_id, paralelo_id]
      );

      // 2. Si se asignó un nuevo psicólogo (no es null), lo insertamos
      if (usuario_id) {
        await client.query(
          `INSERT INTO psicopedagogo_cursos (usuario_id, grado_academico_id, paralelo_id, estado_registro) 
           VALUES ($1, $2, $3, 'ACTIVO')`,
          [usuario_id, grado_academico_id, paralelo_id]
        );
      }
    }

    await client.query('COMMIT');
    res.status(200).json({ ok: true, message: "Todas las asignaciones se actualizaron correctamente" });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Error en la reasignación masiva:", error);
    res.status(500).json({ ok: false, message: "Error interno: " + error.message });
  } finally {
    client.release();
  }
};



// VER CURSOS DE UN PSICOPEDAGOGO
const getCursosPsicopedagogo = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT pc.id,
             g.curso,
             g.nivel,
             p.letra
      FROM psicopedagogo_cursos pc
      JOIN grados_academicos g ON pc.grado_academico_id = g.id
      JOIN paralelos p ON pc.paralelo_id = p.id
      WHERE pc.usuario_id = $1
      ORDER BY g.orden, p.letra
    `, [id]);

    res.json(result.rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener cursos" });
  }
};



// LISTAR PSICOPEDAGOGOS CON SU CARGA
const getPsicopedagogosConCarga = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
    g.id AS grado_id,
    p.id AS paralelo_id,
    g.curso,
    p.letra,
    pc.usuario_id AS psicologo_id,
    u.nombre AS nombre_psicologo,
    u.activo AS psicologo_activo, -- <--- ESTO ES LO QUE NECESITAMOS
    COUNT(DISTINCT en.estudiante_id) AS total_estudiantes_nee
    FROM estudiante_nee en
    JOIN estudiantes e ON en.estudiante_id = e.id
    JOIN grados_academicos g ON e.grado_academico_id = g.id
    JOIN paralelos p ON e.paralelo_id = p.id
    LEFT JOIN psicopedagogo_cursos pc 
    ON g.id = pc.grado_academico_id 
    AND p.id = pc.paralelo_id 
    AND pc.estado_registro = 'ACTIVO'
    LEFT JOIN usuarios u ON pc.usuario_id = u.id
    WHERE en.estado_registro = 'ACTIVO' 
    AND e.estado_registro = 'ACTIVO'
    GROUP BY g.id, p.id, g.curso, p.letra, pc.usuario_id, u.nombre, u.activo, g.orden
    ORDER BY g.orden, p.letra;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Error al obtener carga DECE" });
  }
};



// QUITAR CURSO
const eliminarAsignacion = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      `DELETE FROM psicopedagogo_cursos WHERE id = $1`,
      [id]
    );

    res.json({ message: "Asignación eliminada" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al eliminar asignación" });
  }
};


const getMisCursos = async (req, res) => {
  try {
    const usuario_id = req.user.id;

    const result = await pool.query(`
      SELECT 
        pc.id,
        g.id AS grado_id,
        g.curso,
        g.nivel,
        p.id AS paralelo_id,
        p.letra
      FROM psicopedagogo_cursos pc
      JOIN grados_academicos g ON pc.grado_academico_id = g.id
      JOIN paralelos p ON pc.paralelo_id = p.id
      WHERE pc.usuario_id = $1
        AND pc.estado_registro = 'ACTIVO'
      ORDER BY g.orden, p.letra
    `, [usuario_id]);

    res.json(result.rows);

  } catch (error) {
    console.error("Error al obtener mis cursos:", error);
    res.status(500).json({ message: "Error al obtener mis cursos" });
  }
};


const getMisEstudiantes = async (req, res) => {
  try {
    const usuario_id = req.user.id;

    // Consulta ajustada a tu esquema real de BD_DECE1
    const query = `
      SELECT 
        e.id,
        e.cedula,
        e.nombres_apellidos,
        -- Traemos el nombre de la NEE desde la tabla nee_tipos
        (SELECT string_agg(nt.nombre, ', ') 
         FROM estudiante_nee enee 
         JOIN nee_tipos nt ON enee.nee_tipo_id = nt.id 
         WHERE enee.estudiante_id = e.id) AS tipo_nee,
        g.curso,
        p.letra AS paralelo,
        -- Usamos tu tabla casos_seguimiento para la última fecha
        (SELECT MAX(fecha_intervencion) 
         FROM casos_seguimiento 
         WHERE estudiante_id = e.id) AS ultima_fecha
      FROM estudiantes e
      JOIN grados_academicos g ON e.grado_academico_id = g.id
      JOIN paralelos p ON e.paralelo_id = p.id
      JOIN psicopedagogo_cursos pc ON (pc.grado_academico_id = g.id AND pc.paralelo_id = p.id)
      WHERE pc.usuario_id = $1
        AND pc.estado_registro = 'ACTIVO'
        AND e.estado_registro = 'ACTIVO'
      ORDER BY g.orden, p.letra, e.nombres_apellidos
    `;

    const result = await pool.query(query, [usuario_id]);
    res.json(result.rows);

  } catch (error) {
    // Esto imprimirá el error real en tu terminal del VS Code / Consola
    console.error("ERROR SQL:", error.message);
    res.status(500).json({ message: "Error interno", detail: error.message });
  }
};


const getEstudiantesDeMiCurso = async (req, res) => {
  try {
    //const usuario_id = req.user.id;
    const { grado_id, paralelo_id } = req.params;

    // Verificar que el curso pertenece al psicopedagogo
    //const permiso = await pool.query(`
    //  SELECT 1
    //  FROM psicopedagogo_cursos
    //  WHERE usuario_id = $1
    //    AND grado_academico_id = $2
    //    AND paralelo_id = $3
    //    AND estado_registro = 'ACTIVO'
    //`, [usuario_id, grado_id, paralelo_id]);

    //if (permiso.rowCount === 0) {
    //  return res.status(403).json({ message: "No tienes acceso a este curso" });
    //}

    const result = await pool.query(`
      SELECT 
        e.id,
        e.cedula,
        e.nombres_apellidos,
        e.estado_registro
      FROM estudiantes e
      WHERE e.grado_academico_id = $1
        AND e.paralelo_id = $2
        AND e.estado_registro = 'ACTIVO'
      ORDER BY e.nombres_apellidos
    `, [grado_id, paralelo_id]);

    res.json(result.rows);

  } catch (error) {
    console.error("Error al obtener estudiantes:", error);
    res.status(500).json({ message: "Error al obtener estudiantes" });
  }
};


const getMiEstudiante = async (req, res) => {
  try {
    const psicopedagogoId = req.user.id;
    const { id: estudianteId } = req.params;

    // Usamos EXISTS para validar permiso sin duplicar filas del estudiante
    const query = `
      SELECT 
        e.id, 
        e.cedula, 
        e.nombres_apellidos, 
        e.fecha_nacimiento,
        e.sexo, 
        e.nacionalidad,
        g.curso, 
        g.nivel, 
        p.letra AS paralelo,
        -- Campos técnicos para el reporte (Frontend)
        nt.nombre AS tipo_nee,
        en.grado_nivel_nee,
        en.competencia_curricular,
        en.apoyo_ajustes_requeridos
      FROM estudiantes e
      INNER JOIN grados_academicos g ON e.grado_academico_id = g.id
      INNER JOIN paralelos p ON e.paralelo_id = p.id
      -- LEFT JOIN para que no falle si la ficha NEE está incompleta
      LEFT JOIN estudiante_nee en ON e.id = en.estudiante_id
      LEFT JOIN nee_tipos nt ON en.nee_tipo_id = nt.id
      WHERE e.id = $1 
        AND e.estado_registro = 'ACTIVO'
        -- La validación de seguridad: ¿Tiene este psicólogo algún caso con este alumno?
        AND EXISTS (
          SELECT 1 
          FROM casos_seguimiento cs 
          WHERE cs.estudiante_id = e.id 
            AND cs.profesional_a_cargo_id = $2
            AND cs.estado_registro = 'ACTIVO'
        )
    `;

    const result = await pool.query(query, [estudianteId, psicopedagogoId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Estudiante no encontrado o no tiene seguimientos registrados por usted."
      });
    }

    // Retorna una sola fila limpia, sin duplicados
    res.json(result.rows[0]);

  } catch (error) {
    console.error("❌ Error en getMiEstudiante (Opción B):", error);
    res.status(500).json({ message: "Error interno al obtener la ficha del estudiante" });
  }
};



const getExpedienteCompleto = async (req, res) => {
  try {
    const { id: estudianteId } = req.params;

    const query = `
      SELECT 
        e.*, 
        g.curso, 
        g.nivel, 
        p.letra AS paralelo,
        -- Datos del Representante (AQUÍ AÑADIMOS LA CÉDULA)
        r.cedula AS representante_cedula, -- <--- ESTA ES LA LÍNEA QUE FALTA
        r.nombres_apellidos AS representante_legal,
        r.nacionalidad AS representante_nacionalidad, -- Asegúrate de tener esta también
        r.telefono_celular AS telefono,
        r.email AS email_representante,
        r.direccion AS direccion_representante,
        -- Datos del Profesional
        u.nombre AS profesional_dece,
        -- Datos de NEE
        nt.nombre AS tipo_nee,
        en.grado_nivel_nee,
        en.competencia_curricular,
        en.apoyo_ajustes_requeridos
      FROM estudiantes e
      INNER JOIN grados_academicos g ON e.grado_academico_id = g.id
      INNER JOIN paralelos p ON e.paralelo_id = p.id
      LEFT JOIN estudiante_representante er ON e.id = er.estudiante_id AND er.es_representante_legal = TRUE
      LEFT JOIN representantes r ON er.representante_id = r.id
      LEFT JOIN estudiante_nee en ON e.id = en.estudiante_id AND en.estado_registro = 'ACTIVO'
      LEFT JOIN nee_tipos nt ON en.nee_tipo_id = nt.id
      LEFT JOIN psicopedagogo_cursos pc ON pc.grado_academico_id = e.grado_academico_id AND pc.paralelo_id = e.paralelo_id
      LEFT JOIN usuarios u ON pc.usuario_id = u.id
      WHERE e.id = $1 
        AND e.estado_registro = 'ACTIVO'
      LIMIT 1
    `;

    const result = await pool.query(query, [estudianteId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Estudiante no encontrado" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error en expediente:", error);
    res.status(500).json({ message: "Error al obtener el expediente" });
  }
};

//----------------------------
/////////////////////////






module.exports = {
  asignarCurso,
  getCursosPsicopedagogo,
  getEstudiantesDeMiCurso,
  getPsicopedagogosConCarga,
  eliminarAsignacion,
  getMisCursos,
  getMiEstudiante,
  getMisEstudiantes,
  getExpedienteCompleto
};
