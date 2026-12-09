
const express = require("express");
const router = express.Router();

const {
    verificarToken
} = require("../middlewares/auth.middleware");

const {
    permitirRoles
} = require("../middlewares/roles.middleware");

const {
    listarCarreras,
    registrarCarrera,
    actualizarCarrera,
    cambiarEstadoCarrera
} = require("../controllers/carreras.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);

// Consultar carreras: todos los usuarios autenticados
router.get(
    "/",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    listarCarreras
);

// Registrar carrera: solo administrador
router.post(
    "/",
    permitirRoles("administrador"),
    registrarCarrera
);

// Actualizar carrera: solo administrador
router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarCarrera
);

// Activar o desactivar carrera: solo administrador
router.patch(
    "/:id/estado",
    permitirRoles("administrador"),
    cambiarEstadoCarrera
);

module.exports = router;
