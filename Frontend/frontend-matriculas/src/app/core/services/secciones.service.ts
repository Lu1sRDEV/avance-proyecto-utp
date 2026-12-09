
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  Seccion,
  SeccionRequest,
  SeccionesResponse,
  SeccionResponse,
  EstadoSeccion
} from '../models/seccion.model';

@Injectable({
  providedIn: 'root'
})
export class SeccionesService {
  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/secciones`;

  listar(filtros?: {
    buscar?: string;
    curso_id?: string;
    periodo_id?: string;
    estado?: string;
    docente_id?: string;
  }): Observable<SeccionesResponse> {
    let params = new HttpParams();

    if (filtros?.buscar) {
      params = params.set('buscar', filtros.buscar);
    }

    if (filtros?.curso_id) {
      params = params.set('curso_id', filtros.curso_id);
    }

    if (filtros?.periodo_id) {
      params = params.set('periodo_id', filtros.periodo_id);
    }

    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }

    if (filtros?.docente_id) {
      params = params.set('docente_id', filtros.docente_id);
    }

    return this.http.get<SeccionesResponse>(this.apiUrl, { params });
  }

  obtenerPorId(id: number): Observable<{ estado: string; seccion: Seccion }> {
    return this.http.get<{ estado: string; seccion: Seccion }>(
      `${this.apiUrl}/${id}`
    );
  }

  registrar(datos: SeccionRequest): Observable<SeccionResponse> {
    return this.http.post<SeccionResponse>(this.apiUrl, datos);
  }

  actualizar(
    id: number,
    datos: SeccionRequest
  ): Observable<SeccionResponse> {
    return this.http.put<SeccionResponse>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  cambiarEstado(
    id: number,
    estado: EstadoSeccion
  ): Observable<SeccionResponse> {
    return this.http.patch<SeccionResponse>(
      `${this.apiUrl}/${id}/estado`,
      { estado }
    );
  }
}
