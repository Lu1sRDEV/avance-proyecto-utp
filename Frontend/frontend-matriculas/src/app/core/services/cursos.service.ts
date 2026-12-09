
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  Curso,
  CursoRequest,
  CursoResponse,
  CursosResponse
} from '../models/curso.model';

@Injectable({
  providedIn: 'root'
})
export class CursosService {

  private http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/cursos`;

  listarCursos(filtros?: {
    buscar?: string;
    activo?: boolean;
  }): Observable<CursosResponse> {

    let params = new HttpParams();

    if (filtros?.buscar) {
      params = params.set('buscar', filtros.buscar);
    }

    if (filtros?.activo !== undefined) {
      params = params.set('activo', String(filtros.activo));
    }

    return this.http.get<CursosResponse>(
      this.apiUrl,
      { params }
    );
  }

  obtenerCurso(id: number): Observable<CursoResponse> {

    return this.http.get<CursoResponse>(
      `${this.apiUrl}/${id}`
    );
  }

  registrarCurso(datos: CursoRequest): Observable<CursoResponse> {

    return this.http.post<CursoResponse>(
      this.apiUrl,
      datos
    );
  }

  actualizarCurso(
    id: number,
    datos: CursoRequest
  ): Observable<CursoResponse> {

    return this.http.put<CursoResponse>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  cambiarEstado(
    id: number,
    activo: boolean
  ): Observable<CursoResponse> {

    return this.http.patch<CursoResponse>(
      `${this.apiUrl}/${id}/estado`,
      { activo }
    );
  }
}
