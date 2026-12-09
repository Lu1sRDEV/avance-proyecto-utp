
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarMatriculas,
    obtenerMatriculaPorId,
    registrarMatricula,
    agregarDetalleMatricula,
    cambiarEstadoMatricula,
    cambiarEstadoDetalle
} = require("../controllers/matriculas.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);

// Consultas: todos los usuarios autenticados
router.get("/", listarMatriculas);
router.get("/:id", obtenerMatriculaPorId);

// Administración: administrador y secretario
router.post(
    "/",
    permitirRoles("administrador", "secretario"),
    registrarMatricula
);

router.post(
    "/:id/detalles",
    permitirRoles("administrador", "secretario"),
    agregarDetalleMatricula
);

router.patch(
    "/:id/estado",
    permitirRoles("administrador", "secretario"),
    cambiarEstadoMatricula
);

router.patch(
    "/:id/detalles/:detalleId/estado",
    permitirRoles("administrador", "secretario"),
    cambiarEstadoDetalle
);

module.exports = router;
