# Sistema de Control Escolar – Instituto Tecnológico del Sur

Sistema web desarrollado para gestionar y centralizar los principales procesos académicos y administrativos del Instituto Tecnológico del Sur.

El proyecto busca optimizar la administración de la información institucional, facilitar el acceso según los roles de usuario y mantener organizados los datos relacionados con la gestión académica.

## Tecnologías utilizadas

### Frontend
- **Angular 22:** framework para el desarrollo de la interfaz.
- **TypeScript:** lenguaje de programación.
- **Tailwind CSS 4:** diseño y estilos responsivos.
- **Lucide Angular:** biblioteca de iconos.
- **RxJS y HttpClient:** gestión de operaciones asíncronas y comunicación con la API.
- **Angular Standalone Components:** arquitectura basada en componentes independientes.

### Backend
- **Node.js:** entorno de ejecución.
- **Express.js:** framework para construir la API REST.
- **PostgreSQL:** sistema de gestión de base de datos.
- **JWT (JSON Web Token):** autenticación y protección de rutas.

### Servicios de despliegue
- **Render:** plataforma considerada para el despliegue del backend.
- **Supabase:** servicio utilizado para la gestión de PostgreSQL.



## Roles de usuario

El sistema contempla diferentes perfiles de acceso:

- **Administrador:** acceso a las funciones administrativas del sistema.
- **Secretario:** gestión de los procesos académicos y administrativos autorizados.
- **Docente:** acceso a las funciones habilitadas para el personal docente.
- **Estudiante:** acceso a las funciones disponibles para el estudiante.



## Arquitectura del proyecto

El proyecto se divide en dos partes principales:

```text
Sistema-Control-Escolar/
│
├── backend/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   └── server.js
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── core/
    │   │   ├── shared/
    │   │   ├── layouts/
    │   │   └── features/
    │   ├── environments/
    │   └── styles.css
    └── angular.json
```

*La estructura es referencial; debe ajustarse a la organización definitiva de las carpetas del repositorio.*



## Instalación

### 1. Clonar el repositorio

```bash
git clone (https://github.com/Lu1sRDEV/avance-proyecto-utp)
```

### 2. Configurar el backend

Ingresar a la carpeta del backend:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Configurar las variables de entorno en un archivo `.env`, utilizando los nombres definidos por la configuración del backend.

Variables de autenticación:

```env
JWT_SECRET=
JWT_EXPIRES_IN=
```

También se debe configurar la conexión a PostgreSQL y el puerto de ejecución según la configuración del proyecto.

### 3. Configurar el frontend

Ingresar a la carpeta del frontend:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Configurar la dirección de la API en el archivo de entorno correspondiente:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api'
};
```

### 4. Ejecutar el proyecto

Iniciar el backend utilizando el script de ejecución definido en su `package.json`.

Iniciar el frontend:

```bash
ng serve
```

Abrir el navegador en:

```text
http://localhost:4200
```

## Autenticación

El sistema utiliza JWT para gestionar las sesiones de usuario.

El inicio de sesión se realiza mediante:

```http
POST /api/auth/login
```



La API devuelve un token de autenticación y la información del usuario.

Las solicitudes protegidas utilizan el encabezado:

```http
Authorization: Bearer TOKEN
```

La duración del token se configura mediante `JWT_EXPIRES_IN`, cuyo valor predeterminado es de 8 horas.

## API REST

Los principales grupos de rutas del backend son:

| Ruta | Funcionalidad |
|---|---|
| `/api/auth` | Autenticación |
| `/api/usuarios` | Usuarios y roles |
| `/api/carreras` | Carreras |
| `/api/aulas` | Aulas |
| `/api/cursos` | Cursos |
| `/api/planes-estudio` | Planes de estudio |
| `/api/periodos-academicos` | Periodos académicos |
| `/api/secciones` | Secciones |
| `/api/horarios` | Horarios |
| `/api/matriculas` | Matrículas |

## Seguridad

Se consideran los siguientes mecanismos:

- Autenticación mediante JWT.
- Protección de rutas del backend mediante middleware.
- Control de acceso según roles.
- Uso de variables de entorno para configuraciones sensibles.
- Comunicación entre frontend y backend mediante API REST.

**Importante:** No se deben subir archivos `.env`, contraseñas, claves JWT ni credenciales de base de datos al repositorio.


