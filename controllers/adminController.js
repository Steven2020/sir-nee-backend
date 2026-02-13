const db = require('../db'); // Esto trae el objeto { query, pool }

const getCargaCursos = async (req, res) => {
    try {
        const query = `
            SELECT 
                ga.id AS grado_id, ga.curso, ga.nivel,
                p.id AS paralelo_id, p.letra,
                (SELECT COUNT(DISTINCT e.id) 
                 FROM estudiantes e
                 JOIN estudiante_nee en ON e.id = en.estudiante_id
                 WHERE e.grado_academico_id = ga.id 
                   AND e.paralelo_id = p.id
                   AND e.estado_registro = 'ACTIVO'
                ) AS total_nee,
                u.id AS psicologo_id, u.nombre AS psicologo_nombre
            FROM grados_academicos ga
            CROSS JOIN paralelos p 
            LEFT JOIN psicopedagogo_cursos pc ON pc.grado_academico_id = ga.id 
                AND pc.paralelo_id = p.id 
                AND pc.estado_registro = 'ACTIVO'
            LEFT JOIN usuarios u ON pc.usuario_id = u.id
            WHERE EXISTS (
                SELECT 1 FROM estudiantes e2 
                WHERE e2.grado_academico_id = ga.id AND e2.paralelo_id = p.id
                AND e2.estado_registro = 'ACTIVO'
            ) OR pc.id IS NOT NULL
            ORDER BY ga.orden ASC, p.letra ASC;
        `;
        // USAMOS db.query porque así está en tu db.js
        const { rows } = await db.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Error SQL en getCargaCursos:", error.message);
        res.status(500).json({ error: "Error al cargar la matriz de cursos" });
    }
};

const asignarIndividual = async (req, res) => {
    const { paralelo_id, nuevo_usuario_id, grado_id } = req.body;
    if (!nuevo_usuario_id || nuevo_usuario_id === "") {
        return res.status(400).json({ error: "Debe seleccionar un profesional válido" });
    }

    let client;
    try {
        // ACCEDEMOS AL POOL que exportaste en db.js
        client = await db.pool.connect(); 
        await client.query('BEGIN');

        const actual = await client.query(
            `SELECT usuario_id FROM psicopedagogo_cursos 
             WHERE grado_academico_id = $1 AND paralelo_id = $2 AND estado_registro = 'ACTIVO'`,
            [grado_id, paralelo_id]
        );

        if (actual.rows.length > 0 && actual.rows[0].usuario_id === parseInt(nuevo_usuario_id)) {
            await client.query('ROLLBACK');
            return res.json({ success: true, message: "Ya está asignado" });
        }

        await client.query(
            `UPDATE psicopedagogo_cursos SET estado_registro = 'INACTIVO' 
             WHERE grado_academico_id = $1 AND paralelo_id = $2 AND estado_registro = 'ACTIVO'`,
            [grado_id, paralelo_id]
        );

        await client.query(
            `INSERT INTO psicopedagogo_cursos (usuario_id, grado_academico_id, paralelo_id, estado_registro)
             VALUES ($1, $2, $3, 'ACTIVO')`,
            [nuevo_usuario_id, grado_id, paralelo_id]
        );

        await client.query('COMMIT');
        res.json({ success: true, message: "Asignación actualizada con historial" });
    } catch (error) {
        if (client) await client.query('ROLLBACK');
        console.error("Error en asignarIndividual:", error);
        res.status(500).json({ error: "Error al procesar asignación" });
    } finally {
        if (client) client.release();
    }
};

const getPsicologos = async (req, res) => {
    try {
        const query = `
            SELECT id, nombre, rol FROM usuarios 
            WHERE rol IN ('ADMINISTRADOR', 'PSICOPEDAGOGO', 'PSICOLOGO')
            AND activo = TRUE
            ORDER BY nombre ASC;
        `;
        // CORREGIDO: db.query
        const { rows } = await db.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Error al obtener lista de psicólogos:", error);
        res.status(500).json({ error: "Error en el servidor" });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        const query = `
            SELECT 
                (SELECT COUNT(*)::int FROM usuarios WHERE activo = true) as total_usuarios,
                (SELECT COUNT(*)::int FROM psicopedagogo_cursos WHERE estado_registro = 'ACTIVO') as total_asignados,
                (SELECT COUNT(*)::int FROM estudiantes WHERE estado_registro = 'ACTIVO') as total_estudiantes,
                (SELECT COUNT(*)::int FROM casos_seguimiento WHERE estado_caso = 'ABIERTO') as total_pendientes
        `;
        // CAMBIO AQUÍ: Usamos db.query para mantener la consistencia con tus otras funciones
        const { rows } = await db.query(query); 
        res.json(rows[0]);
    } catch (error) {
        console.error("Error detallado en estadísticas:", error.message);
        res.status(500).json({ error: "Error al obtener métricas del sistema" });
    }
};

module.exports = { 
    getCargaCursos, 
    asignarIndividual, 
    getPsicologos, 
    getDashboardStats
 };

