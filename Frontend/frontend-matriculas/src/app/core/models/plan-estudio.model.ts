
export interface PlanEstudio {
  id: number;
  carrera_id: number;
  codigo_carrera: string;
  carrera: string;
  duracion_ciclos: number;
  version: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  activo: boolean;
  total_cursos?: number;
}

export interface CursoPlan {
  detalle_id: number;
  plan_estudio_id: number;
  curso_id: number;
  codigo_curso: string;
  curso: string;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
  ciclo: number;
  obligatorio: boolean;
}

export interface PlanEstudioRequest {
  carrera_id: number;
  version: string;
  fecha_inicio: string;
  fecha_fin?: string | null;
}

export interface AgregarCursoPlanRequest {
  curso_id: number;
  ciclo: number;
  obligatorio: boolean;
}

export interface ActualizarCursoPlanRequest {
  ciclo: number;
  obligatorio: boolean;
}

export interface RespuestaPlanes {
  estado: string;
  total: number;
  planes: PlanEstudio[];
}

export interface RespuestaPlan {
  estado: string;
  plan: PlanEstudio;
}

export interface RespuestaCursosPlan {
  estado: string;
  total: number;
  cursos: CursoPlan[];
}

export interface RespuestaOperacion<T> {
  estado: string;
  mensaje: string;
  plan?: T;
  detalle?: T;
}
