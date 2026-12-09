

export interface Usuario {
  id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
  activo: boolean;
  ultimo_acceso: string | null;
  creado_en: string;
}

export interface Carrera {
  id: number;
  codigo: string;
  nombre: string;
  activa: boolean;
}

export interface UsuariosResponse {
  estado: string;
  total: number;
  usuarios: Usuario[];
}

export interface UsuarioResponse {
  estado: string;
  mensaje?: string;
  usuario: Usuario;
}

export interface RegistroUsuarioRequest {
  nombres: string;
  apellidos: string;
  correo: string;
  password: string;
  rol: string;
  perfil?: {
    codigo: string;
    dni: string;
    telefono?: string;
    especialidad?: string;
    carrera_id?: number;
    direccion?: string;
    fecha_nacimiento?: string;
  };
}

export interface ActualizarUsuarioRequest {
  nombres: string;
  apellidos: string;
  correo: string;
}

export interface CambiarEstadoRequest {
  activo: boolean;
}
