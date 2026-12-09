
const express = require("express");
const router = express.Router();

const {
    iniciarSesion
} = require("../controllers/auth.controller");

// POST: iniciar sesión
router.post("/login", iniciarSesion);

module.exports = router;
