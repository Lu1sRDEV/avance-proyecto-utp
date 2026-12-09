
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const { registrarUsuario } = require("../controllers/usuarios.controller");
const {
    listarUsuarios,
    obtenerUsuarioPorId,
    actualizarUsuario,
    cambiarEstadoUsuario
} = require("../controllers/usuarios.consulta.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);

// Listar usuarios
router.get(
    "/",
    permitirRoles("administrador", "secretario"),
    listarUsuarios
);
router.get(
    "/:id",
    permitirRoles("administrador", "secretario"),
    obtenerUsuarioPorId
);

// Actualizar usuario
router.put(
    "/:id",
    permitirRoles("administrador", "secretario"),
    actualizarUsuario
);

// Activar o desactivar usuario
router.patch(
    "/:id/estado",
    permitirRoles("administrador", "secretario"),
    cambiarEstadoUsuario
);
// Registrar usuarios
router.post(
    "/",
    permitirRoles("administrador", "secretario"),
    registrarUsuario
);

module.exports = router;
