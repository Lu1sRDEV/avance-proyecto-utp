
const pool = require("../config/database");

const TIPOS_AULA = ["teorica", "laboratorio", "taller", "otro"];

// LISTAR AULAS
const listarAulas = async (req, res) => {
    try {
        const { tipo, activa, buscar } = req.query;

        let consulta = `
            SELECT id, codigo, nombre, capacidad,
                   ubicacion, tipo, activa
            FROM public.aulas
            WHERE 1 = 1
        `;

        const parametros = [];
        let numeroParametro = 1;

        // Los usuarios no administradores solo ven aulas activas
        if (req.usuario.rol !== "administrador") {
            consulta += " AND activa = TRUE";
        }

        if (tipo) {
            if (!TIPOS_AULA.includes(tipo)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "Tipo de aula no válido."
                });
            }

            consulta += ` AND tipo = $${numeroParametro}`;
            parametros.push(tipo);
            numeroParametro++;
        }

        if (activa !== undefined) {
            if (!["true", "false"].includes(activa)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El filtro activa debe ser true o false."
                });
            }

            if (
                req.usuario.rol !== "administrador" &&
                activa === "false"
            ) {
                return res.status(403).json({
                    estado: "error",
                    mensaje: "No tienes permiso para consultar aulas inactivas."
                });
            }

            consulta += ` AND activa = $${numeroParametro}`;
            parametros.push(activa === "true");
            numeroParametro++;
        }

        if (buscar) {
            consulta += `
                AND (
                    codigo ILIKE $${numeroParametro}
                    OR nombre ILIKE $${numeroParametro}
                    OR ubicacion ILIKE $${numeroParametro}
                )
            `;

            parametros.push(`%${buscar}%`);
            numeroParametro++;
        }

        consulta += " ORDER BY id ASC";

        const resultado = await pool.query(consulta, parametros);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rowCount,
            aulas: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar aulas:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar las aulas."
        });
    }
};


// CONSULTAR AULA POR ID
const obtenerAulaPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        let consulta = `
            SELECT id, codigo, nombre, capacidad,
                   ubicacion, tipo, activa
            FROM public.aulas
            WHERE id = $1
        `;

        if (req.usuario.rol !== "administrador") {
            consulta += " AND activa = TRUE";
        }

        const resultado = await pool.query(consulta, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Aula no encontrada."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            aula: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al consultar aula:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar el aula."
        });
    }
};


// VALIDAR DATOS DEL AULA
const validarDatosAula = (datos) => {
    const { codigo, nombre, capacidad, tipo } = datos;

    if (
        typeof codigo !== "string" ||
        !codigo.trim() ||
        codigo.trim().length > 30
    ) {
        return "El código es obligatorio y no debe superar 30 caracteres.";
    }

    if (
        typeof nombre !== "string" ||
        !nombre.trim() ||
        nombre.trim().length > 100
    ) {
        return "El nombre es obligatorio y no debe superar 100 caracteres.";
    }

    if (
        capacidad === undefined ||
        !Number.isInteger(capacidad) ||
        capacidad <= 0
    ) {
        return "La capacidad debe ser un número entero mayor que cero.";
    }

    if (!TIPOS_AULA.includes(tipo)) {
        return "El tipo debe ser teorica, laboratorio, taller u otro.";
    }

    if (
        datos.ubicacion !== undefined &&
        datos.ubicacion !== null &&
        (typeof datos.ubicacion !== "string" ||
         datos.ubicacion.length > 150)
    ) {
        return "La ubicación no debe superar 150 caracteres.";
    }

    return null;
};


// REGISTRAR AULA
const registrarAula = async (req, res) => {
    try {
        const { codigo, nombre, capacidad, ubicacion, tipo } = req.body;

        const errorValidacion = validarDatosAula(req.body);

        if (errorValidacion) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorValidacion
            });
        }

        const resultado = await pool.query(`
            INSERT INTO public.aulas
                (codigo, nombre, capacidad, ubicacion, tipo)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, codigo, nombre, capacidad,
                      ubicacion, tipo, activa
        `, [
            codigo.trim(),
            nombre.trim(),
            capacidad,
            ubicacion?.trim() || null,
            tipo
        ]);

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Aula registrada correctamente.",
            aula: resultado.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El código del aula ya está registrado."
            });
        }

        console.error("Error al registrar aula:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al registrar el aula."
        });
    }
};


// ACTUALIZAR AULA
const actualizarAula = async (req, res) => {
    try {
        const { id } = req.params;
        const { codigo, nombre, capacidad, ubicacion, tipo } = req.body;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        const errorValidacion = validarDatosAula(req.body);

        if (errorValidacion) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorValidacion
            });
        }

        const resultado = await pool.query(`
            UPDATE public.aulas
            SET codigo = $1,
                nombre = $2,
                capacidad = $3,
                ubicacion = $4,
                tipo = $5
            WHERE id = $6
            RETURNING id, codigo, nombre, capacidad,
                      ubicacion, tipo, activa
        `, [
            codigo.trim(),
            nombre.trim(),
            capacidad,
            ubicacion?.trim() || null,
            tipo,
            id
        ]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Aula no encontrada."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Aula actualizada correctamente.",
            aula: resultado.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El código del aula ya está registrado."
            });
        }

        console.error("Error al actualizar aula:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al actualizar el aula."
        });
    }
};


// ACTIVAR O DESACTIVAR AULA
const cambiarEstadoAula = async (req, res) => {
    try {
        const { id } = req.params;
        const { activa } = req.body;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        if (typeof activa !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo activa debe ser true o false."
            });
        }

        const resultado = await pool.query(`
            UPDATE public.aulas
            SET activa = $1
            WHERE id = $2
            RETURNING id, codigo, nombre, capacidad,
                      ubicacion, tipo, activa
        `, [activa, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Aula no encontrada."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: activa
                ? "Aula activada correctamente."
                : "Aula desactivada correctamente.",
            aula: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado del aula:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al cambiar el estado del aula."
        });
    }
};


module.exports = {
    listarAulas,
    obtenerAulaPorId,
    registrarAula,
    actualizarAula,
    cambiarEstadoAula
};
