
export type EstadoPeriodo = 'planificado' | 'activo' | 'cerrado';

export interface PeriodoAcademico {
  id: number;
  codigo: string;
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: EstadoPeriodo;
}

export interface PeriodosResponse {
  estado: string;
  total: number;
  periodos: PeriodoAcademico[];
}

export interface PeriodoResponse {
  estado: string;
  mensaje?: string;
  periodo: PeriodoAcademico;
}

export interface PeriodoRequest {
  codigo: string;
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
}
