
export type EstadoMatricula = 'activa' | 'anulada' | 'finalizada';

export type EstadoDetalleMatricula =
  | 'inscrito'
  | 'retirado'
  | 'aprobado'
  | 'desaprobado';

export interface Matricula {
  id: number;
  estudiante_id: number;
  estudiante_codigo: string;
  dni: string;
  estudiante: string;
  periodo_id: number;
  periodo_codigo: string;
  periodo: string;
  registrado_por: number;
  fecha_matricula: string;
  estado: EstadoMatricula;
  observacion: string | null;
  cursos_inscritos: number;
}

export interface DetalleMatricula {
  id: number;
  curso_id: number;
  curso_codigo: string;
  curso: string;
  seccion_id: number;
  seccion: string;
  estado: EstadoDetalleMatricula;
  fecha_registro: string;
  capacidad: number;
  inscritos: number;
}

export interface MatriculaDetalleCompleta {
  id: number;
  estudiante_id: number;
  periodo_id: number;
  registrado_por: number;
  fecha_matricula: string;
  estado: EstadoMatricula;
  observacion: string | null;
  estudiante_codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  periodo_codigo: string;
  periodo: string;
}

export interface MatriculaRequest {
  estudiante_id: number;
  periodo_id: number;
  observacion?: string | null;
}

export interface AgregarDetalleMatriculaRequest {
  seccion_id: number;
}

export interface CambiarEstadoMatriculaRequest {
  estado: EstadoMatricula;
  observacion?: string | null;
}

export interface CambiarEstadoDetalleRequest {
  estado: EstadoDetalleMatricula;
}

export interface MatriculasResponse {
  estado: 'success' | 'error';
  total: number;
  matriculas: Matricula[];
}

export interface MatriculaPorIdResponse {
  estado: 'success' | 'error';
  matricula: MatriculaDetalleCompleta;
  detalles: DetalleMatricula[];
}

export interface MatriculaResponse {
  estado: 'success' | 'error';
  mensaje: string;
  matricula: Matricula;
}

export interface DetalleMatriculaResponse {
  estado: 'success' | 'error';
  mensaje: string;
  detalle: DetalleMatricula;
}

export interface MensajeResponse {
  estado: 'success' | 'error';
  mensaje: string;
}
