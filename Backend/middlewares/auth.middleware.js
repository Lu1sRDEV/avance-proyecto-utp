
const jwt = require("jsonwebtoken");

const verificarToken = (req, res, next) => {
    try {
        // Obtener el encabezado Authorization
        const authHeader = req.headers.authorization;

        // Comprobar que exista el encabezado Bearer
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                estado: "error",
                mensaje: "No se proporcionó un token de autenticación"
            });
        }

        // Extraer el token
        const token = authHeader.split(" ")[1];

        // Verificar el token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Guardar los datos del usuario en la petición
        req.usuario = {
            id: decoded.sub,
            correo: decoded.correo,
            rol: decoded.rol
        };

        // Permitir continuar
        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                estado: "error",
                mensaje: "El token ha expirado. Inicia sesión nuevamente"
            });
        }

        return res.status(401).json({
            estado: "error",
            mensaje: "Token inválido o no autorizado"
        });
    }
};

module.exports = {
    verificarToken
};
