
const pool = require("../config/database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// ==========================================
// INICIAR SESION
// ==========================================

const iniciarSesion = async (req, res) => {
    try {
        const { correo, password } = req.body;

        // 1. Validar los datos recibidos
        if (!correo || !password) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El correo y la contraseña son obligatorios"
            });
        }

        // 2. Buscar usuario y su rol en PostgreSQL
        const resultado = await pool.query(
            `SELECT
                u.id,
                u.nombres,
                u.apellidos,
                u.correo,
                u.password_hash,
                u.activo,
                r.nombre AS rol
            FROM public.usuarios u
            INNER JOIN public.roles r ON r.id = u.rol_id
            WHERE LOWER(u.correo) = LOWER($1)
            LIMIT 1`,
            [correo.trim()]
        );

        // 3. Verificar que el usuario exista
        if (resultado.rows.length === 0) {
            return res.status(401).json({
                estado: "error",
                mensaje: "Correo o contraseña incorrectos"
            });
        }

        const usuario = resultado.rows[0];

        // 4. Comprobar si la cuenta está activa
        if (!usuario.activo) {
            return res.status(403).json({
                estado: "error",
                mensaje: "Tu cuenta se encuentra desactivada"
            });
        }

        // 5. Comparar contraseña con el hash almacenado
        const passwordValida = await bcrypt.compare(
            password,
            usuario.password_hash
        );

        if (!passwordValida) {
            return res.status(401).json({
                estado: "error",
                mensaje: "Correo o contraseña incorrectos"
            });
        }

        // 6. Verificar que exista el secreto JWT
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET no está configurado");
        }

        // 7. Generar token JWT
        const token = jwt.sign(
            {
                correo: usuario.correo,
                rol: usuario.rol
            },
            process.env.JWT_SECRET,
            {
                subject: String(usuario.id),
                expiresIn: process.env.JWT_EXPIRES_IN || "8h"
            }
        );

        // 8. Actualizar último acceso
        await pool.query(
            `UPDATE public.usuarios
             SET ultimo_acceso = NOW()
             WHERE id = $1`,
            [usuario.id]
        );

        // 9. Responder al frontend
        return res.status(200).json({
            estado: "correcto",
            mensaje: "Inicio de sesión exitoso",
            token,
            usuario: {
                id: usuario.id,
                nombres: usuario.nombres,
                apellidos: usuario.apellidos,
                correo: usuario.correo,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error("Error al iniciar sesión:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Ocurrió un error al iniciar sesión"
        });
    }
};

module.exports = {
    iniciarSesion
};
