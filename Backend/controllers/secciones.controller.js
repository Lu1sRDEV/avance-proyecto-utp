
const pool = require("../config/database");

const estadosPermitidos = ["abierta", "cerrada", "cancelada"];

function validarId(id) {
    return /^[1-9]\d*$/.test(String(id));
}

function validarDatos(datos) {
    const {
        curso_id,
        periodo_id,
        docente_id,
        aula_id,
        codigo,
        capacidad
    } = datos;

    if (!validarId(curso_id) || !validarId(periodo_id)) {
        return "El curso y el período son obligatorios y deben tener IDs válidos.";
    }

    if (
        docente_id !== undefined &&
        docente_id !== null &&
        !validarId(docente_id)
    ) {
        return "El ID del docente no es válido.";
    }

    if (
        aula_id !== undefined &&
        aula_id !== null &&
        !validarId(aula_id)
    ) {
        return "El ID del aula no es válido.";
    }

    if (
        typeof codigo !== "string" ||
        !codigo.trim() ||
        codigo.trim().length > 20
    ) {
        return "El código es obligatorio y no debe superar 20 caracteres.";
    }

    if (
        !Number.isInteger(capacidad) ||
        capacidad <= 0
    ) {
        return "La capacidad debe ser un número entero mayor que cero.";
    }

    return null;
}

// Verifica que las relaciones existan y estén disponibles.
async function validarRelaciones(client, datos) {
    const curso = await client.query(
        "SELECT id FROM cursos WHERE id = $1 AND activo = TRUE",
        [datos.curso_id]
    );

    if (curso.rowCount === 0) {
        return "El curso no existe o está inactivo.";
    }

    const periodo = await client.query(
        "SELECT id, estado FROM periodos_academicos WHERE id = $1",
        [datos.periodo_id]
    );

    if (periodo.rowCount === 0) {
        return "El período académico no existe.";
    }

    if (periodo.rows[0].estado === "cerrado") {
        return "No se pueden registrar secciones en un período cerrado.";
    }

    if (datos.docente_id !== undefined && datos.docente_id !== null) {
        const docente = await client.query(
            "SELECT id FROM docentes WHERE id = $1 AND activo = TRUE",
            [datos.docente_id]
        );

        if (docente.rowCount === 0) {
            return "El docente no existe o está inactivo.";
        }
    }

    if (datos.aula_id !== undefined && datos.aula_id !== null) {
        const aula = await client.query(
            "SELECT id, capacidad FROM aulas WHERE id = $1 AND activa = TRUE",
            [datos.aula_id]
        );

        if (aula.rowCount === 0) {
            return "El aula no existe o está inactiva.";
        }

        if (datos.capacidad > aula.rows[0].capacidad) {
            return `La capacidad de la sección supera la capacidad del aula (${aula.rows[0].capacidad}).`;
        }
    }

    return null;
}

// GET: Listar secciones
const listarSecciones = async (req, res) => {
    try {
        const { buscar, curso_id, periodo_id, estado, docente_id } = req.query;

        if (estado && !estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El estado indicado no es válido."
            });
        }

        for (const id of [curso_id, periodo_id, docente_id]) {
            if (id && !validarId(id)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "Uno de los filtros por ID no es válido."
                });
            }
        }

        let consulta = `
            SELECT
                s.id,
                s.curso_id,
                c.codigo AS codigo_curso,
                c.nombre AS curso,
                s.periodo_id,
                p.codigo AS codigo_periodo,
                p.nombre AS periodo,
                s.docente_id,
                d.codigo AS codigo_docente,
                d.nombres AS nombres_docente,
                d.apellidos AS apellidos_docente,
                s.aula_id,
                a.codigo AS codigo_aula,
                a.nombre AS aula,
                s.codigo,
                s.capacidad,
                s.estado,
                s.creado_en
            FROM secciones s
            INNER JOIN cursos c ON c.id = s.curso_id
            INNER JOIN periodos_academicos p ON p.id = s.periodo_id
            LEFT JOIN docentes d ON d.id = s.docente_id
            LEFT JOIN aulas a ON a.id = s.aula_id
            WHERE 1=1
        `;

        const valores = [];

        if (buscar) {
            valores.push(`%${buscar}%`);
            consulta += `
                AND (
                    s.codigo ILIKE $${valores.length}
                    OR c.nombre ILIKE $${valores.length}
                    OR c.codigo ILIKE $${valores.length}
                    OR p.codigo ILIKE $${valores.length}
                )
            `;
        }

        if (curso_id) {
            valores.push(curso_id);
            consulta += ` AND s.curso_id = $${valores.length}`;
        }

        if (periodo_id) {
            valores.push(periodo_id);
            consulta += ` AND s.periodo_id = $${valores.length}`;
        }

        if (estado) {
            valores.push(estado);
            consulta += ` AND s.estado = $${valores.length}`;
        }

        if (docente_id) {
            valores.push(docente_id);
            consulta += ` AND s.docente_id = $${valores.length}`;
        }

        consulta += " ORDER BY s.id DESC";

        const resultado = await pool.query(consulta, valores);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rowCount,
            secciones: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar secciones:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al consultar las secciones."
        });
    }
};

// GET: Consultar sección por ID
const obtenerSeccionPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de la sección no es válido."
            });
        }

        const resultado = await pool.query(`
            SELECT
                s.*,
                c.codigo AS codigo_curso,
                c.nombre AS curso,
                p.codigo AS codigo_periodo,
                p.nombre AS periodo,
                d.codigo AS codigo_docente,
                d.nombres AS nombres_docente,
                d.apellidos AS apellidos_docente,
                a.codigo AS codigo_aula,
                a.nombre AS aula,
                a.capacidad AS capacidad_aula
            FROM secciones s
            INNER JOIN cursos c ON c.id = s.curso_id
            INNER JOIN periodos_academicos p ON p.id = s.periodo_id
            LEFT JOIN docentes d ON d.id = s.docente_id
            LEFT JOIN aulas a ON a.id = s.aula_id
            WHERE s.id = $1
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "La sección no existe."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            seccion: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al obtener sección:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al consultar la sección."
        });
    }
};

// POST: Registrar sección
const registrarSeccion = async (req, res) => {
    const client = await pool.connect();

    try {
        const datos = req.body;

        const errorDatos = validarDatos(datos);

        if (errorDatos) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorDatos
            });
        }

        await client.query("BEGIN");

        const errorRelaciones = await validarRelaciones(client, datos);

        if (errorRelaciones) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: errorRelaciones
            });
        }

        const resultado = await client.query(`
            INSERT INTO secciones (
                curso_id,
                periodo_id,
                docente_id,
                aula_id,
                codigo,
                capacidad
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            datos.curso_id,
            datos.periodo_id,
            datos.docente_id ?? null,
            datos.aula_id ?? null,
            datos.codigo.trim(),
            datos.capacidad
        ]);

        await client.query("COMMIT");

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Sección registrada correctamente.",
            seccion: resultado.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Error al registrar sección:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "Ya existe una sección con ese código para el mismo curso y período."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                estado: "error",
                mensaje: "Uno de los registros relacionados no existe."
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al registrar la sección."
        });

    } finally {
        client.release();
    }
};

// PUT: Actualizar sección
const actualizarSeccion = async (req, res) => {
    const client = await pool.connect();

    try {
        const { id } = req.params;
        const datos = req.body;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de la sección no es válido."
            });
        }

        const errorDatos = validarDatos(datos);

        if (errorDatos) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorDatos
            });
        }

        await client.query("BEGIN");

        const existe = await client.query(
            "SELECT id FROM secciones WHERE id = $1 FOR UPDATE",
            [id]
        );

        if (existe.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "La sección no existe."
            });
        }

        const errorRelaciones = await validarRelaciones(client, datos);

        if (errorRelaciones) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: errorRelaciones
            });
        }

        const resultado = await client.query(`
            UPDATE secciones
            SET curso_id = $1,
                periodo_id = $2,
                docente_id = $3,
                aula_id = $4,
                codigo = $5,
                capacidad = $6
            WHERE id = $7
            RETURNING *
        `, [
            datos.curso_id,
            datos.periodo_id,
            datos.docente_id ?? null,
            datos.aula_id ?? null,
            datos.codigo.trim(),
            datos.capacidad,
            id
        ]);

        await client.query("COMMIT");

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Sección actualizada correctamente.",
            seccion: resultado.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Error al actualizar sección:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "Ya existe una sección con ese código para el mismo curso y período."
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al actualizar la sección."
        });

    } finally {
        client.release();
    }
};

// PATCH: Cambiar estado de sección
const cambiarEstadoSeccion = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de la sección no es válido."
            });
        }

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Estado inválido. Use abierta, cerrada o cancelada."
            });
        }

        const resultado = await pool.query(`
            UPDATE secciones
            SET estado = $1
            WHERE id = $2
            RETURNING *
        `, [estado, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "La sección no existe."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Estado de la sección actualizado correctamente.",
            seccion: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al cambiar el estado de la sección."
        });
    }
};

module.exports = {
    listarSecciones,
    obtenerSeccionPorId,
    registrarSeccion,
    actualizarSeccion,
    cambiarEstadoSeccion
};
