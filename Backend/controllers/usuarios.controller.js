
const pool = require("../config/database");
const bcrypt = require("bcrypt");

// ==========================================
// REGISTRAR USUARIOS
// ==========================================

const registrarUsuario = async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            nombres,
            apellidos,
            correo,
            password,
            rol,
            perfil
        } = req.body;

        // 1. Verificar quién está realizando el registro
        const rolSolicitante = req.usuario?.rol;

        if (!["administrador", "secretario"].includes(rolSolicitante)) {
            return res.status(403).json({
                estado: "error",
                mensaje: "No tienes permisos para registrar usuarios"
            });
        }

        // 2. Validar campos generales
        if (!nombres || !apellidos || !correo || !password || !rol) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Todos los campos generales son obligatorios"
            });
        }

        const nombresLimpios = nombres.trim();
        const apellidosLimpios = apellidos.trim();
        const correoLimpio = correo.trim().toLowerCase();
        const rolSolicitado = rol.trim().toLowerCase();

        if (!nombresLimpios || !apellidosLimpios) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Los nombres y apellidos no pueden estar vacíos"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El correo electrónico no tiene un formato válido"
            });
        }

        if (password.length < 12) {
            return res.status(400).json({
                estado: "error",
                mensaje: "La contraseña debe tener al menos 12 caracteres"
            });
        }

        // 3. Definir los roles que puede registrar cada usuario
        const permisosRegistro = {
            administrador: ["secretario", "docente", "estudiante"],
            secretario: ["docente", "estudiante"]
        };

        const rolesPermitidos = permisosRegistro[rolSolicitante];

        if (!rolesPermitidos.includes(rolSolicitado)) {
            return res.status(403).json({
                estado: "error",
                mensaje: "No puedes registrar usuarios con ese rol"
            });
        }

        // 4. Validar los datos específicos del perfil
        if (["docente", "estudiante"].includes(rolSolicitado)) {

            if (!perfil || typeof perfil !== "object") {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "Debes proporcionar los datos del perfil"
                });
            }

            if (!perfil.codigo || !perfil.dni) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El código y DNI son obligatorios"
                });
            }

            if (!/^[0-9]{8}$/.test(String(perfil.dni))) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El DNI debe contener exactamente 8 dígitos"
                });
            }

            if (!String(perfil.codigo).trim()) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El código no puede estar vacío"
                });
            }

            if (
                rolSolicitado === "estudiante" &&
                (
                    !Number.isInteger(Number(perfil.carrera_id)) ||
                    Number(perfil.carrera_id) <= 0
                )
            ) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "Debes proporcionar un ID de carrera válido"
                });
            }
        }

        // 5. Iniciar transacción
        await client.query("BEGIN");

        // 6. Buscar el ID del rol solicitado
        const resultadoRol = await client.query(
            `SELECT id
             FROM public.roles
             WHERE nombre = $1`,
            [rolSolicitado]
        );

        if (resultadoRol.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "El rol solicitado no existe"
            });
        }

        const rolId = resultadoRol.rows[0].id;

        // 7. Comprobar que el correo no esté registrado
        const correoExistente = await client.query(
            `SELECT id
             FROM public.usuarios
             WHERE LOWER(correo) = LOWER($1)`,
            [correoLimpio]
        );

        if (correoExistente.rows.length > 0) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                estado: "error",
                mensaje: "El correo electrónico ya está registrado"
            });
        }

        // 8. Comprobar que la carrera exista y esté activa
        if (rolSolicitado === "estudiante") {
            const carrera = await client.query(
                `SELECT id
                 FROM public.carreras
                 WHERE id = $1 AND activa = TRUE`,
                [Number(perfil.carrera_id)]
            );

            if (carrera.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(400).json({
                    estado: "error",
                    mensaje: "La carrera no existe o está inactiva"
                });
            }
        }

        // 9. Encriptar contraseña con bcrypt
        const passwordHash = await bcrypt.hash(password, 12);

        // 10. Registrar usuario
        const resultadoUsuario = await client.query(
            `INSERT INTO public.usuarios
                (rol_id, nombres, apellidos, correo, password_hash)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, nombres, apellidos, correo`,
            [
                rolId,
                nombresLimpios,
                apellidosLimpios,
                correoLimpio,
                passwordHash
            ]
        );

        const usuario = resultadoUsuario.rows[0];

        // 11. Crear perfil de docente o estudiante
        if (rolSolicitado === "docente") {

            await client.query(
                `INSERT INTO public.docentes
                    (
                        usuario_id,
                        codigo,
                        dni,
                        nombres,
                        apellidos,
                        correo,
                        telefono,
                        especialidad
                    )
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [
                    usuario.id,
                    String(perfil.codigo).trim(),
                    String(perfil.dni),
                    nombresLimpios,
                    apellidosLimpios,
                    correoLimpio,
                    perfil.telefono || null,
                    perfil.especialidad || null
                ]
            );
        }

        if (rolSolicitado === "estudiante") {

            await client.query(
                `INSERT INTO public.estudiantes
                    (
                        usuario_id,
                        carrera_id,
                        codigo,
                        dni,
                        nombres,
                        apellidos,
                        correo,
                        telefono,
                        direccion,
                        fecha_nacimiento
                    )
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                [
                    usuario.id,
                    perfil.carrera_id,
                    String(perfil.codigo).trim(),
                    String(perfil.dni),
                    nombresLimpios,
                    apellidosLimpios,
                    correoLimpio,
                    perfil.telefono || null,
                    perfil.direccion || null,
                    perfil.fecha_nacimiento || null
                ]
            );
        }

        // 12. Confirmar todos los registros
        await client.query("COMMIT");

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Usuario registrado correctamente",
            usuario: {
                id: usuario.id,
                nombres: usuario.nombres,
                apellidos: usuario.apellidos,
                correo: usuario.correo,
                rol: rolSolicitado
            }
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Error al registrar usuario:", error.message);

        // Correo, DNI o código duplicado
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El correo, DNI o código ya se encuentra registrado"
            });
        }

        // Referencia a una carrera u otro registro inexistente
        if (error.code === "23503") {
            return res.status(400).json({
                estado: "error",
                mensaje: "Uno de los registros relacionados no existe"
            });
        }

        return res.status(500).json({
            estado: "error",
            mensaje: "Ocurrió un error al registrar el usuario"
        });

    } finally {
        client.release();
    }
};

module.exports = {
    registrarUsuario
};
