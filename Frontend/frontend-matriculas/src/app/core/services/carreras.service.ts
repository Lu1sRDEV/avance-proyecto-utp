
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Carrera,
  CarreraRequest,
  CarreraEstadoRequest,
  CarrerasResponse,
  CarreraResponse,
  MensajeResponse
} from '../models/carrera.model';

@Injectable({
  providedIn: 'root'
})
export class CarrerasService {

  private http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/carreras`;

  listar(): Observable<CarrerasResponse> {
    return this.http.get<CarrerasResponse>(this.apiUrl);
  }

  registrar(datos: CarreraRequest): Observable<CarreraResponse> {
    return this.http.post<CarreraResponse>(this.apiUrl, datos);
  }

  actualizar(
    id: number,
    datos: CarreraRequest
  ): Observable<CarreraResponse> {
    return this.http.put<CarreraResponse>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  cambiarEstado(
    id: number,
    datos: CarreraEstadoRequest
  ): Observable<MensajeResponse> {
    return this.http.patch<MensajeResponse>(
      `${this.apiUrl}/${id}/estado`,
      datos
    );
  }
}
