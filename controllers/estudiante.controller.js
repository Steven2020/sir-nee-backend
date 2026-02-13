// backend/controllers/estudiante.controller.js
const { pool } = require('../db');

// 1. REGISTRAR ESTUDIANTE COMPLETO
const createEstudiante = async (req, res) => {
    const { estudiante, representante, nee, seguimiento } = req.body;
    const profesional_id = req.user.id;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // INSERTAR/ACTUALIZAR ESTUDIANTE
        const resEst = await client.query(`
            INSERT INTO estudiantes 
            (cedula, nombres_apellidos, fecha_nacimiento, sexo, nacionalidad, grado_academico_id, paralelo_id, tiene_udai, estado_registro, creado_por_usuario_id, fecha_creacion)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ACTIVO', $9, NOW())
            ON CONFLICT (cedula) DO UPDATE SET
                nombres_apellidos = EXCLUDED.nombres_apellidos,
                grado_academico_id = EXCLUDED.grado_academico_id,
                paralelo_id = EXCLUDED.paralelo_id,
                tiene_udai = EXCLUDED.tiene_udai
            RETURNING id
        `, [
            estudiante.cedula, estudiante.nombres_apellidos, estudiante.fecha_nacimiento,
            estudiante.sexo, estudiante.nacionalidad || 'Ecuatoriana',
            estudiante.grado_academico_id, estudiante.paralelo_id, estudiante.tiene_udai || false, profesional_id
        ]);

        const estudiante_id = resEst.rows[0].id;

        // INSERTAR/ACTUALIZAR REPRESENTANTE
        const resRep = await client.query(`
            INSERT INTO representantes (cedula, nombres_apellidos, nacionalidad, telefono_celular, telefono_fijo, email, direccion)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (cedula) DO UPDATE SET 
                nombres_apellidos = EXCLUDED.nombres_apellidos,
                nacionalidad = EXCLUDED.nacionalidad,
                direccion = EXCLUDED.direccion,
                telefono_celular = COALESCE(EXCLUDED.telefono_celular, representantes.telefono_celular),
                email = COALESCE(EXCLUDED.email, representantes.email)
            RETURNING id
        `, [
            representante.cedula, representante.nombres_apellidos, representante.nacionalidad || 'Ecuatoriana',
            representante.telefono_celular, representante.telefono_fijo || null, representante.email, representante.direccion
        ]);

        const representante_id = resRep.rows[0].id;

        // VINCULAR ESTUDIANTE Y REPRESENTANTE
        await client.query(`
            INSERT INTO estudiante_representante (estudiante_id, representante_id, tipo_relacion, es_representante_legal)
            VALUES ($1, $2, $3, true)
            ON CONFLICT (estudiante_id, representante_id) DO UPDATE SET
                tipo_relacion = EXCLUDED.tipo_relacion
        `, [estudiante_id, representante_id, representante.tipo_relacion]);

        // INSERTAR NEE
        if (nee && nee.length > 0) {
            for (const item of nee) {
                await client.query(`
                    INSERT INTO estudiante_nee (estudiante_id, nee_tipo_id, grado_nivel_nee, competencia_curricular, apoyo_ajustes_requeridos, observaciones_iniciales)
                    VALUES ($1, $2, $3, $4, $5, $6)
                `, [estudiante_id, item.nee_tipo_id, item.grado_nivel_nee, item.competencia_curricular || null, item.apoyo_ajustes_requeridos, item.observaciones_dece || null]);
            }
        }

        // SEGUIMIENTO INICIAL
        await client.query(`
            INSERT INTO casos_seguimiento (estudiante_id, profesional_a_cargo_id, tipo_intervencion, hallazgos_observaciones, acuerdos_compromisos, proxima_cita, estado_caso, fecha_intervencion)
            VALUES ($1, $2, 'Evaluación Inicial', $3, $4, $5, 'ABIERTO', NOW())
        `, [estudiante_id, profesional_id, seguimiento.hallazgos_observaciones, seguimiento.acuerdos_compromisos || null, seguimiento.proxima_cita || null]);

        await client.query('COMMIT');
        res.status(201).json({ ok: true, message: 'Registro completo guardado correctamente' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error("ERROR CRÍTICO EN REGISTRO:", error.message);
        res.status(500).json({ ok: false, message: 'Error interno: ' + error.message });
    } finally {
        client.release();
    }
};

// 2. ACTUALIZAR EXPEDIENTE GENERAL (ModalEditarEstudiante)
const updateEstudiante = async (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const usuarioLogueadoId = req.user.id;
    const usuarioLogueadoRol = req.user.rol;
    const client = await pool.connect();

    try {
        const checkAuth = await client.query(`
            SELECT e.grado_academico_id, e.paralelo_id, pc.usuario_id as responsable_id
            FROM estudiantes e
            LEFT JOIN psicopedagogo_cursos pc ON pc.grado_academico_id = e.grado_academico_id 
                AND pc.paralelo_id = e.paralelo_id 
                AND pc.estado_registro = 'ACTIVO'
            WHERE e.id = $1
        `, [id]);

        if (checkAuth.rows.length === 0) return res.status(404).json({ message: "Estudiante no encontrado" });

        const { responsable_id } = checkAuth.rows[0];
        const esAutorizado = usuarioLogueadoRol === 'ADMINISTRADOR' || responsable_id === usuarioLogueadoId;

        if (!esAutorizado) return res.status(403).json({ message: "No tienes permiso." });

        await client.query("BEGIN");

        await client.query(`
            UPDATE estudiantes SET 
                nombres_apellidos = COALESCE($1, nombres_apellidos),
                cedula = COALESCE($2, cedula),
                sexo = COALESCE($3, sexo),
                nacionalidad = COALESCE($4, nacionalidad),
                grado_academico_id = COALESCE($5, grado_academico_id),
                paralelo_id = COALESCE($6, paralelo_id),
                tiene_udai = $7
            WHERE id = $8
        `, [data.nombres_apellidos, data.cedula, data.sexo, data.nacionalidad, data.grado_academico_id || null, data.paralelo_id || null, data.tiene_udai, id]);

        await client.query("COMMIT");
        res.json({ ok: true, message: "Expediente actualizado" });
    } catch (error) {
        await client.query("ROLLBACK");
        res.status(500).json({ message: error.message });
    } finally {
        client.release();
    }
};

// 3. ACTUALIZAR REPRESENTANTE Y UDAI (ModalEditarRepresentante)
const updateRepresentante = async (req, res) => {
    const { id } = req.params; // ID del Estudiante
    const data = req.body;
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const repRes = await client.query(
            `SELECT representante_id FROM estudiante_representante WHERE estudiante_id = $1 AND es_representante_legal = true LIMIT 1`,
            [id]
        );

        if (repRes.rows.length > 0) {
            const r_id = repRes.rows[0].representante_id;
            await client.query(`
                UPDATE representantes SET
                    nombres_apellidos = COALESCE($1, nombres_apellidos),
                    cedula = COALESCE($2, cedula),
                    telefono_celular = COALESCE($3, telefono_celular),
                    email = COALESCE($4, email),
                    direccion = COALESCE($5, direccion)
                WHERE id = $6
            `, [data.representante_legal, data.representante_cedula, data.telefono, data.email_representante, data.direccion_representante, r_id]);
        }

        // Actualizar el carnet UDAI en la tabla Estudiantes (Donde pertenece)
        await client.query(`UPDATE estudiantes SET tiene_udai = $1 WHERE id = $2`, [data.tiene_udai, id]);

        await client.query("COMMIT");
        res.json({ ok: true, message: "Datos actualizados" });
    } catch (error) {
        await client.query("ROLLBACK");
        res.status(500).json({ message: error.message });
    } finally {
        client.release();
    }
};

// --- RESTO DE FUNCIONES (Búsqueda y Listado) ---

const getAllEstudiantes = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT e.id, e.cedula, e.nombres_apellidos, g.nivel, g.curso, p.letra AS paralelo, n.nombre AS nee, e.estado_registro
            FROM estudiantes e
            LEFT JOIN grados_academicos g ON e.grado_academico_id = g.id
            LEFT JOIN paralelos p ON e.paralelo_id = p.id
            LEFT JOIN estudiante_nee en ON e.id = en.estudiante_id
            LEFT JOIN nee_tipos n ON en.nee_tipo_id = n.id
            ORDER BY g.orden, p.letra, e.nombres_apellidos
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener estudiantes' });
    }
};

const buscarEstudiantes = async (req, res) => {
    const { q } = req.query;
    try {
        const result = await pool.query(`
            SELECT e.id, e.cedula, e.nombres_apellidos, g.curso, p.letra AS paralelo, n.nombre AS nee, e.estado_registro
            FROM estudiantes e
            LEFT JOIN grados_academicos g ON e.grado_academico_id = g.id
            LEFT JOIN paralelos p ON e.paralelo_id = p.id
            LEFT JOIN estudiante_nee en ON e.id = en.estudiante_id
            LEFT JOIN nee_tipos n ON en.nee_tipo_id = n.id
            WHERE e.cedula ILIKE $1 OR e.nombres_apellidos ILIKE $1 OR g.curso ILIKE $1 OR p.letra ILIKE $1 OR n.nombre ILIKE $1
            ORDER BY e.nombres_apellidos
        `, [`%${q}%`]);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ message: "Error en búsqueda" });
    }
};

const getMatrizEstudiantes = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                e.id, e.nombres_apellidos AS estudiante_nombre,
                EXTRACT(YEAR FROM AGE(e.fecha_nacimiento)) AS edad,
                g.curso AS año_cursa, p.letra AS paralelo,
                STRING_AGG(DISTINCT nt.nombre, ', ') AS tipo_discapacidad,
                r.telefono_celular AS telefono, r.nombres_apellidos AS representante_legal,
                u_cargo.nombre AS profesional_dece, 
                STRING_AGG(DISTINCT en.grado_nivel_nee::text, ', ') AS grado_nee,
                STRING_AGG(DISTINCT en.competencia_curricular, ' | ') AS competencia_curricular
            FROM estudiantes e
            LEFT JOIN grados_academicos g ON e.grado_academico_id = g.id
            LEFT JOIN paralelos p ON e.paralelo_id = p.id
            LEFT JOIN estudiante_nee en ON e.id = en.estudiante_id
            LEFT JOIN nee_tipos nt ON en.nee_tipo_id = nt.id
            LEFT JOIN estudiante_representante er ON e.id = er.estudiante_id AND er.es_representante_legal = true
            LEFT JOIN representantes r ON er.representante_id = r.id
            LEFT JOIN psicopedagogo_cursos pc ON pc.grado_academico_id = e.grado_academico_id 
                AND pc.paralelo_id = e.paralelo_id AND pc.estado_registro = 'ACTIVO'
            LEFT JOIN usuarios u_cargo ON pc.usuario_id = u_cargo.id
            WHERE e.estado_registro = 'ACTIVO'
            GROUP BY e.id, e.nombres_apellidos, e.fecha_nacimiento, g.curso, p.letra, r.telefono_celular, r.nombres_apellidos, g.orden, u_cargo.nombre
            ORDER BY g.orden, p.letra, e.nombres_apellidos
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ message: 'Error interno' });
    }
};

const asignarGradoParalelo = async (req, res) => {
    try {
        const { id } = req.params;
        const { grado_academico_id, paralelo_id } = req.body;
        await pool.query("UPDATE estudiantes SET grado_academico_id = $1, paralelo_id = $2 WHERE id = $3", [grado_academico_id, paralelo_id, id]);
        res.json({ message: "Asignado" });
    } catch (error) {
        res.status(500).json({ message: "Error" });
    }
};

const asignarProfesionalACargo = async (req, res) => {
    const { estudiante_id, nuevo_profesional_id } = req.body;
    try {
        await pool.query("UPDATE estudiantes SET profesional_a_cargo_id = $1 WHERE id = $2", [nuevo_profesional_id, estudiante_id]);
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ message: "Error" });
    }
};

module.exports = {
    createEstudiante,
    getAllEstudiantes,
    updateEstudiante,
    updateRepresentante,
    buscarEstudiantes,
    asignarGradoParalelo,
    getMatrizEstudiantes,
    asignarProfesionalACargo
};

