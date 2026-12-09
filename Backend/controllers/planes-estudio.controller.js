
const pool = require("../config/database");

// =====================================================
// VALIDACIONES
// =====================================================

const validarId = (id) => /^\d+$/.test(id);

const validarFechas = (fechaInicio, fechaFin) => {
    if (
        typeof fechaInicio !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fechaInicio)
    ) {
        return "La fecha de inicio debe tener formato YYYY-MM-DD.";
    }

    const inicio = new Date(`${fechaInicio}T00:00:00Z`);

    if (
        Number.isNaN(inicio.getTime()) ||
        inicio.toISOString().slice(0, 10) !== fechaInicio
    ) {
        return "La fecha de inicio no es válida.";
    }

    if (fechaFin !== undefined && fechaFin !== null && fechaFin !== "") {
        if (
            typeof fechaFin !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(fechaFin)
        ) {
            return "La fecha final debe tener formato YYYY-MM-DD.";
        }

        const fin = new Date(`${fechaFin}T00:00:00Z`);

        if (
            Number.isNaN(fin.getTime()) ||
            fin.toISOString().slice(0, 10) !== fechaFin
        ) {
            return "La fecha final no es válida.";
        }

        if (fin < inicio) {
            return "La fecha final no puede ser anterior a la fecha inicial.";
        }
    }

    return null;
};


// =====================================================
// 1. LISTAR PLANES DE ESTUDIO
// =====================================================

const listarPlanes = async (req, res) => {
    try {
        const { carrera_id, activo } = req.query;

        let consulta = `
            SELECT
                p.id,
                p.carrera_id,
                c.codigo AS codigo_carrera,
                c.nombre AS carrera,
                c.duracion_ciclos,
                p.version,
                p.fecha_inicio,
                p.fecha_fin,
                p.activo,
                COUNT(d.id)::INTEGER AS total_cursos
            FROM public.planes_estudio p
            INNER JOIN public.carreras c ON c.id = p.carrera_id
            LEFT JOIN public.plan_estudio_detalles d
                ON d.plan_estudio_id = p.id
            WHERE 1 = 1
        `;

        const parametros = [];
        let posicion = 1;

        if (req.usuario.rol !== "administrador") {
            consulta += " AND p.activo = TRUE";
        }

        if (carrera_id !== undefined) {
            if (!validarId(carrera_id)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El ID de carrera no es válido."
                });
            }

            consulta += ` AND p.carrera_id = $${posicion}`;
            parametros.push(carrera_id);
            posicion++;
        }

        if (activo !== undefined) {
            if (!["true", "false"].includes(activo)) {
                return res.status(400).json({
                    estado: "error",
                    mensaje: "El filtro activo debe ser true o false."
                });
            }

            if (
                req.usuario.rol !== "administrador" &&
                activo === "false"
            ) {
                return res.status(403).json({
                    estado: "error",
                    mensaje: "No tienes permiso para consultar planes inactivos."
                });
            }

            consulta += ` AND p.activo = $${posicion}`;
            parametros.push(activo === "true");
            posicion++;
        }

        consulta += `
            GROUP BY p.id, c.id
            ORDER BY p.id DESC
        `;

        const resultado = await pool.query(consulta, parametros);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rowCount,
            planes: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar planes:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar los planes."
        });
    }
};


// =====================================================
// 2. CONSULTAR PLAN POR ID
// =====================================================

const obtenerPlanPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del plan no es válido."
            });
        }

        let consulta = `
            SELECT
                p.id,
                p.carrera_id,
                c.codigo AS codigo_carrera,
                c.nombre AS carrera,
                c.duracion_ciclos,
                p.version,
                p.fecha_inicio,
                p.fecha_fin,
                p.activo
            FROM public.planes_estudio p
            INNER JOIN public.carreras c ON c.id = p.carrera_id
            WHERE p.id = $1
        `;

        if (req.usuario.rol !== "administrador") {
            consulta += " AND p.activo = TRUE";
        }

        const resultado = await pool.query(consulta, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Plan de estudio no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            plan: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al consultar plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar el plan."
        });
    }
};


// =====================================================
// 3. REGISTRAR PLAN DE ESTUDIO
// =====================================================

const registrarPlan = async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            carrera_id,
            version,
            fecha_inicio,
            fecha_fin
        } = req.body;

        if (
            !Number.isSafeInteger(carrera_id) ||
            carrera_id <= 0
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de carrera debe ser un entero positivo."
            });
        }

        if (
            typeof version !== "string" ||
            !version.trim() ||
            version.trim().length > 30
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "La versión es obligatoria y no debe superar 30 caracteres."
            });
        }

        const errorFecha = validarFechas(fecha_inicio, fecha_fin);

        if (errorFecha) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorFecha
            });
        }

        await client.query("BEGIN");

        const carrera = await client.query(`
            SELECT id, activa
            FROM public.carreras
            WHERE id = $1
            FOR SHARE
        `, [carrera_id]);

        if (carrera.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "La carrera no existe."
            });
        }

        if (!carrera.rows[0].activa) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "No se puede crear un plan para una carrera inactiva."
            });
        }

        const resultado = await client.query(`
            INSERT INTO public.planes_estudio (
                carrera_id,
                version,
                fecha_inicio,
                fecha_fin
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            carrera_id,
            version.trim(),
            fecha_inicio,
            fecha_fin || null
        ]);

        await client.query("COMMIT");

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Plan de estudio registrado correctamente.",
            plan: resultado.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "Esta versión ya existe para la carrera seleccionada."
            });
        }

        console.error("Error al registrar plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al registrar el plan."
        });

    } finally {
        client.release();
    }
};


// =====================================================
// 4. ACTUALIZAR PLAN DE ESTUDIO
// =====================================================

const actualizarPlan = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            carrera_id,
            version,
            fecha_inicio,
            fecha_fin
        } = req.body;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del plan no es válido."
            });
        }

        if (
            !Number.isSafeInteger(carrera_id) ||
            carrera_id <= 0
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID de carrera debe ser un entero positivo."
            });
        }

        if (
            typeof version !== "string" ||
            !version.trim() ||
            version.trim().length > 30
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "La versión es obligatoria y no debe superar 30 caracteres."
            });
        }

        const errorFecha = validarFechas(fecha_inicio, fecha_fin);

        if (errorFecha) {
            return res.status(400).json({
                estado: "error",
                mensaje: errorFecha
            });
        }

        const carrera = await pool.query(`
            SELECT id, activa
            FROM public.carreras
            WHERE id = $1
        `, [carrera_id]);

        if (carrera.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "La carrera no existe."
            });
        }

        if (!carrera.rows[0].activa) {
            return res.status(400).json({
                estado: "error",
                mensaje: "No se puede asignar un plan a una carrera inactiva."
            });
        }

        const resultado = await pool.query(`
            UPDATE public.planes_estudio
            SET
                carrera_id = $1,
                version = $2,
                fecha_inicio = $3,
                fecha_fin = $4
            WHERE id = $5
            RETURNING *
        `, [
            carrera_id,
            version.trim(),
            fecha_inicio,
            fecha_fin || null,
            id
        ]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Plan de estudio no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Plan de estudio actualizado correctamente.",
            plan: resultado.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "Esta versión ya existe para la carrera seleccionada."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                estado: "error",
                mensaje: "No se puede modificar la carrera del plan por sus relaciones existentes."
            });
        }

        console.error("Error al actualizar plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al actualizar el plan."
        });
    }
};


// =====================================================
// 5. ACTIVAR O DESACTIVAR PLAN
// =====================================================

const cambiarEstadoPlan = async (req, res) => {
    try {
        const { id } = req.params;
        const { activo } = req.body;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del plan no es válido."
            });
        }

        if (typeof activo !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo activo debe ser true o false."
            });
        }

        const resultado = await pool.query(`
            UPDATE public.planes_estudio
            SET activo = $1
            WHERE id = $2
            RETURNING *
        `, [activo, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                estado: "error",
                mensaje: "Plan de estudio no encontrado."
            });
        }

        return res.status(200).json({
            estado: "correcto",
            mensaje: activo
                ? "Plan de estudio activado correctamente."
                : "Plan de estudio desactivado correctamente.",
            plan: resultado.rows[0]
        });

    } catch (error) {
        console.error("Error al cambiar estado del plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al cambiar el estado del plan."
        });
    }
};


// =====================================================
// 6. CONSULTAR CURSOS DE UN PLAN
// =====================================================

const listarCursosPlan = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del plan no es válido."
            });
        }

        let consulta = `
            SELECT
                d.id AS detalle_id,
                d.plan_estudio_id,
                d.curso_id,
                c.codigo AS codigo_curso,
                c.nombre AS curso,
                c.creditos,
                c.horas_teoricas,
                c.horas_practicas,
                d.ciclo,
                d.obligatorio
            FROM public.plan_estudio_detalles d
            INNER JOIN public.cursos c ON c.id = d.curso_id
            INNER JOIN public.planes_estudio p
                ON p.id = d.plan_estudio_id
            WHERE d.plan_estudio_id = $1
        `;

        if (req.usuario.rol !== "administrador") {
            consulta += " AND p.activo = TRUE";
        }

        consulta += " ORDER BY d.ciclo, c.nombre";

        const resultado = await pool.query(consulta, [id]);

        return res.status(200).json({
            estado: "correcto",
            total: resultado.rowCount,
            cursos: resultado.rows
        });

    } catch (error) {
        console.error("Error al listar cursos del plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al consultar los cursos del plan."
        });
    }
};


// =====================================================
// 7. AGREGAR CURSO A UN PLAN
// =====================================================

const agregarCursoPlan = async (req, res) => {
    const client = await pool.connect();

    try {
        const { id } = req.params;
        const { curso_id, ciclo, obligatorio = true } = req.body;

        if (!validarId(id)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del plan no es válido."
            });
        }

        if (
            !Number.isSafeInteger(curso_id) ||
            curso_id <= 0
        ) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ID del curso debe ser un entero positivo."
            });
        }

        if (!Number.isInteger(ciclo) || ciclo <= 0 || ciclo > 32767) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ciclo debe ser un entero positivo."
            });
        }

        if (typeof obligatorio !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo obligatorio debe ser true o false."
            });
        }

        await client.query("BEGIN");

        const plan = await client.query(`
            SELECT p.id, p.activo, c.duracion_ciclos
            FROM public.planes_estudio p
            INNER JOIN public.carreras c ON c.id = p.carrera_id
            WHERE p.id = $1
            FOR UPDATE OF p
        `, [id]);

        if (plan.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "Plan de estudio no encontrado."
            });
        }

        if (!plan.rows[0].activo) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "No se pueden agregar cursos a un plan inactivo."
            });
        }

        if (ciclo > plan.rows[0].duracion_ciclos) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "El ciclo supera la duración de la carrera."
            });
        }

        const curso = await client.query(`
            SELECT id, activo
            FROM public.cursos
            WHERE id = $1
        `, [curso_id]);

        if (curso.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "El curso no existe."
            });
        }

        if (!curso.rows[0].activo) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "No se puede agregar un curso inactivo."
            });
        }

        const resultado = await client.query(`
            INSERT INTO public.plan_estudio_detalles (
                plan_estudio_id,
                curso_id,
                ciclo,
                obligatorio
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [id, curso_id, ciclo, obligatorio]);

        await client.query("COMMIT");

        return res.status(201).json({
            estado: "correcto",
            mensaje: "Curso agregado al plan correctamente.",
            detalle: resultado.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            return res.status(409).json({
                estado: "error",
                mensaje: "El curso ya está agregado a este plan."
            });
        }

        console.error("Error al agregar curso al plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al agregar el curso al plan."
        });

    } finally {
        client.release();
    }
};


// =====================================================
// 8. MODIFICAR CURSO DENTRO DEL PLAN
// =====================================================

const actualizarCursoPlan = async (req, res) => {
    const client = await pool.connect();

    try {
        const { id, detalleId } = req.params;
        const { ciclo, obligatorio } = req.body;

        if (!validarId(id) || !validarId(detalleId)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Los identificadores no son válidos."
            });
        }

        if (!Number.isInteger(ciclo) || ciclo <= 0 || ciclo > 32767) {
            return res.status(400).json({
                estado: "error",
                mensaje: "El ciclo debe ser un entero positivo."
            });
        }

        if (typeof obligatorio !== "boolean") {
            return res.status(400).json({
                estado: "error",
                mensaje: "El campo obligatorio debe ser true o false."
            });
        }

        await client.query("BEGIN");

        const plan = await client.query(`
            SELECT p.id, p.activo, c.duracion_ciclos
            FROM public.planes_estudio p
            INNER JOIN public.carreras c ON c.id = p.carrera_id
            WHERE p.id = $1
            FOR UPDATE OF p
        `, [id]);

        if (plan.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "Plan de estudio no encontrado."
            });
        }

        if (!plan.rows[0].activo) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "No se puede modificar un plan inactivo."
            });
        }

        if (ciclo > plan.rows[0].duracion_ciclos) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "El ciclo supera la duración de la carrera."
            });
        }

        const resultado = await client.query(`
            UPDATE public.plan_estudio_detalles
            SET ciclo = $1,
                obligatorio = $2
            WHERE id = $3
              AND plan_estudio_id = $4
            RETURNING *
        `, [ciclo, obligatorio, detalleId, id]);

        if (resultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "El curso no pertenece a este plan o no existe."
            });
        }

        await client.query("COMMIT");

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Curso del plan actualizado correctamente.",
            detalle: resultado.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Error al actualizar curso del plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al actualizar el curso del plan."
        });

    } finally {
        client.release();
    }
};


// =====================================================
// 9. RETIRAR CURSO DEL PLAN
// =====================================================

const retirarCursoPlan = async (req, res) => {
    const client = await pool.connect();

    try {
        const { id, detalleId } = req.params;

        if (!validarId(id) || !validarId(detalleId)) {
            return res.status(400).json({
                estado: "error",
                mensaje: "Los identificadores no son válidos."
            });
        }

        await client.query("BEGIN");

        const plan = await client.query(`
            SELECT id, activo
            FROM public.planes_estudio
            WHERE id = $1
            FOR UPDATE
        `, [id]);

        if (plan.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "Plan de estudio no encontrado."
            });
        }

        if (!plan.rows[0].activo) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                estado: "error",
                mensaje: "No se pueden retirar cursos de un plan inactivo."
            });
        }

        const resultado = await client.query(`
            DELETE FROM public.plan_estudio_detalles
            WHERE id = $1
              AND plan_estudio_id = $2
            RETURNING id, curso_id, plan_estudio_id
        `, [detalleId, id]);

        if (resultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                estado: "error",
                mensaje: "El curso no pertenece a este plan o no existe."
            });
        }

        await client.query("COMMIT");

        return res.status(200).json({
            estado: "correcto",
            mensaje: "Curso retirado del plan correctamente.",
            detalle: resultado.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23503") {
            return res.status(409).json({
                estado: "error",
                mensaje: "No se puede retirar el curso porque tiene registros académicos relacionados."
            });
        }

        console.error("Error al retirar curso del plan:", error.message);

        return res.status(500).json({
            estado: "error",
            mensaje: "Error interno al retirar el curso."
        });

    } finally {
        client.release();
    }
};


module.exports = {
    listarPlanes,
    obtenerPlanPorId,
    registrarPlan,
    actualizarPlan,
    cambiarEstadoPlan,
    listarCursosPlan,
    agregarCursoPlan,
    actualizarCursoPlan,
    retirarCursoPlan
};
