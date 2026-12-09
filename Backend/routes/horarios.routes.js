
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarHorarios,
    obtenerHorarioPorId,
    registrarHorario,
    actualizarHorario,
    eliminarHorario
} = require("../controllers/horarios.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);

// Consultas: todos los roles autenticados
router.get("/", listarHorarios);
router.get("/:id", obtenerHorarioPorId);

// Administración: solo administrador
router.post(
    "/",
    permitirRoles("administrador"),
    registrarHorario
);

router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarHorario
);

router.delete(
    "/:id",
    permitirRoles("administrador"),
    eliminarHorario
);

module.exports = router;
