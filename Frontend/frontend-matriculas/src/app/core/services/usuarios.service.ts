
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Usuario,
  Carrera,
  UsuariosResponse,
  UsuarioResponse,
  RegistroUsuarioRequest,
  ActualizarUsuarioRequest,
  CambiarEstadoRequest
} from '../models/usuario.model';

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  private http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/usuarios`;
  private readonly carrerasUrl = `${environment.apiUrl}/carreras`;

  listarUsuarios(filtros?: {
    buscar?: string;
    rol?: string;
    activo?: string;
  }): Observable<UsuariosResponse> {

    let params = new HttpParams();

    if (filtros?.buscar) {
      params = params.set('buscar', filtros.buscar);
    }

    if (filtros?.rol) {
      params = params.set('rol', filtros.rol);
    }

    if (filtros?.activo !== undefined && filtros.activo !== '') {
      params = params.set('activo', filtros.activo);
    }

    return this.http.get<UsuariosResponse>(
      this.apiUrl,
      { params }
    );
  }

  obtenerUsuario(id: number): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(
      `${this.apiUrl}/${id}`
    );
  }

  registrarUsuario(
    datos: RegistroUsuarioRequest
  ): Observable<UsuarioResponse> {

    return this.http.post<UsuarioResponse>(
      this.apiUrl,
      datos
    );
  }

  actualizarUsuario(
    id: number,
    datos: ActualizarUsuarioRequest
  ): Observable<UsuarioResponse> {

    return this.http.put<UsuarioResponse>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  cambiarEstado(
    id: number,
    datos: CambiarEstadoRequest
  ): Observable<UsuarioResponse> {

    return this.http.patch<UsuarioResponse>(
      `${this.apiUrl}/${id}/estado`,
      datos
    );
  }

  listarCarreras(): Observable<Carrera[] | { carreras: Carrera[] }> {
    return this.http.get<Carrera[] | { carreras: Carrera[] }>(
      this.carrerasUrl
    );
  }
}
