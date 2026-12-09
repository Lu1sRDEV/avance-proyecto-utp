
export type TipoAula = 'teorica' | 'laboratorio' | 'taller' | 'otro';

export interface Aula {
  id: number;
  codigo: string;
  nombre: string;
  capacidad: number;
  ubicacion: string | null;
  tipo: TipoAula;
  activa: boolean;
}

export interface AulaRequest {
  codigo: string;
  nombre: string;
  capacidad: number;
  ubicacion: string;
  tipo: TipoAula;
}

export interface AulasResponse {
  estado: string;
  total: number;
  aulas: Aula[];
}

export interface AulaResponse {
  estado: string;
  mensaje: string;
  aula: Aula;
}

export interface AulaEstadoRequest {
  activa: boolean;
}

export interface MensajeAulaResponse {
  estado: string;
  mensaje: string;
}
