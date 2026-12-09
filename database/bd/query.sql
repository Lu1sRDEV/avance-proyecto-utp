


BEGIN;


-- 1. ROLES


CREATE TABLE IF NOT EXISTS public.roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(40) NOT NULL UNIQUE,
    descripcion VARCHAR(200)
);

INSERT INTO public.roles (nombre, descripcion)
VALUES
    ('administrador', 'Gestiona el sistema y sus configuraciones'),
    ('secretario', 'Gestiona estudiantes y matriculas'),
    ('docente', 'Consulta secciones y registra asistencia'),
    ('estudiante', 'Consulta su informacion academica')
ON CONFLICT (nombre) DO NOTHING;



-- 2. USUARIOS


CREATE TABLE IF NOT EXISTS public.usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    rol_id BIGINT NOT NULL REFERENCES public.roles(id),
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    password_hash TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    ultimo_acceso TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_usuarios_correo
ON public.usuarios (LOWER(correo));



-- 3. CARRERAS


CREATE TABLE IF NOT EXISTS public.carreras (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL UNIQUE,
    descripcion TEXT,
    duracion_ciclos SMALLINT NOT NULL
        CHECK (duracion_ciclos > 0),
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- 4. ESTUDIANTES


CREATE TABLE IF NOT EXISTS public.estudiantes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT UNIQUE
        REFERENCES public.usuarios(id) ON DELETE SET NULL,
    carrera_id BIGINT NOT NULL
        REFERENCES public.carreras(id),
    codigo VARCHAR(30) NOT NULL UNIQUE,
    dni CHAR(8) NOT NULL UNIQUE
        CHECK (dni ~ '^[0-9]{8}$'),
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo VARCHAR(150),
    telefono VARCHAR(20),
    direccion VARCHAR(250),
    fecha_nacimiento DATE,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo'
        CHECK (estado IN (
            'activo',
            'inactivo',
            'egresado',
            'retirado'
        )),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_estudiantes_correo
ON public.estudiantes (LOWER(correo))
WHERE correo IS NOT NULL;



-- 5. DOCENTES


CREATE TABLE IF NOT EXISTS public.docentes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT UNIQUE
        REFERENCES public.usuarios(id) ON DELETE SET NULL,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    dni CHAR(8) NOT NULL UNIQUE
        CHECK (dni ~ '^[0-9]{8}$'),
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo VARCHAR(150),
    telefono VARCHAR(20),
    especialidad VARCHAR(150),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_docentes_correo
ON public.docentes (LOWER(correo))
WHERE correo IS NOT NULL;



-- 6. CURSOS


CREATE TABLE IF NOT EXISTS public.cursos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    creditos SMALLINT NOT NULL DEFAULT 0
        CHECK (creditos >= 0),
    horas_teoricas SMALLINT NOT NULL DEFAULT 0
        CHECK (horas_teoricas >= 0),
    horas_practicas SMALLINT NOT NULL DEFAULT 0
        CHECK (horas_practicas >= 0),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- 7. PLANES DE ESTUDIO


CREATE TABLE IF NOT EXISTS public.planes_estudio (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    carrera_id BIGINT NOT NULL
        REFERENCES public.carreras(id),
    version VARCHAR(30) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (
        fecha_fin IS NULL OR fecha_fin >= fecha_inicio
    ),
    UNIQUE (carrera_id, version)
);



-- 8. DETALLE DEL PLAN DE ESTUDIO
-- Relaciona los cursos con el ciclo correspondiente.


CREATE TABLE IF NOT EXISTS public.plan_estudio_detalles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_estudio_id BIGINT NOT NULL
        REFERENCES public.planes_estudio(id)
        ON DELETE CASCADE,
    curso_id BIGINT NOT NULL
        REFERENCES public.cursos(id),
    ciclo SMALLINT NOT NULL CHECK (ciclo > 0),
    obligatorio BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (plan_estudio_id, curso_id)
);



-- 9. PERIODOS ACADEMICOS


CREATE TABLE IF NOT EXISTS public.periodos_academicos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'planificado'
        CHECK (estado IN (
            'planificado',
            'activo',
            'cerrado'
        )),
    CHECK (fecha_fin >= fecha_inicio),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- 10. AULAS


CREATE TABLE IF NOT EXISTS public.aulas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    capacidad INTEGER NOT NULL CHECK (capacidad > 0),
    ubicacion VARCHAR(150),
    tipo VARCHAR(30) NOT NULL DEFAULT 'teorica'
        CHECK (tipo IN (
            'teorica',
            'laboratorio',
            'taller',
            'otro'
        )),
    activa BOOLEAN NOT NULL DEFAULT TRUE
);



-- 11. SECCIONES
-- Cada seccion pertenece a un curso y periodo.


CREATE TABLE IF NOT EXISTS public.secciones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    curso_id BIGINT NOT NULL
        REFERENCES public.cursos(id),
    periodo_id BIGINT NOT NULL
        REFERENCES public.periodos_academicos(id),
    docente_id BIGINT
        REFERENCES public.docentes(id),
    aula_id BIGINT
        REFERENCES public.aulas(id),
    codigo VARCHAR(20) NOT NULL,
    capacidad INTEGER NOT NULL CHECK (capacidad > 0),
    estado VARCHAR(20) NOT NULL DEFAULT 'abierta'
        CHECK (estado IN (
            'abierta',
            'cerrada',
            'cancelada'
        )),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (curso_id, periodo_id, codigo),
    UNIQUE (id, curso_id, periodo_id)
);



-- 12. HORARIOS
-- 1 = Lunes, 2 = Martes ... 7 = Domingo.


CREATE TABLE IF NOT EXISTS public.horarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    seccion_id BIGINT NOT NULL
        REFERENCES public.secciones(id)
        ON DELETE CASCADE,
    dia_semana SMALLINT NOT NULL
        CHECK (dia_semana BETWEEN 1 AND 7),
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    CHECK (hora_fin > hora_inicio),
    UNIQUE (
        seccion_id,
        dia_semana,
        hora_inicio,
        hora_fin
    )
);



-- 13. MATRICULAS
-- Una matricula por estudiante y periodo academico.


CREATE TABLE IF NOT EXISTS public.matriculas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    estudiante_id BIGINT NOT NULL
        REFERENCES public.estudiantes(id),
    periodo_id BIGINT NOT NULL
        REFERENCES public.periodos_academicos(id),
    registrado_por BIGINT
        REFERENCES public.usuarios(id)
        ON DELETE SET NULL,
    fecha_matricula TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    estado VARCHAR(20) NOT NULL DEFAULT 'activa'
        CHECK (estado IN (
            'activa',
            'anulada',
            'finalizada'
        )),
    observacion TEXT,

    UNIQUE (estudiante_id, periodo_id),
    UNIQUE (id, periodo_id)
);



-- 14. DETALLE DE MATRICULAS
-- Cada registro representa un curso y su seccion.


CREATE TABLE IF NOT EXISTS public.detalle_matriculas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    matricula_id BIGINT NOT NULL,
    periodo_id BIGINT NOT NULL,
    seccion_id BIGINT NOT NULL,
    curso_id BIGINT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'inscrito'
        CHECK (estado IN (
            'inscrito',
            'retirado',
            'aprobado',
            'desaprobado'
        )),
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (matricula_id, periodo_id)
        REFERENCES public.matriculas(id, periodo_id)
        ON DELETE CASCADE,

    FOREIGN KEY (seccion_id, curso_id, periodo_id)
        REFERENCES public.secciones(id, curso_id, periodo_id),

    UNIQUE (matricula_id, curso_id),
    UNIQUE (id, seccion_id)
);



-- 15. SESIONES DE ASISTENCIA


CREATE TABLE IF NOT EXISTS public.sesiones_asistencia (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    seccion_id BIGINT NOT NULL
        REFERENCES public.secciones(id),
    registrado_por BIGINT
        REFERENCES public.usuarios(id)
        ON DELETE SET NULL,
    fecha DATE NOT NULL,
    numero_sesion SMALLINT NOT NULL DEFAULT 1
        CHECK (numero_sesion > 0),
    tema TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (seccion_id, fecha, numero_sesion),
    UNIQUE (id, seccion_id)
);



-- 16. DETALLES DE ASISTENCIA


CREATE TABLE IF NOT EXISTS public.asistencia_detalles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sesion_id BIGINT NOT NULL,
    seccion_id BIGINT NOT NULL,
    detalle_matricula_id BIGINT NOT NULL,
    estado VARCHAR(20) NOT NULL
        CHECK (estado IN (
            'presente',
            'tardanza',
            'ausente',
            'justificado'
        )),
    observacion TEXT,
    registrado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (sesion_id, seccion_id)
        REFERENCES public.sesiones_asistencia(id, seccion_id)
        ON DELETE CASCADE,

    FOREIGN KEY (detalle_matricula_id, seccion_id)
        REFERENCES public.detalle_matriculas(id, seccion_id),

    UNIQUE (sesion_id, detalle_matricula_id)
);



-- 17. REGISTRO DE ACTIVIDADES
-- Auditoria de operaciones realizadas en el sistema.


CREATE TABLE IF NOT EXISTS public.registro_actividad (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT
        REFERENCES public.usuarios(id)
        ON DELETE SET NULL,
    accion VARCHAR(100) NOT NULL,
    entidad VARCHAR(100) NOT NULL,
    entidad_id VARCHAR(50),
    detalle JSONB,
    direccion_ip INET,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- 18. INDICES PARA OPTIMIZAR CONSULTAS


CREATE INDEX IF NOT EXISTS idx_estudiantes_carrera
ON public.estudiantes(carrera_id);

CREATE INDEX IF NOT EXISTS idx_docentes_usuario
ON public.docentes(usuario_id);

CREATE INDEX IF NOT EXISTS idx_cursos_nombre
ON public.cursos(nombre);

CREATE INDEX IF NOT EXISTS idx_planes_carrera
ON public.planes_estudio(carrera_id);

CREATE INDEX IF NOT EXISTS idx_plan_detalles_plan
ON public.plan_estudio_detalles(plan_estudio_id);

CREATE INDEX IF NOT EXISTS idx_secciones_curso_periodo
ON public.secciones(curso_id, periodo_id);

CREATE INDEX IF NOT EXISTS idx_secciones_docente
ON public.secciones(docente_id);

CREATE INDEX IF NOT EXISTS idx_secciones_aula
ON public.secciones(aula_id);

CREATE INDEX IF NOT EXISTS idx_horarios_seccion
ON public.horarios(seccion_id);

CREATE INDEX IF NOT EXISTS idx_matriculas_periodo
ON public.matriculas(periodo_id);

CREATE INDEX IF NOT EXISTS idx_matriculas_estudiante
ON public.matriculas(estudiante_id);

CREATE INDEX IF NOT EXISTS idx_detalle_matriculas_seccion
ON public.detalle_matriculas(seccion_id);

CREATE INDEX IF NOT EXISTS idx_asistencia_sesion
ON public.asistencia_detalles(sesion_id);

CREATE INDEX IF NOT EXISTS idx_registro_actividad_usuario
ON public.registro_actividad(usuario_id);

CREATE INDEX IF NOT EXISTS idx_registro_actividad_fecha
ON public.registro_actividad(creado_en);


COMMIT;



