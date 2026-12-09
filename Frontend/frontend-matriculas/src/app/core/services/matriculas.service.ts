
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Matricula,
  MatriculaRequest,
  MatriculasResponse,
  MatriculaPorIdResponse,
  MatriculaResponse,
  AgregarDetalleMatriculaRequest,
  DetalleMatriculaResponse,
  CambiarEstadoMatriculaRequest,
  CambiarEstadoDetalleRequest,
  MensajeResponse
} from '../models/matricula.model';

@Injectable({
  providedIn: 'root'
})
export class MatriculasService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/matriculas`;

  listar(
    estudiante_id?: number,
    periodo_id?: number,
    estado?: string
  ): Observable<MatriculasResponse> {

    let params = new HttpParams();

    if (estudiante_id) {
      params = params.set('estudiante_id', estudiante_id);
    }

    if (periodo_id) {
      params = params.set('periodo_id', periodo_id);
    }

    if (estado) {
      params = params.set('estado', estado);
    }

    return this.http.get<MatriculasResponse>(
      this.apiUrl,
      { params }
    );
  }

  obtenerPorId(id: number): Observable<MatriculaPorIdResponse> {
    return this.http.get<MatriculaPorIdResponse>(
      `${this.apiUrl}/${id}`
    );
  }

  registrar(datos: MatriculaRequest): Observable<MatriculaResponse> {
    return this.http.post<MatriculaResponse>(
      this.apiUrl,
      datos
    );
  }

  agregarDetalle(
    matriculaId: number,
    datos: AgregarDetalleMatriculaRequest
  ): Observable<DetalleMatriculaResponse> {
    return this.http.post<DetalleMatriculaResponse>(
      `${this.apiUrl}/${matriculaId}/detalles`,
      datos
    );
  }

  cambiarEstado(
    id: number,
    datos: CambiarEstadoMatriculaRequest
  ): Observable<MatriculaResponse> {
    return this.http.patch<MatriculaResponse>(
      `${this.apiUrl}/${id}/estado`,
      datos
    );
  }

  cambiarEstadoDetalle(
    matriculaId: number,
    detalleId: number,
    datos: CambiarEstadoDetalleRequest
  ): Observable<DetalleMatriculaResponse> {
    return this.http.patch<DetalleMatriculaResponse>(
      `${this.apiUrl}/${matriculaId}/detalles/${detalleId}/estado`,
      datos
    );
  }
}
