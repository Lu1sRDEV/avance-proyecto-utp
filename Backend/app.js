
require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Importar la conexión centralizada
const pool = require("./config/database");

const authRoutes = require("./routes/auth.routes");
const usuariosRoutes = require("./routes/usuarios.routes");

const carrerasRoutes = require("./routes/carreras.routes");

const aulasRoutes = require("./routes/aulas.routes");
const cursosRoutes = require("./routes/cursos.routes");
const planesEstudioRoutes = require("./routes/planes-estudio.routes");
const periodosAcademicosRoutes = require("./routes/periodos-academicos.routes");
const seccionesRoutes = require("./routes/secciones.routes");   
const horariosRoutes = require("./routes/horarios.routes");
const matriculasRoutes = require("./routes/matriculas.routes");
const dashboardRoutes = require("./routes/dashboard.routes");



const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de CORS
const origenesPermitidos = (
    process.env.CORS_ORIGINS || "http://localhost:4200"
).split(",").map(origen => origen.trim());

app.use(cors({
    origin: origenesPermitidos
}));

app.use(express.json());



// Rutas 
app.use("/api/auth", authRoutes);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/carreras", carrerasRoutes);
app.use("/api/aulas", aulasRoutes);
app.use("/api/cursos", cursosRoutes);

app.use("/api/planes-estudio", planesEstudioRoutes);
app.use("/api/periodos-academicos", periodosAcademicosRoutes);
app.use("/api/secciones", seccionesRoutes);
app.use("/api/horarios", horariosRoutes);
app.use("/api/matriculas", matriculasRoutes);
app.use("/api/dashboard", dashboardRoutes);



// Ruta principal
app.get("/", (req, res) => {
    res.json({
        mensaje: "API del Sistema de Control Escolar",
        estado: "Funcionando"
    });
});

// Verificar conexión con PostgreSQL
app.get("/api/health", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                NOW() AS fecha_servidor,
                current_database() AS base_datos
        `);

        res.status(200).json({
            estado: "conectado",
            mensaje: "Conexion exitosa con PostgreSQL",
            base_datos: resultado.rows[0].base_datos,
            fecha_servidor: resultado.rows[0].fecha_servidor
        });

    } catch (error) {
        console.error(
            "Error al verificar PostgreSQL:",
            error.message
        );

        res.status(500).json({
            estado: "error",
            mensaje: "No se pudo conectar con la base de datos"
        });
    }
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log("---------------------------------------");
    console.log("Sistema de Control Escolar");
    console.log(`Backend ejecutandose en puerto ${PORT}`);
    console.log("---------------------------------------");
});
