
import {
  Component,
  inject,
  signal,
  computed,
  OnInit
} from '@angular/core';

import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

import {
  LucideBookOpen,
  LucidePlus,
  LucideSearch,
  LucideRefreshCw,
  LucidePencil,
  LucidePower,
  LucideX,
  LucideGraduationCap,
  LucideClock,
  LucideBookMarked
} from '@lucide/angular';

import { AuthService } from '../../core/services/auth.service';
import { CursosService } from '../../core/services/cursos.service';

import {
  Curso,
  CursoRequest
} from '../../core/models/curso.model';

@Component({
  selector: 'app-cursos',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LucideBookOpen,
    LucidePlus,
    LucideSearch,
    LucideRefreshCw,
    LucidePencil,
    LucidePower,
    LucideX,
    LucideGraduationCap,
    LucideClock,
    LucideBookMarked
  ],
  templateUrl: './cursos.html'
})
export class Cursos implements OnInit {

  private fb = inject(FormBuilder);
  private cursosService = inject(CursosService);
  private authService = inject(AuthService);

  cursos = signal<Curso[]>([]);

  cargando = signal(false);
  guardando = signal(false);

  modalAbierto = signal(false);
  modoEdicion = signal(false);

  cursoSeleccionado = signal<number | null>(null);

  mensajeError = signal('');
  mensajeExito = signal('');

  busqueda = signal('');
  filtroEstado = signal('todos');

  usuario = this.authService.obtenerUsuario();

  puedeAdministrar =
    this.authService.tieneRol(['administrador']);

  formulario = this.fb.nonNullable.group({

    codigo: ['', [
      Validators.required,
      Validators.maxLength(20)
    ]],

    nombre: ['', [
      Validators.required,
      Validators.maxLength(150)
    ]],

    descripcion: ['', [
      Validators.maxLength(2000)
    ]],

    creditos: [0, [
      Validators.required,
      Validators.min(0),
      Validators.max(32767),
      Validators.pattern(/^\d+$/)
    ]],

    horas_teoricas: [0, [
      Validators.required,
      Validators.min(0),
      Validators.max(32767),
      Validators.pattern(/^\d+$/)
    ]],

    horas_practicas: [0, [
      Validators.required,
      Validators.min(0),
      Validators.max(32767),
      Validators.pattern(/^\d+$/)
    ]]

  });

  ngOnInit(): void {
    this.cargarCursos();
  }

  // INDICADORES

  totalCursos = computed(() => this.cursos().length);

  cursosActivos = computed(() =>
    this.cursos().filter(curso => curso.activo).length
  );

  cursosInactivos = computed(() =>
    this.cursos().filter(curso => !curso.activo).length
  );

  totalCreditos = computed(() =>
    this.cursos()
      .filter(curso => curso.activo)
      .reduce((total, curso) => total + Number(curso.creditos), 0)
  );

  // FILTROS

  cursosFiltrados = computed(() => {

    const texto = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.cursos().filter(curso => {

      const coincideBusqueda =
        !texto ||
        curso.codigo.toLowerCase().includes(texto) ||
        curso.nombre.toLowerCase().includes(texto) ||
        (curso.descripcion || '').toLowerCase().includes(texto);

      const coincideEstado =
        estado === 'todos' ||
        (estado === 'activos' && curso.activo) ||
        (estado === 'inactivos' && !curso.activo);

      return coincideBusqueda && coincideEstado;

    });

  });

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  actualizarFiltroEstado(valor: string): void {
    this.filtroEstado.set(valor);
  }

  // LISTAR

  cargarCursos(): void {

    this.cargando.set(true);
    this.mensajeError.set('');

    this.cursosService.listarCursos().subscribe({

      next: respuesta => {

        this.cursos.set(respuesta.cursos || []);
        this.cargando.set(false);

      },

      error: error => {

        this.cargando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudieron cargar los cursos.'
        );

      }

    });

  }

  // REGISTRAR

  abrirRegistro(): void {

    this.modoEdicion.set(false);
    this.cursoSeleccionado.set(null);

    this.formulario.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      creditos: 0,
      horas_teoricas: 0,
      horas_practicas: 0
    });

    this.mensajeError.set('');
    this.modalAbierto.set(true);

  }

  // EDITAR

  abrirEdicion(curso: Curso): void {

    this.modoEdicion.set(true);
    this.cursoSeleccionado.set(curso.id);

    this.formulario.reset({

      codigo: curso.codigo,
      nombre: curso.nombre,
      descripcion: curso.descripcion || '',
      creditos: Number(curso.creditos),
      horas_teoricas: Number(curso.horas_teoricas),
      horas_practicas: Number(curso.horas_practicas)

    });

    this.mensajeError.set('');
    this.modalAbierto.set(true);

  }

  // GUARDAR

  guardarCurso(): void {

    this.mensajeError.set('');
    this.mensajeExito.set('');

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    if (!this.puedeAdministrar) {
      this.mensajeError.set(
        'No tienes permisos para administrar cursos.'
      );
      return;
    }

    const valores = this.formulario.getRawValue();

    const datos: CursoRequest = {

      codigo: valores.codigo.trim().toUpperCase(),
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim() || null,

      creditos: Number(valores.creditos),
      horas_teoricas: Number(valores.horas_teoricas),
      horas_practicas: Number(valores.horas_practicas)

    };

    this.guardando.set(true);

    const id = this.cursoSeleccionado();

    const peticion = this.modoEdicion() && id !== null
      ? this.cursosService.actualizarCurso(id, datos)
      : this.cursosService.registrarCurso(datos);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.modalAbierto.set(false);

        this.mensajeExito.set(
          respuesta.mensaje ||
          (id !== null
            ? 'Curso actualizado correctamente.'
            : 'Curso registrado correctamente.')
        );

        this.cargarCursos();

      },

      error: error => {

        this.guardando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo guardar el curso.'
        );

      }

    });

  }

  // CAMBIAR ESTADO

  cambiarEstado(curso: Curso): void {

    if (!this.puedeAdministrar) {
      return;
    }

    const accion = curso.activo ? 'desactivar' : 'activar';

    const confirmar = window.confirm(
      `¿Estás seguro de ${accion} el curso "${curso.nombre}"?`
    );

    if (!confirmar) {
      return;
    }

    this.mensajeError.set('');
    this.mensajeExito.set('');

    this.cursosService
      .cambiarEstado(curso.id, !curso.activo)
      .subscribe({

        next: respuesta => {

          this.mensajeExito.set(
            respuesta.mensaje ||
            'Estado del curso actualizado correctamente.'
          );

          this.cargarCursos();

        },

        error: error => {

          this.mensajeError.set(
            error.error?.mensaje ||
            'No se pudo cambiar el estado del curso.'
          );

        }

      });

  }

  // MODAL

  cerrarModal(): void {

    if (this.guardando()) {
      return;
    }

    this.modalAbierto.set(false);
    this.mensajeError.set('');

  }

  limpiarMensajes(): void {
    this.mensajeError.set('');
    this.mensajeExito.set('');
  }

}
