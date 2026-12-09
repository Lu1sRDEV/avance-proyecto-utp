
const pool = require("../config/database");

// Listar usuarios según el rol del usuario autenticado

const listarUsuarios = async (req, res) => {
    try {
        const { rol, activo, buscar } = req.query;

        let consulta = `
            SELECT
                u.id,
                u.nombres,
                u.apellidos,
                u.correo,
                u.activo,
                u.ultimo_acceso,
                u.creado_en,
                r.nombre AS rol,

                -- Datos del perfil académico del estudiante
                e.id AS estudiante_id,
                e.codigo AS estudiante_codigo,
                e.dni AS estudiante_dni,
                e.estado AS estudiante_estado,
                e.carrera_id AS estudiante_carrera_id

            FROM public.usuarios u
            INNER JOIN public.roles r ON r.id = u.rol_id
            LEFT JOIN public.estudiantes e ON e.usuario_id = u.id
            WHERE 1 = 1
        `;

        const parametros = [];
        let numeroParametro = 1;

        // El administrador puede consultar todos los roles.
        // El secretario solo puede consultar docentes y estudiantes.
        if (req.usuario.rol === "secretario") {
            consulta += ` AND r.nombre IN ('docente', 'estudiante')`;
        }

        // Filtrar por rol
        if (rol) {
            consulta += ` AND r.nombre = $${numeroParametro}`;
            parametros.push(rol);
            numeroParametro++;
        }

        // Filtrar por estado activo/inactivo
        if (activo !== undefined) {
            if (!["true", "false"].includes(activo)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El filtro activo debe ser true o false."
                });
            }

            consulta += ` AND u.activo = $${numeroParametro}`;
            parametros.push(activo === "true");
            numeroParametro++;
        }

        // Buscar por nombres, apellidos o correo
        if (buscar) {
            consulta += `
                AND (
                    u.nombres ILIKE $${numeroParametro}
                    OR u.apellidos ILIKE $${numeroParametro}
                    OR u.correo ILIKE $${numeroParametro}
                )
            `;

            parametros.push(`%${buscar}%`);
            numeroParametro++;
        }

        consulta += ` ORDER BY u.id ASC`;

        const resultado = await pool.query(consulta, parametros);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rowCount,
            usuarios: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar usuarios:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar los usuarios."
        });
    }
};



const obtenerUsuarioPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        const consulta = `
            SELECT
                u.id,
                u.nombres,
                u.apellidos,
                u.correo,
                u.activo,
                u.ultimo_acceso,
                u.creado_en,
                r.nombre AS rol
            FROM public.usuarios u
            INNER JOIN public.roles r ON r.id = u.rol_id
            WHERE u.id = $1
        `;

        const resultado = await pool.query(consulta, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Usuario no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            usuario: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al consultar usuario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar el usuario."
        });
    }
};


const actualizarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombres, apellidos, correo } = req.body;

        // Validar ID
        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        // Validar campos obligatorios
        if (!nombres?.trim() || !apellidos?.trim() || !correo?.trim()) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Nombres, apellidos y correo son obligatorios."
            });
        }

        // Validar formato de correo
        const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!formatoCorreo.test(correo.trim())) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El correo electrónico no tiene un formato válido."
            });
        }

        // Buscar usuario y validar permisos
        const usuario = await pool.query(`
            SELECT u.id, r.nombre AS rol
            FROM public.usuarios u
            INNER JOIN public.roles r ON r.id = u.rol_id
            WHERE u.id = $1
        `, [id]);

        if (usuario.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Usuario no encontrado."
            });
        }

        const rolObjetivo = usuario.rows[0].rol;

        if (
            req.usuario.rol === "secretario" &&
            !["docente", "estudiante"].includes(rolObjetivo)
        ) {
            return res.status(403).json({
                estado: "error",
                mensaje: "No tienes permiso para actualizar este usuario."
            });
        }

        // Actualizar datos
        const resultado = await pool.query(`
            UPDATE public.usuarios
            SET
                nombres = $1,
                apellidos = $2,
                correo = $3,
                actualizado_en = NOW()
            WHERE id = $4
            RETURNING
                id,
                nombres,
                apellidos,
                correo,
                activo,
                creado_en,
                actualizado_en
        `, [
            nombres.trim(),
            apellidos.trim(),
            correo.trim().toLowerCase(),
            id
        ]);

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Usuario actualizado correctamente.",
            usuario: {
                ...resultado.rows[0],
                rol: rolObjetivo
            }
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El correo electrónico ya está registrado."
            });
        }

        console.error("Error al actualizar usuario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al actualizar el usuario."
        });
    }
};



const cambiarEstadoUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { activo } = req.body;

        // Validar ID
        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID debe ser un número válido."
            });
        }

        // Validar que activo sea booleano
        if (typeof activo !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo activo debe ser true o false."
            });
        }

        // Evitar que el usuario desactive su propia cuenta
        if (String(req.usuario.id) === String(id) && activo === false) {
            return res.status(403).json({
                estado: "error",
                mensaje: "No puedes desactivar tu propia cuenta."
            });
        }

        // Consultar usuario y su rol
        const usuario = await pool.query(`
            SELECT u.id, u.activo, r.nombre AS rol
            FROM public.usuarios u
            INNER JOIN public.roles r ON r.id = u.rol_id
            WHERE u.id = $1
        `, [id]);

        if (usuario.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Usuario no encontrado."
            });
        }

        const rolObjetivo = usuario.rows[0].rol;

        // Validar permisos del secretario
        if (
            req.usuario.rol === "secretario" &&
            !["docente", "estudiante"].includes(rolObjetivo)
        ) {
            return res.status(403).json({
                estado: "error",
                mensaje: "No tienes permiso para modificar el estado de este usuario."
            });
        }

        // Actualizar estado
        const resultado = await pool.query(`
            UPDATE public.usuarios
            SET activo = $1,
                actualizado_en = NOW()
            WHERE id = $2
            RETURNING id, nombres, apellidos, correo, activo
        `, [activo, id]);

        return res.status(200).json({
            estado: "correcto",
            mensaje: activo
                ? "Usuario activado correctamente."
                : "Usuario desactivado correctamente.",
            usuario: {
                ...resultado.rows[0],
                rol: rolObjetivo
            }
        });

    } catch (error) {
        console.error("Error al cambiar estado del usuario:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al cambiar el estado del usuario."
        });
    }
};



module.exports = {
    listarUsuarios,
    obtenerUsuarioPorId,
    actualizarUsuario,
    cambiarEstadoUsuario
};