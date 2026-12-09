
const pool = require("../config/database");

// ==========================================
// LISTAR CARRERAS
// ==========================================

const listarCarreras = async (req, res) => {
    try {
        let consulta;
        let parametros = [];

        // El administrador puede ver todas las carreras.
        // Los demás usuarios solamente ven las activas.
        if (req.usuario.rol === "administrador") {
            consulta = `
                SELECT
                    id,
                    codigo,
                    nombre,
                    descripcion,
                    duracion_ciclos,
                    activa,
                    creado_en
                FROM public.carreras
                ORDER BY nombre ASC
            `;
        } else {
            consulta = `
                SELECT
                    id,
                    codigo,
                    nombre,
                    descripcion,
                    duracion_ciclos,
                    activa,
                    creado_en
                FROM public.carreras
                WHERE activa = TRUE
                ORDER BY nombre ASC
            `;
        }

        const resultado = await pool.query(consulta, parametros);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rows.length,
            carreras: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar carreras:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "No se pudieron obtener las carreras"
        });
    }
};

// ==========================================
// REGISTRAR CARRERA
// ==========================================

const registrarCarrera = async (req, res) => {
    try {
        const {
            codigo,
            nombre,
            descripcion,
            duracion_ciclos
        } = req.body;

        // Validar campos obligatorios
        if (
            !codigo ||
            !nombre ||
            duracion_ciclos === undefined ||
            duracion_ciclos === null
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Código, nombre y duración son obligatorios"
            });
        }

        const codigoLimpio = String(codigo).trim().toUpperCase();
        const nombreLimpio = String(nombre).trim();
        const duracion = Number(duracion_ciclos);

        if (!codigoLimpio || !nombreLimpio) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El código y nombre no pueden estar vacíos"
            });
        }

        if (
            !Number.isInteger(duracion) ||
            duracion <= 0 ||
            duracion > 32767
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "La duración debe ser un número entero positivo válido"
            });
        }

        const resultado = await pool.query(
            `INSERT INTO public.carreras
                (codigo, nombre, descripcion, duracion_ciclos)
             VALUES ($1, $2, $3, $4)
             RETURNING
                id,
                codigo,
                nombre,
                descripcion,
                duracion_ciclos,
                activa`,
            [
                codigoLimpio,
                nombreLimpio,
                descripcion?.trim() || null,
                duracion
            ]
        );

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Carrera registrada correctamente",
            carrera: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al registrar carrera:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El código de la carrera ya está registrado"
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "No se pudo registrar la carrera"
        });
    }
};

// ==========================================
// ACTUALIZAR CARRERA
// ==========================================

const actualizarCarrera = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            codigo,
            nombre,
            descripcion,
            duracion_ciclos
        } = req.body;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de la carrera no es válido"
            });
        }

        if (
            !codigo ||
            !nombre ||
            duracion_ciclos === undefined ||
            duracion_ciclos === null
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Código, nombre y duración son obligatorios"
            });
        }

        const codigoLimpio = String(codigo).trim().toUpperCase();
        const nombreLimpio = String(nombre).trim();
        const duracion = Number(duracion_ciclos);

        if (!codigoLimpio || !nombreLimpio) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El código y nombre no pueden estar vacíos"
            });
        }

        if (
            !Number.isInteger(duracion) ||
            duracion <= 0 ||
            duracion > 32767
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "La duración debe ser un número entero positivo válido"
            });
        }

        const resultado = await pool.query(
            `UPDATE public.carreras
             SET
                codigo = $1,
                nombre = $2,
                descripcion = $3,
                duracion_ciclos = $4
             WHERE id = $5
             RETURNING
                id,
                codigo,
                nombre,
                descripcion,
                duracion_ciclos,
                activa`,
            [
                codigoLimpio,
                nombreLimpio,
                descripcion?.trim() || null,
                duracion,
                id
            ]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "No se encontró la carrera"
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Carrera actualizada correctamente",
            carrera: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al actualizar carrera:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El código de carrera ya está registrado"
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "No se pudo actualizar la carrera"
        });
    }
};

// ==========================================
// ACTIVAR O DESACTIVAR CARRERA
// ==========================================

const cambiarEstadoCarrera = async (req, res) => {
    try {
        const { id } = req.params;
        const { activa } = req.body;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de la carrera no es válido"
            });
        }

        if (typeof activa !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo activa debe ser true o false"
            });
        }

        const resultado = await pool.query(
            `UPDATE public.carreras
             SET activa = $1
             WHERE id = $2
             RETURNING id, codigo, nombre, activa`,
            [activa, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "No se encontró la carrera"
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: activa
                ? "Carrera activada correctamente"
                : "Carrera desactivada correctamente",
            carrera: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "No se pudo cambiar el estado de la carrera"
        });
    }
};

module.exports = {
    listarCarreras,
    registrarCarrera,
    actualizarCarrera,
    cambiarEstadoCarrera
};
