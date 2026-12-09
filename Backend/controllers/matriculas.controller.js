
const pool = require("../config/database");

// ======================================================
// LISTAR MATRÍCULAS
// ======================================================

const listarMatriculas = async (req, res) => {
    try {
        const { estudiante_id, periodo_id, estado } = req.query;

        let query = `
            SELECT
                m.id,
                m.estudiante_id,
                e.codigo AS estudiante_codigo,
                e.dni,
                CONCAT(e.nombres, ' ', e.apellidos) AS estudiante,
                m.periodo_id,
                p.codigo AS periodo_codigo,
                p.nombre AS periodo,
                m.registrado_por,
                m.fecha_matricula,
                m.estado,
                m.observacion,
                COUNT(dm.id) FILTER (
                    WHERE dm.estado = 'inscrito'
                ) AS cursos_inscritos
            FROM matriculas m
            INNER JOIN estudiantes e ON e.id = m.estudiante_id
            INNER JOIN periodos_academicos p ON p.id = m.periodo_id
            LEFT JOIN detalle_matriculas dm ON dm.matricula_id = m.id
            WHERE 1=1
        `;

        const valores = [];
        let posicion = 1;

        if (estudiante_id) {
            query += ` AND m.estudiante_id = $${posicion++}`;
            valores.push(estudiante_id);
        }

        if (periodo_id) {
            query += ` AND m.periodo_id = $${posicion++}`;
            valores.push(periodo_id);
        }

        if (estado) {
            if (!["activa", "anulada", "finalizada"].includes(estado)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "Estado de matrícula inválido"
                });
            }

            query += ` AND m.estado = $${posicion++}`;
            valores.push(estado);
        }

        query += `
            GROUP BY
                m.id,
                e.codigo,
                e.dni,
                e.nombres,
                e.apellidos,
                p.codigo,
                p.nombre
            ORDER BY m.fecha_matricula DESC
        `;

        const resultado = await pool.query(query, valores);

        return res.status(200).json({
            estado: "success",
            total: resultado.rowCount,
            matriculas: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar matrículas:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al listar las matrículas"
        });
    }
};

// ======================================================
// OBTENER MATRÍCULA POR ID
// ======================================================

const obtenerMatriculaPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            SELECT
                m.*,
                e.codigo AS estudiante_codigo,
                e.dni,
                e.nombres,
                e.apellidos,
                p.codigo AS periodo_codigo,
                p.nombre AS periodo
            FROM matriculas m
            INNER JOIN estudiantes e ON e.id = m.estudiante_id
            INNER JOIN periodos_academicos p ON p.id = m.periodo_id
            WHERE m.id = $1
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Matrícula no encontrada"
            });
        }

        const matricula = resultado.rows[0];

        const detalles = await pool.query(`
            SELECT
                dm.id,
                dm.curso_id,
                c.codigo AS curso_codigo,
                c.nombre AS curso,
                dm.seccion_id,
                s.codigo AS seccion,
                dm.estado,
                dm.fecha_registro,
                s.capacidad,
                (
                    SELECT COUNT(*)
                    FROM detalle_matriculas otros
                    INNER JOIN matriculas mo
                        ON mo.id = otros.matricula_id
                    WHERE otros.seccion_id = dm.seccion_id
                      AND otros.estado = 'inscrito'
                      AND mo.estado = 'activa'
                ) AS inscritos
            FROM detalle_matriculas dm
            INNER JOIN cursos c ON c.id = dm.curso_id
            INNER JOIN secciones s ON s.id = dm.seccion_id
            WHERE dm.matricula_id = $1
            ORDER BY c.nombre
        `, [id]);

        return res.status(200).json({
            estado: "success",
            matricula,
            detalles: detalles.rows
        });

    } catch (error) {
        console.error("Error al obtener matrícula:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al obtener la matrícula"
        });
    }
};

// ======================================================
// REGISTRAR MATRÍCULA PRINCIPAL
// ======================================================


const registrarMatricula = async (req, res) => {
    const {
        estudiante_id,
        periodo_id,
        observacion,
        seccion_ids
    } = req.body;

    // Validaciones básicas
    if (!estudiante_id || !periodo_id) {
        return res.status(400).json({
            estado: "error",
            mensaje: "El estudiante y el periodo son obligatorios"
        });
    }

    if (
        !Array.isArray(seccion_ids) ||
        seccion_ids.length === 0
    ) {
        return res.status(400).json({
            estado: "error",
            mensaje: "Debes seleccionar al menos un curso"
        });
    }

    const ids = seccion_ids.map(Number);

    if (
        ids.some(id => !Number.isSafeInteger(id) || id <= 0) ||
        new Set(ids).size !== ids.length
    ) {
        return res.status(400).json({
            estado: "error",
            mensaje: "La selección de secciones no es válida o contiene duplicados"
        });
    }

    let client;
    let transaccionIniciada = false;

    try {
        client = await pool.connect();

        await client.query("BEGIN");
        transaccionIniciada = true;

        // 1. Validar y bloquear al estudiante
        const estudiante = await client.query(`
            SELECT id, estado
            FROM estudiantes
            WHERE id = $1
            FOR UPDATE
        `, [estudiante_id]);

        if (estudiante.rowCount === 0) {
            throw Object.assign(
                new Error("Estudiante no encontrado"),
                { status: 404 }
            );
        }

        if (estudiante.rows[0].estado !== "activo") {
            throw Object.assign(
                new Error("El estudiante no se encuentra activo"),
                { status: 400 }
            );
        }

        // 2. Validar y bloquear el periodo
        const periodo = await client.query(`
            SELECT id, estado
            FROM periodos_academicos
            WHERE id = $1
            FOR UPDATE
        `, [periodo_id]);

        if (periodo.rowCount === 0) {
            throw Object.assign(
                new Error("Periodo académico no encontrado"),
                { status: 404 }
            );
        }

        if (periodo.rows[0].estado !== "activo") {
            throw Object.assign(
                new Error("El periodo académico no está activo"),
                { status: 400 }
            );
        }

        // 3. Obtener y bloquear todas las secciones seleccionadas
        // El orden de bloqueo ayuda a evitar interbloqueos.
        const seccionesResultado = await client.query(`
            SELECT
                id,
                curso_id,
                periodo_id,
                capacidad,
                estado
            FROM secciones
            WHERE id = ANY($1::BIGINT[])
            ORDER BY id
            FOR UPDATE
        `, [ids]);

        if (seccionesResultado.rowCount !== ids.length) {
            throw Object.assign(
                new Error("Una o más secciones seleccionadas no existen"),
                { status: 404 }
            );
        }

        const secciones = seccionesResultado.rows;

        // 4. Validar estado, periodo y cursos repetidos
        const cursos = new Set();

        for (const seccion of secciones) {
            if (Number(seccion.periodo_id) !== Number(periodo_id)) {
                throw Object.assign(
                    new Error("Todas las secciones deben pertenecer al periodo seleccionado"),
                    { status: 400 }
                );
            }

            if (seccion.estado !== "abierta") {
                throw Object.assign(
                    new Error(`La sección ${seccion.id} no se encuentra abierta`),
                    { status: 400 }
                );
            }

            const cursoId = Number(seccion.curso_id);

            if (cursos.has(cursoId)) {
                throw Object.assign(
                    new Error("No puedes seleccionar dos secciones del mismo curso"),
                    { status: 400 }
                );
            }

            cursos.add(cursoId);
        }

        // 5. Validar que los horarios seleccionados no se crucen
        const conflictoHorario = await client.query(`
            SELECT
                h1.seccion_id AS seccion_1,
                h2.seccion_id AS seccion_2,
                h1.dia_semana,
                h1.hora_inicio AS inicio_1,
                h1.hora_fin AS fin_1,
                h2.hora_inicio AS inicio_2,
                h2.hora_fin AS fin_2
            FROM horarios h1
            INNER JOIN horarios h2
                ON h1.dia_semana = h2.dia_semana
               AND h1.seccion_id < h2.seccion_id
               AND h1.hora_inicio < h2.hora_fin
               AND h1.hora_fin > h2.hora_inicio
            WHERE h1.seccion_id = ANY($1::BIGINT[])
              AND h2.seccion_id = ANY($1::BIGINT[])
            LIMIT 1
        `, [ids]);

        if (conflictoHorario.rowCount > 0) {
            const conflicto = conflictoHorario.rows[0];

            throw Object.assign(
                new Error(
                    `Cruce de horarios entre las secciones ${conflicto.seccion_1} y ${conflicto.seccion_2}`
                ),
                { status: 409 }
            );
        }

        // 6. Comprobar vacantes de cada sección
        for (const seccion of secciones) {
            const inscritos = await client.query(`
                SELECT COUNT(*) AS total
                FROM detalle_matriculas dm
                INNER JOIN matriculas m
                    ON m.id = dm.matricula_id
                WHERE dm.seccion_id = $1
                  AND dm.estado = 'inscrito'
                  AND m.estado = 'activa'
            `, [seccion.id]);

            const totalInscritos = Number(inscritos.rows[0].total);

            if (totalInscritos >= Number(seccion.capacidad)) {
                throw Object.assign(
                    new Error(
                        `La sección ${seccion.id} ya no tiene vacantes disponibles`
                    ),
                    { status: 409 }
                );
            }
        }

        // 7. Crear la matrícula
        const matriculaResultado = await client.query(`
            INSERT INTO matriculas (
                estudiante_id,
                periodo_id,
                registrado_por,
                observacion
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            estudiante_id,
            periodo_id,
            req.usuario.id,
            observacion || null
        ]);

        const matricula = matriculaResultado.rows[0];

        // 8. Registrar todos los cursos dentro de la misma transacción
        const detalles = [];

        for (const seccion of secciones) {
            const detalleResultado = await client.query(`
                INSERT INTO detalle_matriculas (
                    matricula_id,
                    periodo_id,
                    seccion_id,
                    curso_id
                )
                VALUES ($1, $2, $3, $4)
                RETURNING *
            `, [
                matricula.id,
                periodo_id,
                seccion.id,
                seccion.curso_id
            ]);

            detalles.push(detalleResultado.rows[0]);
        }

        // 9. Confirmar todos los cambios juntos
        await client.query("COMMIT");
        transaccionIniciada = false;

        return res.status(201).json({
            estado: "success",
            mensaje: "Matrícula y cursos registrados correctamente",
            matricula,
            detalles,
            total_cursos: detalles.length
        });

    } catch (error) {
        if (client && transaccionIniciada) {
            await client.query("ROLLBACK");
            transaccionIniciada = false;
        }

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El estudiante ya tiene una matrícula en este periodo o existe un curso duplicado"
            });
        }

        if (error.status) {
            return res.status(error.status).json({
                estado: "error",
                mensaje: error.message
            });
        }

        console.error("Error al registrar matrícula:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al registrar la matrícula"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ======================================================
// AGREGAR CURSO A LA MATRÍCULA
// ======================================================

const agregarDetalleMatricula = async (req, res) => {
    const { id } = req.params;
    const { seccion_id } = req.body;

    if (!seccion_id) {
        return res.status(400).json({
            estado: "error",
            mensaje: "La sección es obligatoria"
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const matriculaResultado = await client.query(`
            SELECT id, estudiante_id, periodo_id, estado
            FROM matriculas
            WHERE id = $1
            FOR UPDATE
        `, [id]);

        if (matriculaResultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "Matrícula no encontrada"
            });
        }

        const matricula = matriculaResultado.rows[0];

        if (matricula.estado !== "activa") {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "No se pueden agregar cursos a una matrícula que no está activa"
            });
        }

        const seccionResultado = await client.query(`
            SELECT
                s.id,
                s.curso_id,
                s.periodo_id,
                s.capacidad,
                s.estado
            FROM secciones s
            WHERE s.id = $1
            FOR UPDATE
        `, [seccion_id]);

        if (seccionResultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "Sección no encontrada"
            });
        }

        const seccion = seccionResultado.rows[0];

        if (Number(seccion.periodo_id) !== Number(matricula.periodo_id)) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "La sección no pertenece al periodo de la matrícula"
            });
        }

        if (seccion.estado !== "abierta") {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "La sección no se encuentra abierta"
            });
        }

        const periodoResultado = await client.query(`
            SELECT estado
            FROM periodos_academicos
            WHERE id = $1
        `, [matricula.periodo_id]);

        if (
            periodoResultado.rowCount === 0 ||
            periodoResultado.rows[0].estado !== "activo"
        ) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "El periodo académico no está activo"
            });
        }

        const inscritos = await client.query(`
            SELECT COUNT(*) AS total
            FROM detalle_matriculas dm
            INNER JOIN matriculas m ON m.id = dm.matricula_id
            WHERE dm.seccion_id = $1
              AND dm.estado = 'inscrito'
              AND m.estado = 'activa'
        `, [seccion_id]);

        if (Number(inscritos.rows[0].total) >= seccion.capacidad) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                estado: "error",
                mensaje: "La sección ya no tiene vacantes disponibles"
            });
        }

        const resultado = await client.query(`
            INSERT INTO detalle_matriculas (
                matricula_id,
                periodo_id,
                seccion_id,
                curso_id
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            id,
            matricula.periodo_id,
            seccion.id,
            seccion.curso_id
        ]);

        await client.query("COMMIT");

        return res.status(201).json({
            estado: "success",
            mensaje: "Curso agregado a la matrícula correctamente",
            detalle: resultado.rows[0]
        });

    } catch (error) {
        if (client) await client.query("ROLLBACK");

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El estudiante ya está inscrito en este curso"
            });
        }

        console.error("Error al agregar curso:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al agregar el curso a la matrícula"
        });

    } finally {
        if (client) client.release();
    }
};

// ======================================================
// CAMBIAR ESTADO DE MATRÍCULA
// ======================================================

const cambiarEstadoMatricula = async (req, res) => {
    const { id } = req.params;
    const { estado, observacion } = req.body;

    const estadosPermitidos = [
        "activa",
        "anulada",
        "finalizada"
    ];

    if (!estadosPermitidos.includes(estado)) {
        return res.status(400).json({
            estado: "error",
            mensaje: "Estado inválido"
        });
    }

    try {
        const resultado = await pool.query(`
            UPDATE matriculas
            SET
                estado = $1,
                observacion = COALESCE($2, observacion)
            WHERE id = $3
            RETURNING *
        `, [estado, observacion ?? null, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Matrícula no encontrada"
            });
        }

        return res.status(200).json({
            estado: "success",
            mensaje: "Estado de matrícula actualizado",
            matricula: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al actualizar la matrícula"
        });
    }
};

// ======================================================
// CAMBIAR ESTADO DE UN CURSO INSCRITO
// ======================================================

const cambiarEstadoDetalle = async (req, res) => {
    const { id, detalleId } = req.params;
    const { estado } = req.body;

    const estadosPermitidos = [
        "inscrito",
        "retirado",
        "aprobado",
        "desaprobado"
    ];

    if (!estadosPermitidos.includes(estado)) {
        return res.status(400).json({
            estado: "error",
            mensaje: "Estado del detalle inválido"
        });
    }

    try {
        const resultado = await pool.query(`
            UPDATE detalle_matriculas dm
            SET estado = $1
            FROM matriculas m
            WHERE dm.id = $2
              AND dm.matricula_id = m.id
              AND m.id = $3
              AND m.estado = 'activa'
            RETURNING dm.*
        `, [estado, detalleId, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "No se encontró el detalle o la matrícula no está activa"
            });
        }

        return res.status(200).json({
            estado: "success",
            mensaje: "Estado del curso actualizado correctamente",
            detalle: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al actualizar detalle:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al actualizar el detalle de matrícula"
        });
    }
};

module.exports = {
    listarMatriculas,
    obtenerMatriculaPorId,
    registrarMatricula,
    agregarDetalleMatricula,
    cambiarEstadoMatricula,
    cambiarEstadoDetalle
};
