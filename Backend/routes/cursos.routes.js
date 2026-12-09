
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarCursos,
    obtenerCursoPorId,
    registrarCurso,
    actualizarCurso,
    cambiarEstadoCurso
} = require("../controllers/cursos.controller");

// Todas las rutas requieren autenticación
router.use(verificarToken);

// Consultar cursos
router.get(
    "/",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    listarCursos
);

// Consultar curso por ID
router.get(
    "/:id",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    obtenerCursoPorId
);

// Registrar curso
router.post(
    "/",
    permitirRoles("administrador"),
    registrarCurso
);

// Actualizar curso
router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarCurso
);

// Activar o desactivar curso
router.patch(
    "/:id/estado",
    permitirRoles("administrador"),
    cambiarEstadoCurso
);

module.exports = router;
