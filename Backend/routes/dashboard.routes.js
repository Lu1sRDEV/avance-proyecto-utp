
const express = require("express");
const jwt = require("jsonwebtoken");

const { obtenerResumen } = require("../controllers/dashboard.controller");

const router = express.Router();

const verificarToken = (req, res, next) => {
    try {
        const encabezado = req.headers.authorization;

        if (!encabezado || !encabezado.startsWith("Bearer ")) {
            return res.status(401).json({
                estado: "error",
                mensaje: "Token de autenticación requerido"
            });
        }

        const token = encabezado.split(" ")[1];

        const usuario = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = usuario;

        next();

    } catch (error) {
        return res.status(401).json({
            estado: "error",
            mensaje: "Token inválido o expirado"
        });
    }
};

router.get("/resumen", verificarToken, obtenerResumen);

module.exports = router;
