
const pool = require("../config/database");

const listarHorarios = async (req, res) => {
    try {
        const { seccion_id, dia_semana } = req.query;

        let query = `
            SELECT
                h.id,
                h.seccion_id,
                s.codigo AS seccion,
                c.codigo AS curso_codigo,
                c.nombre AS curso,
                p.nombre AS periodo,
                h.dia_semana,
                CASE h.dia_semana
                    WHEN 1 THEN 'Lunes'
                    WHEN 2 THEN 'Martes'
                    WHEN 3 THEN 'Miércoles'
                    WHEN 4 THEN 'Jueves'
                    WHEN 5 THEN 'Viernes'
                    WHEN 6 THEN 'Sábado'
                    WHEN 7 THEN 'Domingo'
                END AS dia,
                h.hora_inicio,
                h.hora_fin,
                s.aula_id,
                a.codigo AS aula,
                s.docente_id,
                CONCAT(d.nombres, ' ', d.apellidos) AS docente
            FROM horarios h
            INNER JOIN secciones s ON s.id = h.seccion_id
            INNER JOIN cursos c ON c.id = s.curso_id
            INNER JOIN periodos_academicos p ON p.id = s.periodo_id
            LEFT JOIN aulas a ON a.id = s.aula_id
            LEFT JOIN docentes d ON d.id = s.docente_id
            WHERE 1=1
        `;

        const valores = [];
        let posicion = 1;

        if (seccion_id) {
            query += ` AND h.seccion_id = $${posicion++}`;
            valores.push(seccion_id);
        }

        if (dia_semana) {
            const dia = Number(dia_semana);

            if (!Number.isInteger(dia) || dia < 1 || dia > 7) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El día debe estar entre 1 y 7"
                });
            }

            query += ` AND h.dia_semana = $${posicion++}`;
            valores.push(dia);
        }

        query += `
            ORDER BY h.dia_semana, h.hora_inicio
        `;

        const resultado = await pool.query(query, valores);

        return res.status(200).json({
            estado: "success",
            total: resultado.rowCount,
            horarios: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar horarios:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al listar los horarios"
        });
    }
};

const obtenerHorarioPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            SELECT
                h.*,
                s.codigo AS seccion,
                c.nombre AS curso,
                p.nombre AS periodo
            FROM horarios h
            INNER JOIN secciones s ON s.id = h.seccion_id
            INNER JOIN cursos c ON c.id = s.curso_id
            INNER JOIN periodos_academicos p ON p.id = s.periodo_id
            WHERE h.id = $1
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Horario no encontrado"
            });
        }

        return res.status(200).json({
            estado: "success",
            horario: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al obtener horario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al obtener el horario"
        });
    }
};

const validarDatos = ({ seccion_id, dia_semana, hora_inicio, hora_fin }) => {
    if (
        !seccion_id ||
        dia_semana === undefined ||
        !hora_inicio ||
        !hora_fin
    ) {
        return "Todos los campos son obligatorios";
    }

    const dia = Number(dia_semana);

    if (!Number.isInteger(dia) || dia < 1 || dia > 7) {
        return "El día debe ser un número entre 1 y 7";
    }

    const formatoHora = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

    if (!formatoHora.test(hora_inicio) || !formatoHora.test(hora_fin)) {
        return "Las horas deben tener un formato válido HH:MM o HH:MM:SS";
    }

    if (hora_fin <= hora_inicio) {
        return "La hora de fin debe ser posterior a la hora de inicio";
    }

    return null;
};

// Comprueba cruces de horario de sección, aula y docente.
const validarCruceHorario = async (
    client,
    seccion,
    dia,
    hora_inicio,
    hora_fin,
    excluirId = null
) => {
    const valores = [
        dia,
        hora_inicio,
        hora_fin,
        seccion.id,
        seccion.aula_id,
        seccion.docente_id
    ];

    let exclusion = "";

    if (excluirId !== null) {
        valores.push(excluirId);
        exclusion = ` AND h.id <> $${valores.length}`;
    }

    const resultado = await client.query(`
        SELECT
            h.id,
            h.seccion_id,
            s.codigo AS seccion,
            s.aula_id,
            s.docente_id,
            h.hora_inicio,
            h.hora_fin
        FROM horarios h
        INNER JOIN secciones s ON s.id = h.seccion_id
        WHERE h.dia_semana = $1
          AND h.hora_inicio < $3
          AND h.hora_fin > $2
          AND (
              s.id = $4
              OR ($5::BIGINT IS NOT NULL AND s.aula_id = $5)
              OR ($6::BIGINT IS NOT NULL AND s.docente_id = $6)
          )
          ${exclusion}
        LIMIT 1
    `, valores);

    return resultado.rows[0] || null;
};

const registrarHorario = async (req, res) => {
    const { seccion_id, dia_semana, hora_inicio, hora_fin } = req.body;

    const errorValidacion = validarDatos(req.body);

    if (errorValidacion) {
        return res.status(400).json({
            estado: "error",
            mensaje: errorValidacion
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const seccionResultado = await client.query(`
            SELECT id, aula_id, docente_id, estado
            FROM secciones
            WHERE id = $1
            FOR UPDATE
        `, [seccion_id]);

        if (seccionResultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "La sección indicada no existe"
            });
        }

        const seccion = seccionResultado.rows[0];

        if (seccion.estado !== "abierta") {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "Solo se pueden asignar horarios a secciones abiertas"
            });
        }

        const conflicto = await validarCruceHorario(
            client,
            seccion,
            Number(dia_semana),
            hora_inicio,
            hora_fin
        );

        if (conflicto) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                estado: "error",
                mensaje: "Existe un cruce de horario con otra asignación",
                conflicto
            });
        }

        const resultado = await client.query(`
            INSERT INTO horarios (
                seccion_id,
                dia_semana,
                hora_inicio,
                hora_fin
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            seccion_id,
            dia_semana,
            hora_inicio,
            hora_fin
        ]);

        await client.query("COMMIT");

        return res.status(201).json({
            estado: "success",
            mensaje: "Horario registrado correctamente",
            horario: resultado.rows[0]
        });

    } catch (error) {
        if (client) await client.query("ROLLBACK");

        console.error("Error al registrar horario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al registrar el horario"
        });

    } finally {
        if (client) client.release();
    }
};

const actualizarHorario = async (req, res) => {
    const { id } = req.params;
    const { seccion_id, dia_semana, hora_inicio, hora_fin } = req.body;

    const errorValidacion = validarDatos(req.body);

    if (errorValidacion) {
        return res.status(400).json({
            estado: "error",
            mensaje: errorValidacion
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const horarioResultado = await client.query(`
            SELECT id
            FROM horarios
            WHERE id = $1
            FOR UPDATE
        `, [id]);

        if (horarioResultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "Horario no encontrado"
            });
        }

        const seccionResultado = await client.query(`
            SELECT id, aula_id, docente_id, estado
            FROM secciones
            WHERE id = $1
            FOR UPDATE
        `, [seccion_id]);

        if (seccionResultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "La sección indicada no existe"
            });
        }

        const seccion = seccionResultado.rows[0];

        if (seccion.estado !== "abierta") {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "Solo se pueden asignar horarios a secciones abiertas"
            });
        }

        const conflicto = await validarCruceHorario(
            client,
            seccion,
            Number(dia_semana),
            hora_inicio,
            hora_fin,
            id
        );

        if (conflicto) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                estado: "error",
                mensaje: "Existe un cruce de horario con otra asignación",
                conflicto
            });
        }

        const resultado = await client.query(`
            UPDATE horarios
            SET
                seccion_id = $1,
                dia_semana = $2,
                hora_inicio = $3,
                hora_fin = $4
            WHERE id = $5
            RETURNING *
        `, [
            seccion_id,
            dia_semana,
            hora_inicio,
            hora_fin,
            id
        ]);

        await client.query("COMMIT");

        return res.status(200).json({
            estado: "success",
            mensaje: "Horario actualizado correctamente",
            horario: resultado.rows[0]
        });

    } catch (error) {
        if (client) await client.query("ROLLBACK");

        console.error("Error al actualizar horario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al actualizar el horario"
        });

    } finally {
        if (client) client.release();
    }
};

const eliminarHorario = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            DELETE FROM horarios
            WHERE id = $1
            RETURNING *
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Horario no encontrado"
            });
        }

        return res.status(200).json({
            estado: "success",
            mensaje: "Horario eliminado correctamente",
            horario: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al eliminar horario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al eliminar el horario"
        });
    }
};

module.exports = {
    listarHorarios,
    obtenerHorarioPorId,
    registrarHorario,
    actualizarHorario,
    eliminarHorario
};
