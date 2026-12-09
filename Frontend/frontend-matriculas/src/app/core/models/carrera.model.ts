
export interface Carrera {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  duracion_ciclos: number;
  activa: boolean;
  creado_en?: string;
}

export interface CarreraRequest {
  codigo: string;
  nombre: string;
  descripcion: string;
  duracion_ciclos: number;
}

export interface CarreraEstadoRequest {
  activa: boolean;
}

export interface CarrerasResponse {
  estado: string;
  total: number;
  carreras: Carrera[];
}

export interface CarreraResponse {
  estado: string;
  mensaje: string;
  carrera: Carrera;
}

export interface MensajeResponse {
  estado: string;
  mensaje: string;
}
