
export type DiaSemana = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Horario {
  id: number;
  seccion_id: number;
  seccion?: string;
  curso_codigo?: string;
  curso?: string;
  periodo?: string;
  dia_semana: DiaSemana;
  dia?: string;
  hora_inicio: string;
  hora_fin: string;
  aula_id?: number | null;
  aula?: string | null;
  docente_id?: number | null;
  docente?: string | null;
}

export interface HorarioRequest {
  seccion_id: number;
  dia_semana: DiaSemana;
  hora_inicio: string;
  hora_fin: string;
}

export interface HorariosResponse {
  estado: 'success' | 'error';
  total: number;
  horarios: Horario[];
}

export interface HorarioResponse {
  estado: 'success' | 'error';
  horario: Horario;
}

export interface HorarioMensajeResponse {
  estado: 'success' | 'error';
  mensaje: string;
  horario?: Horario;
}
