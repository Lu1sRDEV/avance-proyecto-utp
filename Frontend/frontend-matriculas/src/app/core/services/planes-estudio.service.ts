
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  PlanEstudio,
  CursoPlan,
  PlanEstudioRequest,
  AgregarCursoPlanRequest,
  ActualizarCursoPlanRequest,
  RespuestaPlanes,
  RespuestaPlan,
  RespuestaCursosPlan,
  RespuestaOperacion
} from '../models/plan-estudio.model';

@Injectable({
  providedIn: 'root'
})
export class PlanesEstudioService {

  private http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/planes-estudio`;

  // LISTAR PLANES
  listarPlanes(
    carreraId?: number | null,
    activo?: boolean | null
  ): Observable<RespuestaPlanes> {

    let params = new HttpParams();

    if (carreraId) {
      params = params.set('carrera_id', carreraId);
    }

    if (activo !== null && activo !== undefined) {
      params = params.set('activo', String(activo));
    }

    return this.http.get<RespuestaPlanes>(
      this.apiUrl,
      { params }
    );
  }

  // OBTENER PLAN POR ID
  obtenerPlan(id: number): Observable<RespuestaPlan> {
    return this.http.get<RespuestaPlan>(
      `${this.apiUrl}/${id}`
    );
  }

  // REGISTRAR PLAN
  registrarPlan(
    datos: PlanEstudioRequest
  ): Observable<RespuestaOperacion<PlanEstudio>> {

    return this.http.post<RespuestaOperacion<PlanEstudio>>(
      this.apiUrl,
      datos
    );
  }

  // ACTUALIZAR PLAN
  actualizarPlan(
    id: number,
    datos: PlanEstudioRequest
  ): Observable<RespuestaOperacion<PlanEstudio>> {

    return this.http.put<RespuestaOperacion<PlanEstudio>>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  // ACTIVAR / DESACTIVAR PLAN
  cambiarEstado(
    id: number,
    activo: boolean
  ): Observable<RespuestaOperacion<PlanEstudio>> {

    return this.http.patch<RespuestaOperacion<PlanEstudio>>(
      `${this.apiUrl}/${id}/estado`,
      { activo }
    );
  }

  // LISTAR CURSOS DEL PLAN
  listarCursos(
    planId: number
  ): Observable<RespuestaCursosPlan> {

    return this.http.get<RespuestaCursosPlan>(
      `${this.apiUrl}/${planId}/cursos`
    );
  }

  // AGREGAR CURSO AL PLAN
  agregarCurso(
    planId: number,
    datos: AgregarCursoPlanRequest
  ): Observable<RespuestaOperacion<CursoPlan>> {

    return this.http.post<RespuestaOperacion<CursoPlan>>(
      `${this.apiUrl}/${planId}/cursos`,
      datos
    );
  }

  // ACTUALIZAR CURSO DEL PLAN
  actualizarCurso(
    planId: number,
    detalleId: number,
    datos: ActualizarCursoPlanRequest
  ): Observable<RespuestaOperacion<CursoPlan>> {

    return this.http.put<RespuestaOperacion<CursoPlan>>(
      `${this.apiUrl}/${planId}/cursos/${detalleId}`,
      datos
    );
  }

  // RETIRAR CURSO DEL PLAN
  retirarCurso(
    planId: number,
    detalleId: number
  ): Observable<RespuestaOperacion<CursoPlan>> {

    return this.http.delete<RespuestaOperacion<CursoPlan>>(
      `${this.apiUrl}/${planId}/cursos/${detalleId}`
    );
  }

}
