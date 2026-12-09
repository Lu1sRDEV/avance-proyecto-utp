
import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  LucideSearch,
  LucidePlus,
  LucidePencil,
  LucidePower,
  LucideX,
  LucideRefreshCw,
  LucideGraduationCap
} from '@lucide/angular';

import { Carrera } from '../../core/models/carrera.model';
import { CarrerasService } from '../../core/services/carreras.service';

@Component({
  selector: 'app-carreras',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideSearch,
    LucidePlus,
    LucidePencil,
    LucidePower,
    LucideX,
    LucideRefreshCw,
    LucideGraduationCap
  ],
  templateUrl: './carreras.html'
})
export class Carreras implements OnInit {

  private fb = inject(FormBuilder);
  private carrerasService = inject(CarrerasService);

  carreras = signal<Carrera[]>([]);
  cargando = signal(false);
  guardando = signal(false);

  modalAbierto = signal(false);
  modoEdicion = signal(false);

  carreraSeleccionada = signal<number | null>(null);

  busqueda = signal('');
  filtroEstado = signal('todas');

  mensajeError = signal('');
  mensajeExito = signal('');

  totalCarreras = computed(() => this.carreras().length);

  carrerasActivas = computed(
    () => this.carreras().filter(carrera => carrera.activa).length
  );

  carrerasInactivas = computed(
    () => this.carreras().filter(carrera => !carrera.activa).length
  );

  carrerasFiltradas = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.carreras().filter(carrera => {

      const coincideTexto =
        !texto ||
        carrera.codigo.toLowerCase().includes(texto) ||
        carrera.nombre.toLowerCase().includes(texto) ||
        (carrera.descripcion ?? '').toLowerCase().includes(texto);

      const coincideEstado =
        estado === 'todas' ||
        (estado === 'activas' && carrera.activa) ||
        (estado === 'inactivas' && !carrera.activa);

      return coincideTexto && coincideEstado;
    });
  });

  formulario = this.fb.nonNullable.group({
    codigo: ['', [
      Validators.required,
      Validators.maxLength(20)
    ]],
    nombre: ['', [
      Validators.required,
      Validators.maxLength(150)
    ]],
    descripcion: [''],
    duracion_ciclos: [1, [
      Validators.required,
      Validators.min(1),
      Validators.max(32767)
    ]]
  });

  ngOnInit(): void {
    this.cargarCarreras();
  }

  cargarCarreras(): void {

    this.cargando.set(true);
    this.mensajeError.set('');

    this.carrerasService.listar().subscribe({

      next: respuesta => {
        this.carreras.set(respuesta.carreras ?? []);
        this.cargando.set(false);
      },

      error: error => {
        this.cargando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudieron cargar las carreras.'
        );
      }

    });
  }

  abrirRegistro(): void {

    this.modoEdicion.set(false);
    this.carreraSeleccionada.set(null);

    this.formulario.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      duracion_ciclos: 1
    });

    this.limpiarMensajes();
    this.modalAbierto.set(true);
  }

  abrirEdicion(carrera: Carrera): void {

    this.modoEdicion.set(true);
    this.carreraSeleccionada.set(carrera.id);

    this.formulario.reset({
      codigo: carrera.codigo,
      nombre: carrera.nombre,
      descripcion: carrera.descripcion ?? '',
      duracion_ciclos: carrera.duracion_ciclos
    });

    this.limpiarMensajes();
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.formulario.reset();
  }

  guardarCarrera(): void {

    this.limpiarMensajes();

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const datos = this.formulario.getRawValue();

    const payload = {
      codigo: datos.codigo.trim().toUpperCase(),
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      duracion_ciclos: Number(datos.duracion_ciclos)
    };

    if (!payload.codigo || !payload.nombre) {
      this.mensajeError.set('Completa los campos obligatorios.');
      return;
    }

    this.guardando.set(true);

    const id = this.carreraSeleccionada();

    const peticion = this.modoEdicion() && id !== null
      ? this.carrerasService.actualizar(id, payload)
      : this.carrerasService.registrar(payload);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.modalAbierto.set(false);

        this.mensajeExito.set(
          respuesta.mensaje ||
          'La operación se realizó correctamente.'
        );

        this.cargarCarreras();
      },

      error: error => {

        this.guardando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo guardar la carrera.'
        );
      }

    });
  }

  cambiarEstado(carrera: Carrera): void {

    const accion = carrera.activa ? 'desactivar' : 'activar';

    const confirmado = window.confirm(
      `¿Estás seguro de ${accion} la carrera "${carrera.nombre}"?`
    );

    if (!confirmado) {
      return;
    }

    this.limpiarMensajes();

    this.carrerasService.cambiarEstado(
      carrera.id,
      { activa: !carrera.activa }
    ).subscribe({

      next: respuesta => {

        this.mensajeExito.set(
          respuesta.mensaje ||
          'El estado se actualizó correctamente.'
        );

        this.cargarCarreras();
      },

      error: error => {

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo cambiar el estado de la carrera.'
        );
      }

    });
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  actualizarFiltro(valor: string): void {
    this.filtroEstado.set(valor);
  }

  limpiarMensajes(): void {
    this.mensajeError.set('');
    this.mensajeExito.set('');
  }
}
