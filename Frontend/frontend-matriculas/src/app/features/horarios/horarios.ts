
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import {
  LucideCalendarDays,
  LucideClock3,
  LucidePlus,
  LucidePencil,
  LucideTrash2,
  LucideX
} from '@lucide/angular';

import { HorariosService } from '../../core/services/horarios.service';
import {
  Horario,
  HorarioRequest,
  DiaSemana
} from '../../core/models/horario.model';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-horarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideCalendarDays,
    LucideClock3,
    LucidePlus,
    LucidePencil,
    LucideTrash2,
    LucideX
  ],
  templateUrl: './horarios.html'
})
export class HorariosComponent implements OnInit {

  private service = inject(HorariosService);
  private authService = inject(AuthService);

  horarios: Horario[] = [];

  cargando = false;
  guardando = false;

  modalAbierto = false;
  modoEdicion = false;

  esAdministrador = this.authService.tieneRol(['administrador']);

  horarioId: number | null = null;

  filtroSeccion = '';
  filtroDia = '';

  mensaje = '';
  tipoMensaje: 'success' | 'error' = 'success';

  formulario: HorarioRequest = this.formularioInicial();

  diasSemana = [
    { valor: 1, nombre: 'Lunes' },
    { valor: 2, nombre: 'Martes' },
    { valor: 3, nombre: 'Miércoles' },
    { valor: 4, nombre: 'Jueves' },
    { valor: 5, nombre: 'Viernes' },
    { valor: 6, nombre: 'Sábado' },
    { valor: 7, nombre: 'Domingo' }
  ];

  ngOnInit(): void {
    this.cargarHorarios();
  }

  private formularioInicial(): HorarioRequest {
    return {
      seccion_id: 0,
      dia_semana: 1,
      hora_inicio: '',
      hora_fin: ''
    };
  }

  cargarHorarios(): void {
    this.cargando = true;

    const seccionId = this.filtroSeccion
      ? Number(this.filtroSeccion)
      : undefined;

    const dia = this.filtroDia
      ? Number(this.filtroDia)
      : undefined;

    this.service.listar(seccionId, dia)
      .pipe(finalize(() => this.cargando = false))
      .subscribe({
        next: respuesta => {
          this.horarios = respuesta.horarios ?? [];
        },
        error: error => {
          console.error('Error al cargar horarios:', error);
          this.mostrarMensaje(
            error.error?.mensaje || 'No se pudieron cargar los horarios.',
            'error'
          );
        }
      });
  }

  abrirModal(): void {
    this.modoEdicion = false;
    this.horarioId = null;
    this.formulario = this.formularioInicial();
    this.modalAbierto = true;
    this.mensaje = '';
  }

  editarHorario(horario: Horario): void {
    this.modoEdicion = true;
    this.horarioId = horario.id;

    this.formulario = {
      seccion_id: horario.seccion_id,
      dia_semana: horario.dia_semana,
      hora_inicio: horario.hora_inicio.substring(0, 5),
      hora_fin: horario.hora_fin.substring(0, 5)
    };

    this.modalAbierto = true;
    this.mensaje = '';
  }

  cerrarModal(): void {
    this.modalAbierto = false;
    this.horarioId = null;
    this.formulario = this.formularioInicial();
  }

  guardarHorario(): void {
    if (!this.validarFormulario()) {
      return;
    }

    this.guardando = true;
    this.mensaje = '';

    const datos: HorarioRequest = {
      seccion_id: Number(this.formulario.seccion_id),
      dia_semana: Number(this.formulario.dia_semana) as DiaSemana,
      hora_inicio: this.formulario.hora_inicio,
      hora_fin: this.formulario.hora_fin
    };

    const peticion = this.modoEdicion && this.horarioId !== null
      ? this.service.actualizar(this.horarioId, datos)
      : this.service.registrar(datos);

    peticion
      .pipe(finalize(() => this.guardando = false))
      .subscribe({
        next: respuesta => {
          this.mostrarMensaje(respuesta.mensaje, 'success');
          this.cerrarModal();
          this.cargarHorarios();
        },
        error: error => {
          console.error('Error al guardar horario:', error);

          this.mostrarMensaje(
            error.error?.mensaje || 'No se pudo guardar el horario.',
            'error'
          );
        }
      });
  }

  eliminarHorario(horario: Horario): void {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar el horario de la sección ${horario.seccion || horario.seccion_id}?`
    );

    if (!confirmar) {
      return;
    }

    this.service.eliminar(horario.id).subscribe({
      next: respuesta => {
        this.mostrarMensaje(respuesta.mensaje, 'success');
        this.cargarHorarios();
      },
      error: error => {
        console.error('Error al eliminar horario:', error);

        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo eliminar el horario.',
          'error'
        );
      }
    });
  }

  validarFormulario(): boolean {
    if (!this.formulario.seccion_id || this.formulario.seccion_id <= 0) {
      this.mostrarMensaje('Ingresa un ID de sección válido.', 'error');
      return false;
    }

    if (
      !this.formulario.dia_semana ||
      this.formulario.dia_semana < 1 ||
      this.formulario.dia_semana > 7
    ) {
      this.mostrarMensaje('Selecciona un día válido.', 'error');
      return false;
    }

    if (!this.formulario.hora_inicio || !this.formulario.hora_fin) {
      this.mostrarMensaje('Completa las horas del horario.', 'error');
      return false;
    }

    if (this.formulario.hora_fin <= this.formulario.hora_inicio) {
      this.mostrarMensaje(
        'La hora de fin debe ser posterior a la hora de inicio.',
        'error'
      );
      return false;
    }

    return true;
  }

  obtenerNombreDia(dia: number): string {
    return this.diasSemana.find(item => item.valor === dia)?.nombre || 'No definido';
  }

  mostrarMensaje(
    mensaje: string,
    tipo: 'success' | 'error'
  ): void {
    this.mensaje = mensaje;
    this.tipoMensaje = tipo;
  }

  limpiarFiltros(): void {
    this.filtroSeccion = '';
    this.filtroDia = '';
    this.cargarHorarios();
  }
}
