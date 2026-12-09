
import {
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { debounceTime, distinctUntilChanged } from 'rxjs';

import {
  LucideUsers,
  LucideSearch,
  LucidePlus,
  LucideRefreshCw,
  LucidePencil,
  LucidePower,
  LucideX,
  LucideSave,
  LucideGraduationCap,
  LucideBriefcaseBusiness,
  LucideMail,
  LucideLockKeyhole,
  LucidePhone,
  LucideMapPin,
  LucideCalendarDays
} from '@lucide/angular';

import { AuthService } from '../../core/services/auth.service';

import { UsuariosService } from '../../core/services/usuarios.service';

import {
  Usuario,
  Carrera,
  RegistroUsuarioRequest
} from '../../core/models/usuario.model';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideUsers,
    LucideSearch,
    LucidePlus,
    LucideRefreshCw,
    LucidePencil,
    LucidePower,
    LucideX,
    LucideSave,
    LucideGraduationCap,
    LucideBriefcaseBusiness,
    LucideMail,
    LucideLockKeyhole,
    LucidePhone,
    LucideMapPin,
    LucideCalendarDays
  ],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css'
})
export class Usuarios implements OnInit {

  private fb = inject(FormBuilder);
  private usuariosService = inject(UsuariosService);
  private authService = inject(AuthService);

  usuarios = signal<Usuario[]>([]);
  carreras = signal<Carrera[]>([]);

  cargando = signal(false);
  guardando = signal(false);
  cargandoCarreras = signal(false);

  mensajeError = signal('');
  mensajeExito = signal('');

  modalAbierto = signal(false);
  modoEdicion = signal(false);

  usuarioSeleccionado = signal<Usuario | null>(null);

  total = signal(0);
  paginaActual = signal(1);
  tamanioPagina = 8;

  filtroRol = signal('');
  filtroActivo = signal('');

  busqueda = this.fb.nonNullable.control('');

  usuarioActual = this.authService.obtenerUsuario();

  esAdministrador = this.authService.tieneRol(['administrador']);
  esSecretario = this.authService.tieneRol(['secretario']);

  formulario = this.fb.nonNullable.group({
    nombres: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],

    apellidos: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],

    correo: ['', [
      Validators.required,
      Validators.email,
      Validators.maxLength(150)
    ]],

    password: ['', [
      Validators.required,
      Validators.minLength(12)
    ]],

    rol: ['estudiante', [
      Validators.required
    ]],

    codigo: [''],
    dni: [''],
    telefono: [''],
    especialidad: [''],
    carrera_id: [''],
    direccion: [''],
    fecha_nacimiento: ['']
  });

  ngOnInit(): void {

    this.cargarUsuarios();

    this.cargarCarreras();

    this.busqueda.valueChanges
      .pipe(
        debounceTime(350),
        distinctUntilChanged()
      )
      .subscribe(() => {
        this.paginaActual.set(1);
        this.cargarUsuarios();
      });

  }

  get rolesPermitidos(): string[] {

    if (this.esAdministrador) {
      return ['secretario', 'docente', 'estudiante'];
    }

    if (this.esSecretario) {
      return ['docente', 'estudiante'];
    }

    return [];
  }

  get usuariosPaginados(): Usuario[] {

    const inicio = (this.paginaActual() - 1) * this.tamanioPagina;

    return this.usuarios().slice(
      inicio,
      inicio + this.tamanioPagina
    );
  }

  get totalPaginas(): number {
    return Math.max(
      1,
      Math.ceil(this.total() / this.tamanioPagina)
    );
  }

  get paginas(): number[] {
    return Array.from(
      { length: this.totalPaginas },
      (_, i) => i + 1
    );
  }

  get mostrandoDesde(): number {
    return this.total() === 0
      ? 0
      : (this.paginaActual() - 1) * this.tamanioPagina + 1;
  }

  get mostrandoHasta(): number {
    return Math.min(
      this.paginaActual() * this.tamanioPagina,
      this.total()
    );
  }

  cargarUsuarios(): void {

    this.cargando.set(true);
    this.mensajeError.set('');

    this.usuariosService.listarUsuarios({
      buscar: this.busqueda.getRawValue().trim(),
      rol: this.filtroRol(),
      activo: this.filtroActivo()
    }).subscribe({

      next: respuesta => {

        this.usuarios.set(respuesta.usuarios ?? []);
        this.total.set(respuesta.total ?? 0);

        if (this.paginaActual() > this.totalPaginas) {
          this.paginaActual.set(this.totalPaginas);
        }

        this.cargando.set(false);

      },

      error: error => {

        this.cargando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo cargar la lista de usuarios.'
        );

      }

    });

  }

  cargarCarreras(): void {

    this.cargandoCarreras.set(true);

    this.usuariosService.listarCarreras().subscribe({

      next: respuesta => {

        const lista = Array.isArray(respuesta)
          ? respuesta
          : respuesta.carreras ?? [];

        this.carreras.set(
          lista.filter(carrera => carrera.activa === true)
        );

        this.cargandoCarreras.set(false);

      },

      error: () => {

        this.carreras.set([]);
        this.cargandoCarreras.set(false);

      }

    });

  }

  aplicarFiltroRol(valor: string): void {
    this.filtroRol.set(valor);
    this.paginaActual.set(1);
    this.cargarUsuarios();
  }

  aplicarFiltroActivo(valor: string): void {
    this.filtroActivo.set(valor);
    this.paginaActual.set(1);
    this.cargarUsuarios();
  }

  limpiarFiltros(): void {

    this.busqueda.setValue('');
    this.filtroRol.set('');
    this.filtroActivo.set('');
    this.paginaActual.set(1);

    this.cargarUsuarios();

  }

  cambiarPagina(pagina: number): void {

    if (pagina < 1 || pagina > this.totalPaginas) {
      return;
    }

    this.paginaActual.set(pagina);

  }

  abrirRegistro(): void {

    this.modoEdicion.set(false);
    this.usuarioSeleccionado.set(null);

    this.formulario.reset({
      nombres: '',
      apellidos: '',
      correo: '',
      password: '',
      rol: this.esSecretario ? 'docente' : 'estudiante',
      codigo: '',
      dni: '',
      telefono: '',
      especialidad: '',
      carrera_id: '',
      direccion: '',
      fecha_nacimiento: ''
    });

    this.formulario.controls.password.setValidators([
      Validators.required,
      Validators.minLength(12)
    ]);

    this.formulario.controls.rol.enable();

    this.modalAbierto.set(true);

  }

  abrirEdicion(usuario: Usuario): void {

    this.modoEdicion.set(true);
    this.usuarioSeleccionado.set(usuario);

    this.formulario.reset({
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      correo: usuario.correo,
      password: '',
      rol: usuario.rol,
      codigo: '',
      dni: '',
      telefono: '',
      especialidad: '',
      carrera_id: '',
      direccion: '',
      fecha_nacimiento: ''
    });

    this.formulario.controls.password.clearValidators();
    this.formulario.controls.rol.disable();

    this.modalAbierto.set(true);

  }

  cerrarModal(): void {

    if (this.guardando()) {
      return;
    }

    this.modalAbierto.set(false);
    this.formulario.controls.rol.enable();

  }

  guardarUsuario(): void {

    this.mensajeError.set('');
    this.mensajeExito.set('');

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();

    this.guardando.set(true);

    if (this.modoEdicion()) {

      const usuario = this.usuarioSeleccionado();

      if (!usuario) {
        this.guardando.set(false);
        return;
      }

      this.usuariosService.actualizarUsuario(usuario.id, {
        nombres: valores.nombres.trim(),
        apellidos: valores.apellidos.trim(),
        correo: valores.correo.trim()
      }).subscribe({

        next: respuesta => {

          this.guardando.set(false);
          this.modalAbierto.set(false);

          this.mensajeExito.set(
            respuesta.mensaje || 'Usuario actualizado correctamente.'
          );

          this.cargarUsuarios();

        },

        error: error => {

          this.guardando.set(false);

          this.mensajeError.set(
            error.error?.mensaje ||
            'No se pudo actualizar el usuario.'
          );

        }

      });

      return;
    }

    const rol = valores.rol;

    const datos: RegistroUsuarioRequest = {
      nombres: valores.nombres.trim(),
      apellidos: valores.apellidos.trim(),
      correo: valores.correo.trim(),
      password: valores.password,
      rol
    };

    if (rol === 'docente') {

      datos.perfil = {
        codigo: valores.codigo.trim(),
        dni: valores.dni.trim(),
        telefono: valores.telefono.trim(),
        especialidad: valores.especialidad.trim()
      };

    }

    if (rol === 'estudiante') {

      datos.perfil = {
        codigo: valores.codigo.trim(),
        dni: valores.dni.trim(),
        carrera_id: Number(valores.carrera_id),
        telefono: valores.telefono.trim(),
        direccion: valores.direccion.trim(),
        fecha_nacimiento: valores.fecha_nacimiento
      };

    }

    this.usuariosService.registrarUsuario(datos).subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.modalAbierto.set(false);

        this.mensajeExito.set(
          respuesta.mensaje || 'Usuario registrado correctamente.'
        );

        this.cargarUsuarios();

      },

      error: error => {

        this.guardando.set(false);

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo registrar el usuario.'
        );

      }

    });

  }

  cambiarEstado(usuario: Usuario): void {

    const nuevoEstado = !usuario.activo;

    const accion = nuevoEstado
      ? 'activar'
      : 'desactivar';

    const confirmado = window.confirm(
      `¿Estás seguro de ${accion} la cuenta de ${usuario.nombres} ${usuario.apellidos}?`
    );

    if (!confirmado) {
      return;
    }

    this.mensajeError.set('');
    this.mensajeExito.set('');

    this.usuariosService.cambiarEstado(usuario.id, {
      activo: nuevoEstado
    }).subscribe({

      next: respuesta => {

        this.mensajeExito.set(
          respuesta.mensaje ||
          'Estado del usuario actualizado correctamente.'
        );

        this.cargarUsuarios();

      },

      error: error => {

        this.mensajeError.set(
          error.error?.mensaje ||
          'No se pudo cambiar el estado del usuario.'
        );

      }

    });

  }

  puedeModificar(usuario: Usuario): boolean {

    if (this.esAdministrador) {
      return true;
    }

    if (this.esSecretario) {
      return ['docente', 'estudiante'].includes(usuario.rol);
    }

    return false;

  }

  esMiCuenta(usuario: Usuario): boolean {
    return String(usuario.id) === String(this.usuarioActual?.id);
  }

  cambiarRolFormulario(rol: string): void {

    this.formulario.patchValue({
      rol,
      codigo: '',
      dni: '',
      telefono: '',
      especialidad: '',
      carrera_id: '',
      direccion: '',
      fecha_nacimiento: ''
    });

  }

  obtenerNombreRol(rol: string): string {

    const nombres: Record<string, string> = {
      administrador: 'Administrador',
      secretario: 'Secretario',
      docente: 'Docente',
      estudiante: 'Estudiante'
    };

    return nombres[rol] || rol;

  }

  obtenerFecha(fecha: string | null): string {

    if (!fecha) {
      return 'Sin registro';
    }

    return new Date(fecha).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

  }

}
