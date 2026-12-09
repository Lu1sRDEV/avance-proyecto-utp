
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Horario,
  HorarioRequest,
  HorariosResponse,
  HorarioResponse,
  HorarioMensajeResponse
} from '../models/horario.model';

@Injectable({
  providedIn: 'root'
})
export class HorariosService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/horarios`;

  listar(
    seccion_id?: number,
    dia_semana?: number
  ): Observable<HorariosResponse> {

    let params = new HttpParams();

    if (seccion_id) {
      params = params.set('seccion_id', seccion_id);
    }

    if (dia_semana) {
      params = params.set('dia_semana', dia_semana);
    }

    return this.http.get<HorariosResponse>(this.apiUrl, { params });
  }

  obtenerPorId(id: number): Observable<HorarioResponse> {
    return this.http.get<HorarioResponse>(`${this.apiUrl}/${id}`);
  }

  registrar(datos: HorarioRequest): Observable<HorarioMensajeResponse> {
    return this.http.post<HorarioMensajeResponse>(this.apiUrl, datos);
  }

  actualizar(
    id: number,
    datos: HorarioRequest
  ): Observable<HorarioMensajeResponse> {
    return this.http.put<HorarioMensajeResponse>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  eliminar(id: number): Observable<HorarioMensajeResponse> {
    return this.http.delete<HorarioMensajeResponse>(`${this.apiUrl}/${id}`);
  }
}
