
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  LucideSearch,
  LucidePlus,
  LucideCalendarDays,
  LucidePencil,
  LucideX,
  LucideRefreshCw,
  LucideClock,
  LucideCheckCircle2,
  LucideLock,
  LucideAlertCircle,
  LucideFilter,
  LucideLoaderCircle
} from '@lucide/angular';

import { AuthService } from '../../core/services/auth.service';
import { PeriodosAcademicosService } from '../../core/services/periodos-academicos.service';

import {
  PeriodoAcademico,
  PeriodoRequest,
  EstadoPeriodo
} from '../../core/models/periodo-academico.model';

@Component({
  selector: 'app-periodos-academicos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideSearch,
    LucidePlus,
    LucideCalendarDays,
    LucidePencil,
    LucideX,
    LucideRefreshCw,
    LucideClock,
    LucideCheckCircle2,
    LucideLock,
    LucideAlertCircle,
    LucideFilter,
    LucideLoaderCircle
  ],
  templateUrl: './periodos-academicos.html'
})
export class PeriodosAcademicosComponent implements OnInit {
  private service = inject(PeriodosAcademicosService);
  private authService = inject(AuthService);

  periodos: PeriodoAcademico[] = [];

  cargando = false;
  guardando = false;

  buscar = '';
  filtroEstado: EstadoPeriodo | '' = '';

  modalAbierto = false;
  modoEdicion = false;

  periodoSeleccionado: number | null = null;

  mensaje = '';
  tipoMensaje: 'correcto' | 'error' = 'correcto';

  formulario: PeriodoRequest = this.formularioVacio();

  readonly estados: EstadoPeriodo[] = [
    'planificado',
    'activo',
    'cerrado'
  ];

  get esAdministrador(): boolean {
    return this.authService.tieneRol(['administrador']);
  }

  get totalPeriodos(): number {
    return this.periodos.length;
  }

  get totalPlanificados(): number {
    return this.periodos.filter(p => p.estado === 'planificado').length;
  }

  get totalActivos(): number {
    return this.periodos.filter(p => p.estado === 'activo').length;
  }

  get totalCerrados(): number {
    return this.periodos.filter(p => p.estado === 'cerrado').length;
  }

  ngOnInit(): void {
    this.cargarPeriodos();
  }

  private formularioVacio(): PeriodoRequest {
    return {
      codigo: '',
      nombre: '',
      fecha_inicio: '',
      fecha_fin: ''
    };
  }

  cargarPeriodos(): void {
    this.cargando = true;

    this.service.listar(this.buscar, this.filtroEstado).subscribe({
      next: respuesta => {
        this.periodos = respuesta.periodos ?? [];
        this.cargando = false;
      },
      error: error => {
        this.cargando = false;
        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudieron cargar los períodos académicos.',
          'error'
        );
      }
    });
  }

  buscarPeriodos(): void {
    this.cargarPeriodos();
  }

  limpiarFiltros(): void {
    this.buscar = '';
    this.filtroEstado = '';
    this.cargarPeriodos();
  }

  abrirRegistro(): void {
    if (!this.esAdministrador) return;

    this.modoEdicion = false;
    this.periodoSeleccionado = null;
    this.formulario = this.formularioVacio();
    this.modalAbierto = true;
  }

  abrirEdicion(periodo: PeriodoAcademico): void {
    if (!this.esAdministrador) return;

    this.modoEdicion = true;
    this.periodoSeleccionado = periodo.id;

    this.formulario = {
      codigo: periodo.codigo,
      nombre: periodo.nombre,
      fecha_inicio: this.formatearFecha(periodo.fecha_inicio),
      fecha_fin: this.formatearFecha(periodo.fecha_fin)
    };

    this.modalAbierto = true;
  }

  cerrarModal(): void {
    if (this.guardando) return;

    this.modalAbierto = false;
    this.formulario = this.formularioVacio();
    this.periodoSeleccionado = null;
  }

  guardarPeriodo(): void {
    if (!this.esAdministrador || this.guardando) return;

    const datos: PeriodoRequest = {
      codigo: this.formulario.codigo.trim(),
      nombre: this.formulario.nombre.trim(),
      fecha_inicio: this.formulario.fecha_inicio,
      fecha_fin: this.formulario.fecha_fin
    };

    if (!datos.codigo || !datos.nombre ||
        !datos.fecha_inicio || !datos.fecha_fin) {
      this.mostrarMensaje('Completa todos los campos.', 'error');
      return;
    }

    if (datos.codigo.length > 20) {
      this.mostrarMensaje('El código no debe superar 20 caracteres.', 'error');
      return;
    }

    if (datos.nombre.length > 100) {
      this.mostrarMensaje('El nombre no debe superar 100 caracteres.', 'error');
      return;
    }

    if (datos.fecha_fin < datos.fecha_inicio) {
      this.mostrarMensaje(
        'La fecha de fin no puede ser anterior a la fecha de inicio.',
        'error'
      );
      return;
    }

    this.guardando = true;

    const peticion = this.modoEdicion && this.periodoSeleccionado !== null
      ? this.service.actualizar(this.periodoSeleccionado, datos)
      : this.service.registrar(datos);

    peticion.subscribe({
      next: respuesta => {
        this.guardando = false;
        this.modalAbierto = false;

        this.mostrarMensaje(
          respuesta.mensaje || 'Período académico guardado correctamente.',
          'correcto'
        );

        this.cargarPeriodos();
      },
      error: error => {
        this.guardando = false;

        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo guardar el período académico.',
          'error'
        );
      }
    });
  }

  cambiarEstado(periodo: PeriodoAcademico, estado: EstadoPeriodo): void {
    if (!this.esAdministrador || periodo.estado === estado) return;

    this.service.cambiarEstado(periodo.id, estado).subscribe({
      next: respuesta => {
        this.mostrarMensaje(
          respuesta.mensaje || 'Estado actualizado correctamente.',
          'correcto'
        );

        this.cargarPeriodos();
      },
      error: error => {
        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo cambiar el estado.',
          'error'
        );
      }
    });
  }

  estadoTexto(estado: EstadoPeriodo): string {
    const textos: Record<EstadoPeriodo, string> = {
      planificado: 'Planificado',
      activo: 'Activo',
      cerrado: 'Cerrado'
    };

    return textos[estado];
  }

  formatearFecha(fecha: string): string {
    if (!fecha) return '';

    return fecha.substring(0, 10);
  }

  mostrarMensaje(
    mensaje: string,
    tipo: 'correcto' | 'error'
  ): void {
    this.mensaje = mensaje;
    this.tipoMensaje = tipo;
  }

  cerrarMensaje(): void {
    this.mensaje = '';
  }
}
