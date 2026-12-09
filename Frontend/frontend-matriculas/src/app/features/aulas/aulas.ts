
import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';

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
  LucideSchool,
  LucideMapPin,
  LucideUsers
} from '@lucide/angular';

import { Aula, TipoAula } from '../../core/models/aula.model';
import { AulasService } from '../../core/services/aulas.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-aulas',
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
    LucideSchool,
    LucideMapPin,
    LucideUsers
  ],
  templateUrl: './aulas.html'
})
export class Aulas implements OnInit {

  private fb = inject(FormBuilder);
  private aulasService = inject(AulasService);
  private authService = inject(AuthService);

  aulas = signal<Aula[]>([]);

  cargando = signal(false);
  guardando = signal(false);

  modalAbierto = signal(false);
  modoEdicion = signal(false);

  aulaSeleccionada = signal<number | null>(null);

  busqueda = signal('');
  filtroEstado = signal('todas');
  filtroTipo = signal('todos');

  mensajeError = signal('');
  mensajeExito = signal('');

  // Solo el administrador puede realizar modificaciones.
  puedeAdministrar = this.authService.tieneRol(['administrador']);

  totalAulas = computed(() => this.aulas().length);

  aulasActivas = computed(
    () => this.aulas().filter(aula => aula.activa).length
  );

  aulasInactivas = computed(
    () => this.aulas().filter(aula => !aula.activa).length
  );

  capacidadTotal = computed(
    () => this.aulas()
      .filter(aula => aula.activa)
      .reduce((total, aula) => total + Number(aula.capacidad), 0)
  );

  aulasFiltradas = computed(() => {

    const texto = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();
    const tipo = this.filtroTipo();

    return this.aulas().filter(aula => {

      const coincideTexto =
        !texto ||
        aula.codigo.toLowerCase().includes(texto) ||
        aula.nombre.toLowerCase().includes(texto) ||
        (aula.ubicacion ?? '').toLowerCase().includes(texto);

      const coincideEstado =
        estado === 'todas' ||
        (estado === 'activas' && aula.activa) ||
        (estado === 'inactivas' && !aula.activa);

      const coincideTipo =
        tipo === 'todos' || aula.tipo === tipo;

      return coincideTexto && coincideEstado && coincideTipo;
    });
  });

  formulario = this.fb.nonNullable.group({

    codigo: ['', [
      Validators.required,
      Validators.maxLength(30)
    ]],

    nombre: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],

    capacidad: [1, [
      Validators.required,
      Validators.min(1),
      Validators.pattern(/^[1-9]\d*$/)
    ]],

    ubicacion: ['', [
      Validators.maxLength(150)
    ]],

    tipo: ['teorica' as TipoAula, [
      Validators.required
    ]]

  });

  ngOnInit(): void {
    this.cargarAulas();
  }

  cargarAulas(): void {

    this.cargando.set(true);
    this.mensajeError.set('');

    this.aulasService.listar().subscribe({

      next: respuesta => {

        this.aulas.set(respuesta.aulas ?? []);
        this.cargando.set(false);

      },

      error: error => {

        this.cargando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudieron cargar las aulas.'
        );

      }

    });
  }

  abrirRegistro(): void {

    if (!this.puedeAdministrar) {
      return;
    }

    this.modoEdicion.set(false);
    this.aulaSeleccionada.set(null);

    this.formulario.reset({
      codigo: '',
      nombre: '',
      capacidad: 1,
      ubicacion: '',
      tipo: 'teorica'
    });

    this.limpiarMensajes();
    this.modalAbierto.set(true);
  }

  abrirEdicion(aula: Aula): void {

    if (!this.puedeAdministrar) {
      return;
    }

    this.modoEdicion.set(true);
    this.aulaSeleccionada.set(aula.id);

    this.formulario.reset({

      codigo: aula.codigo,
      nombre: aula.nombre,
      capacidad: aula.capacidad,
      ubicacion: aula.ubicacion ?? '',
      tipo: aula.tipo

    });

    this.limpiarMensajes();
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {

    this.modalAbierto.set(false);
    this.formulario.reset();

  }

  guardarAula(): void {

    this.limpiarMensajes();

    if (!this.puedeAdministrar) {
      this.mensajeError.set(
        'No tienes permisos para modificar las aulas.'
      );
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const datos = this.formulario.getRawValue();

    const payload = {
      codigo: datos.codigo.trim().toUpperCase(),
      nombre: datos.nombre.trim(),
      capacidad: Number(datos.capacidad),
      ubicacion: datos.ubicacion.trim(),
      tipo: datos.tipo
    };

    if (
      !payload.codigo ||
      !payload.nombre ||
      !Number.isInteger(payload.capacidad) ||
      payload.capacidad <= 0
    ) {
      this.mensajeError.set(
        'Verifica los datos ingresados.'
      );
      return;
    }

    this.guardando.set(true);

    const id = this.aulaSeleccionada();

    const peticion =
      this.modoEdicion() && id !== null
        ? this.aulasService.actualizar(id, payload)
        : this.aulasService.registrar(payload);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.modalAbierto.set(false);

        this.mensajeExito.set(
          respuesta.mensaje ||
          'El aula se guardó correctamente.'
        );

        this.cargarAulas();

      },

      error: error => {

        this.guardando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo guardar el aula.'
        );

      }

    });
  }

  cambiarEstado(aula: Aula): void {

    if (!this.puedeAdministrar) {
      return;
    }

    const accion = aula.activa ? 'desactivar' : 'activar';

    const confirmado = window.confirm(
      `¿Estás seguro de ${accion} el aula "${aula.nombre}"?`
    );

    if (!confirmado) {
      return;
    }

    this.limpiarMensajes();

    this.aulasService.cambiarEstado(
      aula.id,
      { activa: !aula.activa }
    ).subscribe({

      next: respuesta => {

        this.mensajeExito.set(
          respuesta.mensaje ||
          'El estado del aula se actualizó correctamente.'
        );

        this.cargarAulas();

      },

      error: error => {

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo cambiar el estado del aula.'
        );

      }

    });
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  actualizarFiltroEstado(valor: string): void {
    this.filtroEstado.set(valor);
  }

  actualizarFiltroTipo(valor: string): void {
    this.filtroTipo.set(valor);
  }

  limpiarMensajes(): void {
    this.mensajeError.set('');
    this.mensajeExito.set('');
  }

  nombreTipo(tipo: TipoAula): string {

    const nombres: Record<TipoAula, string> = {
      teorica: 'Teórica',
      laboratorio: 'Laboratorio',
      taller: 'Taller',
      otro: 'Otro'
    };

    return nombres[tipo];
  }
}
