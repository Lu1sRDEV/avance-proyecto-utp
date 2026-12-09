
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  LoginRequest,
  LoginResponse,
  Usuario
} from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private readonly TOKEN_KEY = 'token';
  private readonly USER_KEY = 'usuario';

  login(datos: LoginRequest): Observable<LoginResponse> {

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      datos
    ).pipe(
      tap(respuesta => {

        localStorage.setItem(
          this.TOKEN_KEY,
          respuesta.token
        );

        localStorage.setItem(
          this.USER_KEY,
          JSON.stringify(respuesta.usuario)
        );

      })
    );
  }

  obtenerToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  obtenerUsuario(): Usuario | null {

    const usuario = localStorage.getItem(this.USER_KEY);

    if (!usuario) {
      return null;
    }

    try {
      return JSON.parse(usuario) as Usuario;
    } catch {
      this.logout();
      return null;
    }
  }

  estaAutenticado(): boolean {
    return !!this.obtenerToken();
  }

  tieneRol(roles: string[]): boolean {

    const usuario = this.obtenerUsuario();

    return usuario
      ? roles.includes(usuario.rol)
      : false;
  }

  logout(): void {

    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);

  }
}
