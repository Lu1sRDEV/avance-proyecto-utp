
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import {
  LucidePlus,
  LucideBookOpen,
  LucideCircleCheck,
  LucideCirclePause,
  LucideGraduationCap,
  LucideSearch,
  LucideBookX,
  LucideEye,
  LucidePencil,
  LucidePower,
  LucideX,
  LucideCircleAlert,
  LucideTrash2
} from '@lucide/angular';

import { environment } from '../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { PlanesEstudioService } from '../../core/services/planes-estudio.service';

import {
  PlanEstudio,
  CursoPlan,
  PlanEstudioRequest
} from '../../core/models/plan-estudio.model';

interface CarreraOpcion {
  id: number;
  codigo: string;
  nombre: string;
  activo?: boolean;
}

interface CursoOpcion {
  id: number;
  codigo: string;
  nombre: string;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
  activo?: boolean;
}

@Component({
  selector: 'app-planes-estudio',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,

    // Iconos Lucide
    LucidePlus,
    LucideBookOpen,
    LucideCircleCheck,
    LucideCirclePause,
    LucideGraduationCap,
    LucideSearch,
    LucideBookX,
    LucideEye,
    LucidePencil,
    LucidePower,
    LucideX,
    LucideCircleAlert,
    LucideTrash2
  ],
  templateUrl: './planes-estudio.html'
})
export class PlanesEstudioComponent implements OnInit {

  private service = inject(PlanesEstudioService);
  private authService = inject(AuthService);
  private http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  planes: PlanEstudio[] = [];
  carreras: CarreraOpcion[] = [];
  cursosDisponibles: CursoOpcion[] = [];
  cursosPlan: CursoPlan[] = [];

  planSeleccionado: PlanEstudio | null = null;

  cargando = false;
  guardando = false;

  modalPlan = false;
  modalCurso = false;
  mostrarDetalle = false;

  modoEdicion = false;
  editandoCurso = false;

  planIdEdicion: number | null = null;
  detalleIdEdicion: number | null = null;

  esAdministrador = false;

  busqueda = '';
  filtroCarrera = '';
  filtroEstado = 'todos';

  mensaje = '';
  tipoMensaje: 'success' | 'error' = 'success';

  formularioPlan = {
    carrera_id: '',
    version: '',
    fecha_inicio: '',
    fecha_fin: ''
  };

  formularioCurso = {
    curso_id: '',
    ciclo: 1,
    obligatorio: true
  };

  // ==========================================
  // INICIALIZACIÓN
  // ==========================================

  ngOnInit(): void {
    this.esAdministrador =
      this.authService.tieneRol(['administrador']);

    this.cargarPlanes();
    this.cargarCarreras();
    this.cargarCursosDisponibles();
  }

  // ==========================================
  // CONSULTAS
  // ==========================================

  cargarPlanes(): void {
    this.cargando = true;

    const carreraId = this.filtroCarrera
      ? Number(this.filtroCarrera)
      : null;

    const activo = this.filtroEstado === 'todos'
      ? null
      : this.filtroEstado === 'activo';

    this.service.listarPlanes(carreraId, activo).subscribe({
      next: respuesta => {
        this.planes = respuesta.planes ?? [];
        this.cargando = false;
      },
      error: error => {
        this.cargando = false;

        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudieron cargar los planes.',
          'error'
        );
      }
    });
  }

  cargarCarreras(): void {
    this.http.get<any>(`${this.apiUrl}/carreras`).subscribe({
      next: respuesta => {
        const lista = Array.isArray(respuesta)
          ? respuesta
          : respuesta.carreras ?? [];

        this.carreras = lista.filter(
          (c: CarreraOpcion) => c.activo !== false
        );
      },
      error: () => {
        this.mostrarMensaje(
          'No se pudieron cargar las carreras.',
          'error'
        );
      }
    });
  }

  cargarCursosDisponibles(): void {
    this.http.get<any>(`${this.apiUrl}/cursos`).subscribe({
      next: respuesta => {
        const lista = Array.isArray(respuesta)
          ? respuesta
          : respuesta.cursos ?? [];

        this.cursosDisponibles = lista.filter(
          (c: CursoOpcion) => c.activo !== false
        );
      },
      error: () => {
        this.mostrarMensaje(
          'No se pudieron cargar los cursos disponibles.',
          'error'
        );
      }
    });
  }

  // ==========================================
  // FILTROS Y ESTADÍSTICAS
  // ==========================================

  get planesFiltrados(): PlanEstudio[] {
    const termino = this.busqueda.trim().toLowerCase();

    return this.planes.filter(plan => {
      return (
        !termino ||
        plan.carrera?.toLowerCase().includes(termino) ||
        plan.codigo_carrera?.toLowerCase().includes(termino) ||
        plan.version?.toLowerCase().includes(termino)
      );
    });
  }

  get totalActivos(): number {
    return this.planes.filter(p => p.activo).length;
  }

  get totalInactivos(): number {
    return this.planes.filter(p => !p.activo).length;
  }

  get totalCursos(): number {
    return this.planes.reduce(
      (total, plan) => total + Number(plan.total_cursos ?? 0),
      0
    );
  }

  cambiarFiltros(): void {
    this.cargarPlanes();
  }

  // ==========================================
  // REGISTRAR Y EDITAR PLANES
  // ==========================================

  abrirNuevoPlan(): void {
    this.modoEdicion = false;
    this.planIdEdicion = null;

    this.formularioPlan = {
      carrera_id: '',
      version: '',
      fecha_inicio: '',
      fecha_fin: ''
    };

    this.modalPlan = true;
  }

  abrirEditarPlan(plan: PlanEstudio): void {
    this.modoEdicion = true;
    this.planIdEdicion = plan.id;

    this.formularioPlan = {
      carrera_id: String(plan.carrera_id),
      version: plan.version,
      fecha_inicio: this.formatearFecha(plan.fecha_inicio),
      fecha_fin: plan.fecha_fin
        ? this.formatearFecha(plan.fecha_fin)
        : ''
    };

    this.modalPlan = true;
  }

  guardarPlan(): void {
    if (
      !this.formularioPlan.carrera_id ||
      !this.formularioPlan.version.trim() ||
      !this.formularioPlan.fecha_inicio
    ) {
      this.mostrarMensaje(
        'Completa los campos obligatorios.',
        'error'
      );
      return;
    }

    if (
      this.formularioPlan.fecha_fin &&
      this.formularioPlan.fecha_fin <
        this.formularioPlan.fecha_inicio
    ) {
      this.mostrarMensaje(
        'La fecha final no puede ser anterior a la fecha inicial.',
        'error'
      );
      return;
    }

    const datos: PlanEstudioRequest = {
      carrera_id: Number(this.formularioPlan.carrera_id),
      version: this.formularioPlan.version.trim(),
      fecha_inicio: this.formularioPlan.fecha_inicio,
      fecha_fin: this.formularioPlan.fecha_fin || null
    };

    this.guardando = true;

    const peticion =
      this.modoEdicion && this.planIdEdicion
        ? this.service.actualizarPlan(this.planIdEdicion, datos)
        : this.service.registrarPlan(datos);

    peticion.subscribe({
      next: respuesta => {
        this.guardando = false;
        this.modalPlan = false;

        this.mostrarMensaje(respuesta.mensaje, 'success');
        this.cargarPlanes();
      },
      error: error => {
        this.guardando = false;

        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo guardar el plan.',
          'error'
        );
      }
    });
  }

  cambiarEstadoPlan(plan: PlanEstudio): void {
    const accion = plan.activo ? 'desactivar' : 'activar';

    if (!confirm(`¿Deseas ${accion} el plan ${plan.version}?`)) {
      return;
    }

    this.service.cambiarEstado(plan.id, !plan.activo).subscribe({
      next: respuesta => {
        this.mostrarMensaje(respuesta.mensaje, 'success');
        this.cargarPlanes();
      },
      error: error => {
        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo cambiar el estado.',
          'error'
        );
      }
    });
  }

  cerrarModalPlan(): void {
    this.modalPlan = false;
  }

  // ==========================================
  // DETALLE DEL PLAN
  // ==========================================

  abrirDetalle(plan: PlanEstudio): void {
    this.planSeleccionado = plan;
    this.mostrarDetalle = true;
    this.cargarCursosPlan(plan.id);
  }

  cargarCursosPlan(planId: number): void {
    this.service.listarCursos(planId).subscribe({
      next: respuesta => {
        this.cursosPlan = respuesta.cursos ?? [];
      },
      error: error => {
        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudieron cargar los cursos.',
          'error'
        );
      }
    });
  }

  get ciclosPlan(): number[] {
    if (!this.planSeleccionado) {
      return [];
    }

    return Array.from(
      { length: this.planSeleccionado.duracion_ciclos },
      (_, i) => i + 1
    );
  }

  cursosPorCiclo(ciclo: number): CursoPlan[] {
    return this.cursosPlan.filter(c => c.ciclo === ciclo);
  }

  cerrarDetalle(): void {
    this.mostrarDetalle = false;
    this.planSeleccionado = null;
    this.cursosPlan = [];
  }

  // ==========================================
  // AGREGAR Y EDITAR CURSOS DEL PLAN
  // ==========================================

  abrirAgregarCurso(): void {
    if (!this.planSeleccionado) return;

    this.editandoCurso = false;
    this.detalleIdEdicion = null;

    this.formularioCurso = {
      curso_id: '',
      ciclo: 1,
      obligatorio: true
    };

    this.modalCurso = true;
  }

  abrirEditarCurso(curso: CursoPlan): void {
    this.editandoCurso = true;
    this.detalleIdEdicion = curso.detalle_id;

    this.formularioCurso = {
      curso_id: String(curso.curso_id),
      ciclo: curso.ciclo,
      obligatorio: curso.obligatorio
    };

    this.modalCurso = true;
  }

  guardarCurso(): void {
    if (!this.planSeleccionado) return;

    if (!this.editandoCurso && !this.formularioCurso.curso_id) {
      this.mostrarMensaje('Selecciona un curso.', 'error');
      return;
    }

    if (
      this.formularioCurso.ciclo < 1 ||
      this.formularioCurso.ciclo >
        this.planSeleccionado.duracion_ciclos
    ) {
      this.mostrarMensaje(
        'El ciclo supera la duración de la carrera.',
        'error'
      );
      return;
    }

    this.guardando = true;

    const datos = {
      ciclo: Number(this.formularioCurso.ciclo),
      obligatorio: this.formularioCurso.obligatorio
    };

    const peticion =
      this.editandoCurso && this.detalleIdEdicion
        ? this.service.actualizarCurso(
            this.planSeleccionado.id,
            this.detalleIdEdicion,
            datos
          )
        : this.service.agregarCurso(
            this.planSeleccionado.id,
            {
              curso_id: Number(this.formularioCurso.curso_id),
              ...datos
            }
          );

    peticion.subscribe({
      next: respuesta => {
        this.guardando = false;
        this.modalCurso = false;

        this.mostrarMensaje(respuesta.mensaje, 'success');

        this.cargarCursosPlan(this.planSeleccionado!.id);
        this.cargarPlanes();
      },
      error: error => {
        this.guardando = false;

        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo guardar el curso.',
          'error'
        );
      }
    });
  }

  retirarCurso(curso: CursoPlan): void {
    if (!this.planSeleccionado) return;

    if (!confirm(`¿Retirar "${curso.curso}" de este plan?`)) {
      return;
    }

    this.service.retirarCurso(
      this.planSeleccionado.id,
      curso.detalle_id
    ).subscribe({
      next: respuesta => {
        this.mostrarMensaje(respuesta.mensaje, 'success');

        this.cargarCursosPlan(this.planSeleccionado!.id);
        this.cargarPlanes();
      },
      error: error => {
        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo retirar el curso.',
          'error'
        );
      }
    });
  }

  cerrarModalCurso(): void {
    this.modalCurso = false;
  }

  // ==========================================
  // UTILIDADES
  // ==========================================

  mostrarMensaje(
    mensaje: string,
    tipo: 'success' | 'error'
  ): void {
    this.mensaje = mensaje;
    this.tipoMensaje = tipo;

    setTimeout(() => {
      this.mensaje = '';
    }, 4000);
  }

  formatearFecha(fecha: string): string {
    return fecha ? fecha.substring(0, 10) : '';
  }

}
