
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarPlanes,
    obtenerPlanPorId,
    registrarPlan,
    actualizarPlan,
    cambiarEstadoPlan,
    listarCursosPlan,
    agregarCursoPlan,
    actualizarCursoPlan,
    retirarCursoPlan
} = require("../controllers/planes-estudio.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);


// CONSULTAS


// Listar planes
router.get(
    "/",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    listarPlanes
);

// Consultar cursos de un plan
router.get(
    "/:id/cursos",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    listarCursosPlan
);

// Consultar plan por ID
router.get(
    "/:id",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    obtenerPlanPorId
);


// GESTIÓN DE PLANES


// Registrar plan
router.post(
    "/",
    permitirRoles("administrador"),
    registrarPlan
);

// Actualizar plan
router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarPlan
);

// Activar o desactivar plan
router.patch(
    "/:id/estado",
    permitirRoles("administrador"),
    cambiarEstadoPlan
);


// GESTIÓN DE CURSOS DEL PLAN


// Agregar curso al plan
router.post(
    "/:id/cursos",
    permitirRoles("administrador"),
    agregarCursoPlan
);

// Modificar curso dentro del plan
router.put(
    "/:id/cursos/:detalleId",
    permitirRoles("administrador"),
    actualizarCursoPlan
);

// Retirar curso del plan
router.delete(
    "/:id/cursos/:detalleId",
    permitirRoles("administrador"),
    retirarCursoPlan
);

module.exports = router;
