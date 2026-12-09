
require("dotenv").config();

const { Pool } = require("pg");

// Verificar que exista la cadena de conexión
if (!process.env.DATABASE_URL) {
    throw new Error("No se encontro DATABASE_URL en el archivo .env");
}

// Crear el pool de conexiones a PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

// Detectar errores inesperados
pool.on("error", (error) => {
    console.error("Error inesperado en PostgreSQL:", error.message);
});

module.exports = pool;
