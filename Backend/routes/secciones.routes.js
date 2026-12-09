
const express = require("express");
const router = express.Router();

const { verificarToken } = require("../middlewares/auth.middleware");
const { permitirRoles } = require("../middlewares/roles.middleware");

const {
    listarSecciones,
    obtenerSeccionPorId,
    registrarSeccion,
    actualizarSeccion,
    cambiarEstadoSeccion
} = require("../controllers/secciones.controller");

router.use(verificarToken);

// Consultas para todos los roles autenticados
router.get("/", listarSecciones);
router.get("/:id", obtenerSeccionPorId);

// Operaciones exclusivas del administrador
router.post(
    "/",
    permitirRoles("administrador"),
    registrarSeccion
);

router.put(
    "/:id",
    permitirRoles("administrador"),
    actualizarSeccion
);

router.patch(
    "/:id/estado",
    permitirRoles("administrador"),
    cambiarEstadoSeccion
);

module.exports = router;
