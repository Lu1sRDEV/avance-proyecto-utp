
const permitirRoles = (...rolesPermitidos) => {

    return (req, res, next) => {

        // Verificar que exista un usuario autenticado
        if (!req.usuario) {
            return res.status(401).json({
                estado: "error",
                mensaje: "Debes iniciar sesión para acceder"
            });
        }

        // Comprobar si el rol está autorizado
        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                estado: "error",
                mensaje: "No tienes permisos para realizar esta operación"
            });
        }

        // El usuario tiene autorización
        next();
    };
};

module.exports = {
    permitirRoles
};
