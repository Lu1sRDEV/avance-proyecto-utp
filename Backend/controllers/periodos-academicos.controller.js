
const pool = require("../config/database");

// Validar fechas
function validarFechas(fecha_inicio, fecha_fin) {
    const formatoFecha = /^\d{4}-\d{2}-\d{2}$/;

    if (
        typeof fecha_inicio !== "string" ||
        typeof fecha_fin !== "string" ||
        !formatoFecha.test(fecha_inicio) ||
        !formatoFecha.test(fecha_fin)
    ) {
        return "Las fechas deben tener el formato YYYY-MM-DD.";
    }

    const inicio = new Date(`${fecha_inicio}T00:00:00Z`);
    const fin = new Date(`${fecha_fin}T00:00:00Z`);

    if (
        Number.isNaN(inicio.getTime()) ||
        Number.isNaN(fin.getTime()) ||
        inicio.toISOString().slice(0, 10) !== fecha_inicio ||
        fin.toISOString().slice(0, 10) !== fecha_fin
    ) {
        return "Las fechas ingresadas no son válidas.";
    }

    if (fin < inicio) {
        return "La fecha de fin no puede ser anterior a la fecha de inicio.";
    }

    return null;
}

const estadosPermitidos = ["planificado", "activo", "cerrado"];

// GET: Listar períodos académicos
const listarPeriodos = async (req, res) => {
    try {
        const { buscar, estado } = req.query;

        if (estado && !estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El estado indicado no es válido."
            });
        }

        let consulta = `
            SELECT *
            FROM periodos_academicos
            WHERE 1=1
        `;

        const valores = [];

        if (buscar) {
            valores.push(`%${buscar}%`);
            consulta += `
                AND (
                    codigo ILIKE $${valores.length}
                    OR nombre ILIKE $${valores.length}
                )
            `;
        }

        if (estado) {
            valores.push(estado);
            consulta += ` AND estado = $${valores.length}`;
        }

        consulta += " ORDER BY fecha_inicio DESC, id DESC";

        const resultado = await pool.query(consulta, valores);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rowCount,
            periodos: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar períodos:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al consultar los períodos académicos."
        });
    }
};

// GET: Obtener período por ID
const obtenerPeriodoPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del período no es válido."
            });
        }

        const resultado = await pool.query(
            "SELECT * FROM periodos_academicos WHERE id = $1",
            [id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "El período académico no existe."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            periodo: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al obtener período:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al consultar el período académico."
        });
    }
};

// POST: Registrar período académico
const registrarPeriodo = async (req, res) => {
    try {
        const {
            codigo,
            nombre,
            fecha_inicio,
            fecha_fin
        } = req.body;

        if (
            typeof codigo !== "string" ||
            !codigo.trim() ||
            codigo.trim().length > 20
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El código es obligatorio y no debe superar 20 caracteres."
            });
        }

        if (
            typeof nombre !== "string" ||
            !nombre.trim() ||
            nombre.trim().length > 100
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El nombre es obligatorio y no debe superar 100 caracteres."
            });
        }

        const errorFechas = validarFechas(fecha_inicio, fecha_fin);

        if (errorFechas) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorFechas
            });
        }

        const resultado = await pool.query(
            `INSERT INTO periodos_academicos
                (codigo, nombre, fecha_inicio, fecha_fin)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                codigo.trim(),
                nombre.trim(),
                fecha_inicio,
                fecha_fin
            ]
        );

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Período académico registrado correctamente.",
            periodo: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al registrar período:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "Ya existe un período académico con ese código."
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al registrar el período académico."
        });
    }
};

// PUT: Actualizar período académico
const actualizarPeriodo = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del período no es válido."
            });
        }

        const {
            codigo,
            nombre,
            fecha_inicio,
            fecha_fin
        } = req.body;

        if (
            typeof codigo !== "string" ||
            !codigo.trim() ||
            codigo.trim().length > 20 ||
            typeof nombre !== "string" ||
            !nombre.trim() ||
            nombre.trim().length > 100
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El código y el nombre son obligatorios y deben respetar sus longitudes máximas."
            });
        }

        const errorFechas = validarFechas(fecha_inicio, fecha_fin);

        if (errorFechas) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorFechas
            });
        }

        const resultado = await pool.query(
            `UPDATE periodos_academicos
             SET codigo = $1,
                 nombre = $2,
                 fecha_inicio = $3,
                 fecha_fin = $4
             WHERE id = $5
             RETURNING *`,
            [
                codigo.trim(),
                nombre.trim(),
                fecha_inicio,
                fecha_fin,
                id
            ]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "El período académico no existe."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Período académico actualizado correctamente.",
            periodo: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al actualizar período:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "Ya existe otro período con ese código."
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al actualizar el período académico."
        });
    }
};

// PATCH: Cambiar estado del período
const cambiarEstadoPeriodo = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del período no es válido."
            });
        }

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Estado inválido. Use planificado, activo o cerrado."
            });
        }

        const resultado = await pool.query(
            `UPDATE periodos_academicos
             SET estado = $1
             WHERE id = $2
             RETURNING *`,
            [estado, id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "El período académico no existe."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Estado del período actualizado correctamente.",
            periodo: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado:", error);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error al cambiar el estado del período académico."
        });
    }
};

module.exports = {
    listarPeriodos,
    obtenerPeriodoPorId,
    registrarPeriodo,
    actualizarPeriodo,
    cambiarEstadoPeriodo
};
