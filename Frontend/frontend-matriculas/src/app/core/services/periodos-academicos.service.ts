
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

import {
  PeriodoAcademico,
  PeriodoRequest,
  PeriodosResponse,
  PeriodoResponse,
  EstadoPeriodo
} from '../models/periodo-academico.model';

@Injectable({
  providedIn: 'root'
})
export class PeriodosAcademicosService {
  private http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/periodos-academicos`;

  listar(
    buscar?: string,
    estado?: EstadoPeriodo | ''
  ): Observable<PeriodosResponse> {
    let params = new HttpParams();

    if (buscar?.trim()) {
      params = params.set('buscar', buscar.trim());
    }

    if (estado) {
      params = params.set('estado', estado);
    }

    return this.http.get<PeriodosResponse>(this.apiUrl, { params });
  }

  obtenerPorId(id: number): Observable<PeriodoResponse> {
    return this.http.get<PeriodoResponse>(`${this.apiUrl}/${id}`);
  }

  registrar(datos: PeriodoRequest): Observable<PeriodoResponse> {
    return this.http.post<PeriodoResponse>(this.apiUrl, datos);
  }

  actualizar(
    id: number,
    datos: PeriodoRequest
  ): Observable<PeriodoResponse> {
    return this.http.put<PeriodoResponse>(`${this.apiUrl}/${id}`, datos);
  }

  cambiarEstado(
    id: number,
    estado: EstadoPeriodo
  ): Observable<PeriodoResponse> {
    return this.http.patch<PeriodoResponse>(
      `${this.apiUrl}/${id}/estado`,
      { estado }
    );
  }
}
