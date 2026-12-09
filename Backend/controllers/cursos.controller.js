
const pool = require("../config/database");

const MAX_SMALLINT = 32767;

// Validar datos de un curso
const validarDatosCurso = (datos) => {
    const { codigo, nombre, creditos, horas_teoricas, horas_practicas } = datos;

    if (
        typeof codigo !== "string" ||
        !codigo.trim() ||
        codigo.trim().length > 20
    ) {
        return "El código es obligatorio y no debe superar 20 caracteres.";
    }

    if (
        typeof nombre !== "string" ||
        !nombre.trim() ||
        nombre.trim().length > 150
    ) {
        return "El nombre es obligatorio y no debe superar 150 caracteres.";
    }

    const camposNumericos = [
        { nombre: "créditos", valor: creditos },
        { nombre: "horas teóricas", valor: horas_teoricas },
        { nombre: "horas prácticas", valor: horas_practicas }
    ];

    for (const campo of camposNumericos) {
        if (
            !Number.isInteger(campo.valor) ||
            campo.valor < 0 ||
            campo.valor > MAX_SMALLINT
        ) {
            return `Las ${campo.nombre} deben ser un número entero entre 0 y ${MAX_SMALLINT}.`;
        }
    }

    if (
        datos.descripcion !== undefined &&
        datos.descripcion !== null &&
        typeof datos.descripcion !== "string"
    ) {
        return "La descripción debe ser un texto válido.";
    }

    return null;
};


// LISTAR CURSOS
const listarCursos = async (req, res) => {
    try {
        const { buscar, activo } = req.query;

        let consulta = `
            SELECT
                id,
                codigo,
                nombre,
                descripcion,
                creditos,
                horas_teoricas,
                horas_practicas,
                activo,
                creado_en
            FROM public.cursos
            WHERE 1 = 1
        `;

        const parametros = [];
        let numeroParametro = 1;

        // Los usuarios que no son administradores
        // solamente pueden consultar cursos activos.
        if (req.usuario.rol !== "administrador") {
            consulta += " AND activo = TRUE";
        }

        // Filtrar por estado
        if (activo !== undefined) {
            if (!["true", "false"].includes(activo)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El filtro activo debe ser true o false."
                });
            }

            if (
                req.usuario.rol !== "administrador" &&
                activo === "false"
            ) {
                return res.status(403).json({
                    estado: "error",
                    mensaje: "No tienes permiso para consultar cursos inactivos."
                });
            }

            consulta += ` AND activo = $${numeroParametro}`;
            parametros.push(activo === "true");
            numeroParametro++;
        }

        // Buscar por código o nombre
        if (buscar) {
            consulta += `
                AND (
                    codigo ILIKE $${numeroParametro}
                    OR nombre ILIKE $${numeroParametro}
                    OR descripcion ILIKE $${numeroParametro}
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
            cursos: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar cursos:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar los cursos."
        });
    }
};


// CONSULTAR CURSO POR ID
const obtenerCursoPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        let consulta = `
            SELECT
                id,
                codigo,
                nombre,
                descripcion,
                creditos,
                horas_teoricas,
                horas_practicas,
                activo,
                creado_en
            FROM public.cursos
            WHERE id = $1
        `;

        if (req.usuario.rol !== "administrador") {
            consulta += " AND activo = TRUE";
        }

        const resultado = await pool.query(consulta, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Curso no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            curso: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al consultar curso:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar el curso."
        });
    }
};


// REGISTRAR CURSO
const registrarCurso = async (req, res) => {
    try {
        const {
            codigo,
            nombre,
            descripcion,
            creditos,
            horas_teoricas,
            horas_practicas
        } = req.body;

        const errorValidacion = validarDatosCurso(req.body);

        if (errorValidacion) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorValidacion
            });
        }

        const resultado = await pool.query(`
            INSERT INTO public.cursos (
                codigo,
                nombre,
                descripcion,
                creditos,
                horas_teoricas,
                horas_practicas
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING
                id,
                codigo,
                nombre,
                descripcion,
                creditos,
                horas_teoricas,
                horas_practicas,
                activo,
                creado_en
        `, [
            codigo.trim(),
            nombre.trim(),
            descripcion?.trim() || null,
            creditos,
            horas_teoricas,
            horas_practicas
        ]);

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Curso registrado correctamente.",
            curso: resultado.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El código del curso ya está registrado."
            });
        }

        console.error("Error al registrar curso:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al registrar el curso."
        });
    }
};


// ACTUALIZAR CURSO
const actualizarCurso = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        const {
            codigo,
            nombre,
            descripcion,
            creditos,
            horas_teoricas,
            horas_practicas
        } = req.body;

        const errorValidacion = validarDatosCurso(req.body);

        if (errorValidacion) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorValidacion
            });
        }

        const resultado = await pool.query(`
            UPDATE public.cursos
            SET
                codigo = $1,
                nombre = $2,
                descripcion = $3,
                creditos = $4,
                horas_teoricas = $5,
                horas_practicas = $6
            WHERE id = $7
            RETURNING
                id,
                codigo,
                nombre,
                descripcion,
                creditos,
                horas_teoricas,
                horas_practicas,
                activo,
                creado_en
        `, [
            codigo.trim(),
            nombre.trim(),
            descripcion?.trim() || null,
            creditos,
            horas_teoricas,
            horas_practicas,
            id
        ]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Curso no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Curso actualizado correctamente.",
            curso: resultado.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El código del curso ya está registrado."
            });
        }

        console.error("Error al actualizar curso:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al actualizar el curso."
        });
    }
};


// ACTIVAR O DESACTIVAR CURSO
const cambiarEstadoCurso = async (req, res) => {
    try {
        const { id } = req.params;
        const { activo } = req.body;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        if (typeof activo !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo activo debe ser true o false."
            });
        }

        const resultado = await pool.query(`
            UPDATE public.cursos
            SET activo = $1
            WHERE id = $2
            RETURNING
                id,
                codigo,
                nombre,
                descripcion,
                creditos,
                horas_teoricas,
                horas_practicas,
                activo,
                creado_en
        `, [activo, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Curso no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: activo
                ? "Curso activado correctamente."
                : "Curso desactivado correctamente.",
            curso: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado del curso:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al cambiar el estado del curso."
        });
    }
};


module.exports = {
    listarCursos,
    obtenerCursoPorId,
    registrarCurso,
    actualizarCurso,
    cambiarEstadoCurso
};
