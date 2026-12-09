
export interface Usuario {
  id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
}

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface LoginResponse {
  estado: string;
  mensaje: string;
  token: string;
  usuario: Usuario;
}
