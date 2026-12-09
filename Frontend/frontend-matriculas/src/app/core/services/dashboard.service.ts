
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface DashboardResumen {
  total_estudiantes: number;
  total_docentes: number;
  carreras_activas: number;
  cursos_activos: number;
  matriculas_activas: number;
  secciones_abiertas: number;
  aulas_activas: number;
}

export interface PeriodoAcademico {
  id: number;
  codigo: string;
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: string;
}

export interface UltimaMatricula {
  id: number;
  fecha_matricula: string;
  estado: string;
  codigo_estudiante: string;
  nombres_estudiante: string;
  apellidos_estudiante: string;
  periodo_academico: string;
}

export interface DashboardResponse {
  estado: string;
  mensaje: string;
  resumen: DashboardResumen;
  periodo_activo: PeriodoAcademico | null;
  ultimas_matriculas: UltimaMatricula[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private readonly apiUrl = `${environment.apiUrl}/dashboard`;

  obtenerResumen(): Observable<DashboardResponse> {

    const token = this.authService.obtenerToken();

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.get<DashboardResponse>(
      `${this.apiUrl}/resumen`,
      { headers }
    );
  }
}
