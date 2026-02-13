const { pool } = require('../db');

// BUSCAR: Para que cuando el usuario escriba la cédula, el form se llene solo
const getRepresentanteByCedula = async (req, res) => {
    const { cedula } = req.params;

    try {
        const result = await pool.query(
            'SELECT * FROM representantes WHERE cedula = $1',
            [cedula]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Representante no encontrado' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al buscar representante:', error);
        res.status(500).json({ message: 'Error en el servidor' });
    }
};

// GUARDAR O ACTUALIZAR: Se encarga de todo en un solo paso
const saveOrUpdateRepresentante = async (req, res) => {
    const { 
        cedula, nombres_apellidos, nacionalidad, 
        telefono_celular, telefono_fijo, email, direccion 
    } = req.body;

    try {
        // Usamos ON CONFLICT gracias al CONSTRAINT que añadimos en el paso 1
        const query = `
            INSERT INTO representantes 
                (cedula, nombres_apellidos, nacionalidad, telefono_celular, telefono_fijo, email, direccion) 
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (cedula) 
            DO UPDATE SET 
                nombres_apellidos = EXCLUDED.nombres_apellidos,
                nacionalidad = EXCLUDED.nacionalidad,
                telefono_celular = EXCLUDED.telefono_celular,
                telefono_fijo = EXCLUDED.telefono_fijo,
                email = EXCLUDED.email,
                direccion = EXCLUDED.direccion
            RETURNING *;
        `;

        const values = [cedula, nombres_apellidos, nacionalidad, telefono_celular, telefono_fijo, email, direccion];
        const result = await pool.query(query, values);

        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error('Error al guardar/actualizar representante:', error);
        res.status(500).json({ message: 'Error al procesar los datos' });
    }
};

module.exports = { 
    getRepresentanteByCedula, 
    saveOrUpdateRepresentante 
};


