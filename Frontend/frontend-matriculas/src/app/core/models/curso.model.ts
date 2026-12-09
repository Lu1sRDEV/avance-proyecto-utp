
export interface Curso {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
  activo: boolean;
  creado_en: string;
}

export interface CursoRequest {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
}

export interface CursosResponse {
  estado: string;
  total: number;
  cursos: Curso[];
}

export interface CursoResponse {
  estado: string;
  mensaje?: string;
  curso: Curso;
}
