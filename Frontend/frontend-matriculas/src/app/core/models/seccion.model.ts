
export type EstadoSeccion = 'abierta' | 'cerrada' | 'cancelada';

export interface Seccion {
  id: number;
  curso_id: number;
  codigo_curso: string;
  curso: string;
  periodo_id: number;
  codigo_periodo: string;
  periodo: string;
  docente_id: number | null;
  codigo_docente: string | null;
  nombres_docente: string | null;
  apellidos_docente: string | null;
  aula_id: number | null;
  codigo_aula: string | null;
  aula: string | null;
  codigo: string;
  capacidad: number;
  estado: EstadoSeccion;
  creado_en: string;
  capacidad_aula?: number;
}

export interface SeccionRequest {
  curso_id: number;
  periodo_id: number;
  docente_id: number | null;
  aula_id: number | null;
  codigo: string;
  capacidad: number;
}

export interface SeccionesResponse {
  estado: string;
  total: number;
  secciones: Seccion[];
}

export interface SeccionResponse {
  estado: string;
  mensaje?: string;
  seccion: Seccion;
}
