
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
require("dotenv").config();

async function main() {
    const { input, password } = await import("@inquirer/prompts");

    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });

    const client = await pool.connect();

    try {
        console.log("\n====================================");
        console.log(" CREAR PRIMER ADMINISTRADOR");
        console.log(" Sistema de Control Escolar");
        console.log("====================================\n");

        await client.query("BEGIN");

        // Evitar que dos ejecuciones creen administradores simultaneamente.
        await client.query(
            "SELECT pg_advisory_xact_lock($1)",
            [827364]
        );

        // Comprobar si ya existe un administrador.
        const existente = await client.query(`
    SELECT u.id
    FROM public.usuarios u
    INNER JOIN public.roles r ON r.id = u.rol_id
    WHERE r.nombre = 'administrador'
    LIMIT 1
`);

        if (existente.rowCount > 0) {
            throw new Error(
                "Ya existe un administrador. No se puede repetir la inicializacion."
            );
        }

        const nombres = (await input({
            message: "Nombres del administrador:"
        })).trim();

        const apellidos = (await input({
            message: "Apellidos del administrador:"
        })).trim();

        const correo = (await input({
            message: "Correo electronico:"
        })).trim().toLowerCase();

        const clave = await password({
            message: "Contrasena (minimo 12 caracteres):",
            mask: "*"
        });

        if (!nombres || !apellidos) {
            throw new Error("Los nombres y apellidos son obligatorios.");
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            throw new Error("El correo electronico no es valido.");
        }

        if (clave.length < 12) {
            throw new Error("La contrasena debe tener al menos 12 caracteres.");
        }

        // Verificar que el correo no este registrado.
        const correoExistente = await client.query(
            `SELECT id FROM public.usuarios
             WHERE LOWER(correo) = LOWER($1)`,
            [correo]
        );

        if (correoExistente.rowCount > 0) {
            throw new Error("Ese correo ya esta registrado.");
        }

        // Obtener el rol administrador.
        const rol = await client.query(
            `SELECT id FROM public.roles
             WHERE nombre = 'administrador'`
        );

        if (rol.rowCount === 0) {
            throw new Error("No existe el rol administrador en la base de datos.");
        }

        // Generar hash seguro con bcrypt.
        const passwordHash = await bcrypt.hash(clave, 12);

        // Crear el primer administrador.
        await client.query(
            `INSERT INTO public.usuarios
                (rol_id, nombres, apellidos, correo, password_hash)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                rol.rows[0].id,
                nombres,
                apellidos,
                correo,
                passwordHash
            ]
        );

        await client.query("COMMIT");

        console.log("\nAdministrador creado correctamente.");
        console.log("Correo:", correo);
        console.log("Rol: administrador");
        console.log("La contrasena se almaceno mediante bcrypt.");

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("\nNo se pudo crear el administrador:");
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
}

main().catch(error => {
    console.error("Error:", error.message);
    process.exitCode = 1;
});
