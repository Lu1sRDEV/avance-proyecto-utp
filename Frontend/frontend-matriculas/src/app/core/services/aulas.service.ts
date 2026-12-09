
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Aula,
  AulaRequest,
  AulaEstadoRequest,
  AulasResponse,
  AulaResponse,
  MensajeAulaResponse
} from '../models/aula.model';

@Injectable({
  providedIn: 'root'
})
export class AulasService {

  private http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/aulas`;

  listar(): Observable<AulasResponse> {
    return this.http.get<AulasResponse>(this.apiUrl);
  }

  obtenerPorId(id: number): Observable<AulaResponse> {
    return this.http.get<AulaResponse>(`${this.apiUrl}/${id}`);
  }

  registrar(datos: AulaRequest): Observable<AulaResponse> {
    return this.http.post<AulaResponse>(this.apiUrl, datos);
  }

  actualizar(
    id: number,
    datos: AulaRequest
  ): Observable<AulaResponse> {
    return this.http.put<AulaResponse>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  cambiarEstado(
    id: number,
    datos: AulaEstadoRequest
  ): Observable<MensajeAulaResponse> {
    return this.http.patch<MensajeAulaResponse>(
      `${this.apiUrl}/${id}/estado`,
      datos
    );
  }
}
