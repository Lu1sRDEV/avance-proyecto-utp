
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarAulas,
    obtenerAulaPorId,
    registrarAula,
    actualizarAula,
    cambiarEstadoAula
} = require("../controllers/aulas.controller");

router.use(verificarToken);

// Consultas
router.get(
    "/",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    listarAulas
);

router.get(
    "/:id",
    permitirRoles("administrador", "secretario", "docente", "estudiante"),
    obtenerAulaPorId
);

// Operaciones administrativas
router.post(
    "/",
    permitirRoles("administrador"),
    registrarAula
);

router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarAula
);

router.patch(
    "/:id/estado",
    permitirRoles("administrador"),
    cambiarEstadoAula
);

module.exports = router;
