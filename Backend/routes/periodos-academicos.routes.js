
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarPeriodos,
    obtenerPeriodoPorId,
    registrarPeriodo,
    actualizarPeriodo,
    cambiarEstadoPeriodo
} = require("../controllers/periodos-academicos.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);

// Consultas: todos los roles autenticados
router.get("/", listarPeriodos);
router.get("/:id", obtenerPeriodoPorId);

// Administración: solo administrador
router.post(
    "/",
    permitirRoles("administrador"),
    registrarPeriodo
);

router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarPeriodo
);

router.patch(
    "/:id/estado",
    permitirRoles("administrador"),
    cambiarEstadoPeriodo
);

module.exports = router;
