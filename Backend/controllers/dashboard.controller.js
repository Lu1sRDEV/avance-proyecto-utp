
const pool = require("../config/database");

const obtenerResumen = async (req, res) => {
    try {
        const consulta = await pool.query(`
            SELECT
                (SELECT COUNT(*)::INTEGER
                 FROM estudiantes) AS total_estudiantes,

                (SELECT COUNT(*)::INTEGER
                 FROM docentes) AS total_docentes,

                (SELECT COUNT(*)::INTEGER
                 FROM carreras
                 WHERE activa = TRUE) AS carreras_activas,

                (SELECT COUNT(*)::INTEGER
                 FROM cursos
                 WHERE activo = TRUE) AS cursos_activos,

                (SELECT COUNT(*)::INTEGER
                 FROM matriculas
                 WHERE estado = 'activa') AS matriculas_activas,

                (SELECT COUNT(*)::INTEGER
                 FROM secciones
                 WHERE estado = 'abierta') AS secciones_abiertas,

                (SELECT COUNT(*)::INTEGER
                 FROM aulas
                 WHERE activa = TRUE) AS aulas_activas
        `);

        const periodo = await pool.query(`
            SELECT
                id,
                codigo,
                nombre,
                fecha_inicio,
                fecha_fin,
                estado
            FROM periodos_academicos
            WHERE estado = 'activo'
            ORDER BY fecha_inicio DESC
            LIMIT 1
        `);

        const ultimasMatriculas = await pool.query(`
            SELECT
                m.id,
                m.fecha_matricula,
                m.estado,
                e.codigo AS codigo_estudiante,
                e.nombres AS nombres_estudiante,
                e.apellidos AS apellidos_estudiante,
                p.nombre AS periodo_academico
            FROM matriculas m
            INNER JOIN estudiantes e
                ON e.id = m.estudiante_id
            INNER JOIN periodos_academicos p
                ON p.id = m.periodo_id
            ORDER BY m.fecha_matricula DESC
            LIMIT 5
        `);

        res.status(200).json({
            estado: "correcto",
            mensaje: "Resumen del dashboard obtenido correctamente",
            resumen: consulta.rows[0],
            periodo_activo: periodo.rows[0] || null,
            ultimas_matriculas: ultimasMatriculas.rows
        });

    } catch (error) {
        console.error("Error al obtener resumen del dashboard:", error);

        res.status(500).json({
            estado: "error",
            mensaje: "No se pudo obtener la información del dashboard"
        });
    }
};

module.exports = {
    obtenerResumen
};
