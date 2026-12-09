
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { SeccionesService } from '../../core/services/secciones.service';
import {
  Seccion,
  SeccionRequest,
  EstadoSeccion
} from '../../core/models/seccion.model';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-secciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './secciones.html'
})
export class SeccionesComponent implements OnInit {
  private service = inject(SeccionesService);
  private authService = inject(AuthService);

  secciones: Seccion[] = [];

  cargando = false;
  guardando = false;

  modalAbierto = false;
  editando = false;

  seccionId: number | null = null;

  buscar = '';
  filtroCurso = '';
  filtroPeriodo = '';
  filtroDocente = '';
  filtroEstado = '';

  mensaje = '';
  tipoMensaje: 'success' | 'error' = 'success';

  formulario: SeccionRequest = this.formularioInicial();

  readonly estados: EstadoSeccion[] = [
    'abierta',
    'cerrada',
    'cancelada'
  ];

  get esAdministrador(): boolean {
    return this.authService.tieneRol(['administrador']);
  }

  ngOnInit(): void {
    this.cargarSecciones();
  }

  private formularioInicial(): SeccionRequest {
    return {
      curso_id: 0,
      periodo_id: 0,
      docente_id: null,
      aula_id: null,
      codigo: '',
      capacidad: 1
    };
  }

  cargarSecciones(): void {
    this.cargando = true;

    this.service.listar({
      buscar: this.buscar.trim(),
      curso_id: this.filtroCurso,
      periodo_id: this.filtroPeriodo,
      docente_id: this.filtroDocente,
      estado: this.filtroEstado
    })
    .pipe(finalize(() => this.cargando = false))
    .subscribe({
      next: respuesta => {
        this.secciones = respuesta.secciones ?? [];
      },
      error: error => {
        console.error('Error al cargar secciones:', error);
        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudieron cargar las secciones.',
          'error'
        );
      }
    });
  }

  buscarSecciones(): void {
    this.cargarSecciones();
  }

  limpiarFiltros(): void {
    this.buscar = '';
    this.filtroCurso = '';
    this.filtroPeriodo = '';
    this.filtroDocente = '';
    this.filtroEstado = '';

    this.cargarSecciones();
  }

  abrirRegistro(): void {
    this.editando = false;
    this.seccionId = null;
    this.formulario = this.formularioInicial();
    this.modalAbierto = true;
    this.mensaje = '';
  }

  abrirEdicion(seccion: Seccion): void {
    this.editando = true;
    this.seccionId = seccion.id;

    this.formulario = {
      curso_id: seccion.curso_id,
      periodo_id: seccion.periodo_id,
      docente_id: seccion.docente_id,
      aula_id: seccion.aula_id,
      codigo: seccion.codigo,
      capacidad: seccion.capacidad
    };

    this.modalAbierto = true;
    this.mensaje = '';
  }

  cerrarModal(): void {
    if (this.guardando) return;

    this.modalAbierto = false;
    this.formulario = this.formularioInicial();
    this.seccionId = null;
  }

  guardar(): void {
    if (!this.validarFormulario()) return;

    const datos: SeccionRequest = {
      curso_id: Number(this.formulario.curso_id),
      periodo_id: Number(this.formulario.periodo_id),
      docente_id: this.formulario.docente_id
        ? Number(this.formulario.docente_id)
        : null,
      aula_id: this.formulario.aula_id
        ? Number(this.formulario.aula_id)
        : null,
      codigo: this.formulario.codigo.trim(),
      capacidad: Number(this.formulario.capacidad)
    };

    this.guardando = true;

    const peticion = this.editando && this.seccionId
      ? this.service.actualizar(this.seccionId, datos)
      : this.service.registrar(datos);

    peticion
      .pipe(finalize(() => this.guardando = false))
      .subscribe({
        next: respuesta => {
          this.modalAbierto = false;

          this.mostrarMensaje(
            respuesta.mensaje || 'Operación realizada correctamente.',
            'success'
          );

          this.cargarSecciones();
        },
        error: error => {
          console.error('Error al guardar sección:', error);

          this.mostrarMensaje(
            error.error?.mensaje || 'No se pudo guardar la sección.',
            'error'
          );
        }
      });
  }

  private validarFormulario(): boolean {
    if (
      !Number.isInteger(Number(this.formulario.curso_id)) ||
      Number(this.formulario.curso_id) <= 0
    ) {
      this.mostrarMensaje('Ingresa un ID de curso válido.', 'error');
      return false;
    }

    if (
      !Number.isInteger(Number(this.formulario.periodo_id)) ||
      Number(this.formulario.periodo_id) <= 0
    ) {
      this.mostrarMensaje('Ingresa un ID de período válido.', 'error');
      return false;
    }

    if (!this.formulario.codigo.trim()) {
      this.mostrarMensaje('El código de sección es obligatorio.', 'error');
      return false;
    }

    if (this.formulario.codigo.trim().length > 20) {
      this.mostrarMensaje('El código no debe superar 20 caracteres.', 'error');
      return false;
    }

    if (
      !Number.isInteger(Number(this.formulario.capacidad)) ||
      Number(this.formulario.capacidad) <= 0
    ) {
      this.mostrarMensaje('La capacidad debe ser un entero mayor que cero.', 'error');
      return false;
    }

    return true;
  }

  cambiarEstado(seccion: Seccion, estado: EstadoSeccion): void {
    if (seccion.estado === estado) return;

    const confirmado = confirm(
      `¿Deseas cambiar el estado de la sección ${seccion.codigo} a "${estado}"?`
    );

    if (!confirmado) return;

    this.service.cambiarEstado(seccion.id, estado).subscribe({
      next: respuesta => {
        this.mostrarMensaje(
          respuesta.mensaje || 'Estado actualizado correctamente.',
          'success'
        );

        this.cargarSecciones();
      },
      error: error => {
        console.error('Error al cambiar estado:', error);

        this.mostrarMensaje(
          error.error?.mensaje || 'No se pudo cambiar el estado.',
          'error'
        );
      }
    });
  }

  nombreDocente(seccion: Seccion): string {
    if (!seccion.docente_id) return 'Sin asignar';

    return `${seccion.nombres_docente ?? ''} ${seccion.apellidos_docente ?? ''}`.trim()
      || 'Docente asignado';
  }

  mostrarMensaje(
    mensaje: string,
    tipo: 'success' | 'error'
  ): void {
    this.mensaje = mensaje;
    this.tipoMensaje = tipo;
  }

  cerrarMensaje(): void {
    this.mensaje = '';
  }
}
