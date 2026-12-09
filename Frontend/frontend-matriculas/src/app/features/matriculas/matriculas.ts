
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';

type EstadoMatricula = 'activa' | 'anulada' | 'finalizada';
type EstadoDetalle = 'inscrito' | 'retirado' | 'aprobado' | 'desaprobado';

interface Estudiante {
  id: number;
  estudiante_id: number;
  estudiante_codigo: string;
  estudiante_dni: string;
  nombres: string;
  apellidos: string;
  estudiante_estado: string;
  activo: boolean;
}

interface Periodo {
  id: number;
  codigo: string;
  nombre: string;
  estado: string;
}

interface Seccion {
  id: number;
  curso_id: number;
  codigo_curso: string;
  curso: string;
  periodo_id: number;
  codigo_periodo: string;
  periodo: string;
  docente_id: number | null;
  nombres_docente: string | null;
  apellidos_docente: string | null;
  aula_id: number | null;
  codigo_aula: string | null;
  aula: string | null;
  codigo: string;
  capacidad: number;
  estado: string;
}

interface Horario {
  id: number;
  seccion_id: number;
  dia_semana: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  aula?: string;
  docente?: string;
}

interface CursoDisponible {
  seccion: Seccion;
  horarios: Horario[];
}

interface Matricula {
  id: number;
  estudiante_id: number;
  estudiante_codigo: string;
  dni: string;
  estudiante: string;
  periodo_id: number;
  periodo_codigo: string;
  periodo: string;
  registrado_por?: number;
  fecha_matricula: string;
  estado: EstadoMatricula;
  observacion: string | null;
  cursos_inscritos: number;
}

interface DetalleMatricula {
  id: number;
  curso_id: number;
  curso_codigo: string;
  curso: string;
  seccion_id: number;
  seccion: string;
  estado: EstadoDetalle;
  fecha_registro: string;
  capacidad: number;
  inscritos: number;
}

interface MatriculaCompleta {
  id: number;
  estudiante_id: number;
  periodo_id: number;
  registrado_por: number;
  fecha_matricula: string;
  estado: EstadoMatricula;
  observacion: string | null;
  estudiante_codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  periodo_codigo: string;
  periodo: string;
}

@Component({
  selector: 'app-matriculas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './matriculas.html'
})
export class MatriculasComponent implements OnInit {

  private readonly api = `${environment.apiUrl}`;

  matriculas: Matricula[] = [];
  estudiantes: Estudiante[] = [];
  periodos: Periodo[] = [];
  secciones: Seccion[] = [];
  horarios: Horario[] = [];

  detalles: DetalleMatricula[] = [];
  matriculaSeleccionada: MatriculaCompleta | null = null;

  cargando = false;
  cargandoCursos = false;
  cargandoDetalle = false;
  guardando = false;

  mostrarFormulario = false;
  mostrarDetalle = false;

  errorDetalle = '';
  mensaje = '';
  tipoMensaje: 'success' | 'error' = 'success';

  busqueda = '';
  busquedaCurso = '';
  filtroPeriodo = '';
  filtroEstado = '';

  estudianteId: number | null = null;
  periodoId: number | null = null;
  observacion = '';

  seccionesSeleccionadas: number[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  // =====================================================
  // CARGAR INFORMACIÓN INICIAL
  // =====================================================

  cargarDatosIniciales(): void {
    this.cargando = true;

    forkJoin({
      usuarios: this.http.get<any>(`${this.api}/usuarios?rol=estudiante&activo=true`),
      periodos: this.http.get<any>(`${this.api}/periodos-academicos`),
      secciones: this.http.get<any>(`${this.api}/secciones`),
      horarios: this.http.get<any>(`${this.api}/horarios`),
      matriculas: this.http.get<any>(`${this.api}/matriculas`)
    }).subscribe({
      next: (r) => {
        this.estudiantes = (r.usuarios.usuarios || [])
          .filter((u: any) =>
            u.rol === 'estudiante' &&
            u.estudiante_id &&
            u.estudiante_estado === 'activo'
          )
          .map((u: any) => ({
            ...u,
            id: Number(u.id),
            estudiante_id: Number(u.estudiante_id)
          }));

        this.periodos = (r.periodos.periodos || []).map((p: any) => ({
          ...p,
          id: Number(p.id)
        }));

        this.secciones = (r.secciones.secciones || []).map((s: any) => ({
          ...s,
          id: Number(s.id),
          curso_id: Number(s.curso_id),
          periodo_id: Number(s.periodo_id),
          capacidad: Number(s.capacidad),
          docente_id: s.docente_id ? Number(s.docente_id) : null,
          aula_id: s.aula_id ? Number(s.aula_id) : null
        }));

        this.horarios = (r.horarios.horarios || []).map((h: any) => ({
          ...h,
          id: Number(h.id),
          seccion_id: Number(h.seccion_id),
          dia_semana: Number(h.dia_semana),
          dia: h.dia || this.nombreDia(Number(h.dia_semana))
        }));

        this.matriculas = (r.matriculas.matriculas || []).map((m: any) => ({
          ...m,
          id: Number(m.id),
          estudiante_id: Number(m.estudiante_id),
          periodo_id: Number(m.periodo_id),
          cursos_inscritos: Number(m.cursos_inscritos || 0)
        }));

        this.cargando = false;
      },
      error: (error) => {
        this.cargando = false;
        this.mostrarMensaje(
          this.obtenerError(error, 'No se pudieron cargar los datos.'),
          'error'
        );
      }
    });
  }

  // =====================================================
  // FILTROS Y RESÚMENES
  // =====================================================

  get matriculasFiltradas(): Matricula[] {
    const texto = this.busqueda.trim().toLowerCase();

    return this.matriculas.filter(m => {
      const coincideTexto =
        !texto ||
        (m.estudiante || '').toLowerCase().includes(texto) ||
        (m.estudiante_codigo || '').toLowerCase().includes(texto) ||
        (m.dni || '').toLowerCase().includes(texto);

      const coincidePeriodo =
        !this.filtroPeriodo ||
        m.periodo_id === Number(this.filtroPeriodo);

      const coincideEstado =
        !this.filtroEstado ||
        m.estado === this.filtroEstado;

      return coincideTexto && coincidePeriodo && coincideEstado;
    });
  }

  get totalActivas(): number {
    return this.matriculas.filter(m => m.estado === 'activa').length;
  }

  get totalCursos(): number {
    return this.matriculas.reduce(
      (total, m) => total + Number(m.cursos_inscritos || 0),
      0
    );
  }

  // =====================================================
  // NUEVA MATRÍCULA
  // =====================================================

  abrirFormulario(): void {
    this.estudianteId = null;
    this.periodoId = null;
    this.observacion = '';
    this.busquedaCurso = '';
    this.seccionesSeleccionadas = [];
    this.mostrarFormulario = true;
  }

  alCambiarPeriodo(): void {
    this.seccionesSeleccionadas = [];
    this.busquedaCurso = '';
  }

  get seccionesDisponibles(): CursoDisponible[] {
    if (!this.periodoId) {
      return [];
    }

    return this.secciones
      .filter(s =>
        s.periodo_id === Number(this.periodoId) &&
        s.estado === 'abierta'
      )
      .map(seccion => ({
        seccion,
        horarios: this.horarios.filter(
          h => h.seccion_id === seccion.id
        )
      }))
      .filter(item => item.horarios.length > 0);
  }

  get cursosDisponiblesFiltrados(): CursoDisponible[] {
    const texto = this.busquedaCurso.trim().toLowerCase();

    if (!texto) {
      return this.seccionesDisponibles;
    }

    return this.seccionesDisponibles.filter(item => {
      const s = item.seccion;

      const coincideSeccion =
        s.curso.toLowerCase().includes(texto) ||
        s.codigo_curso.toLowerCase().includes(texto) ||
        s.codigo.toLowerCase().includes(texto) ||
        (s.codigo_aula || '').toLowerCase().includes(texto);

      const coincideHorario = item.horarios.some(h =>
        h.dia.toLowerCase().includes(texto) ||
        h.hora_inicio.includes(texto) ||
        h.hora_fin.includes(texto)
      );

      return coincideSeccion || coincideHorario;
    });
  }

  get cursosSeleccionados(): CursoDisponible[] {
    return this.seccionesDisponibles.filter(item =>
      this.seccionesSeleccionadas.includes(item.seccion.id)
    );
  }

  get cantidadSeleccionada(): number {
    return this.seccionesSeleccionadas.length;
  }

  estaSeleccionada(seccionId: number): boolean {
    return this.seccionesSeleccionadas.includes(Number(seccionId));
  }

  alternarSeccion(seccionId: number): void {
    const id = Number(seccionId);

    if (this.estaSeleccionada(id)) {
      this.seccionesSeleccionadas =
        this.seccionesSeleccionadas.filter(x => x !== id);
    } else {
      this.seccionesSeleccionadas = [
        ...this.seccionesSeleccionadas,
        id
      ];
    }
  }

  // =====================================================
  // REGISTRAR MATRÍCULA Y SUS CURSOS
  // =====================================================


async registrarMatricula(): Promise<void> {
  if (!this.estudianteId || !this.periodoId) {
    this.mostrarMensaje(
      'Selecciona un estudiante y un período académico.',
      'error'
    );
    return;
  }

  if (this.seccionesSeleccionadas.length === 0) {
    this.mostrarMensaje(
      'Selecciona al menos un curso.',
      'error'
    );
    return;
  }

  const periodo = this.periodos.find(
    p => p.id === Number(this.periodoId)
  );

  if (!periodo || periodo.estado !== 'activo') {
    this.mostrarMensaje(
      'El período seleccionado no está activo.',
      'error'
    );
    return;
  }

  this.guardando = true;
  this.limpiarMensaje();

  try {
    const respuesta: any = await firstValueFrom(
  this.http.post(`${this.api}/matriculas`, {
    estudiante_id: Number(this.estudianteId),
    periodo_id: Number(this.periodoId),
    observacion: this.observacion.trim() || null,
    seccion_ids: this.seccionesSeleccionadas
  })
);

    if (respuesta.estado !== 'success' || !respuesta.matricula?.id) {
      throw new Error(
        respuesta.mensaje || 'No se pudo crear la matrícula.'
      );
    }

    const matriculaId = Number(respuesta.matricula.id);
    let cursosAgregados = 0;
    const errores: string[] = [];

    for (const seccionId of this.seccionesSeleccionadas) {
      try {
        const resultado: any = await firstValueFrom(
          this.http.post(
            `${this.api}/matriculas/${matriculaId}/detalles`,
            { seccion_id: Number(seccionId) }
          )
        );

        if (resultado.estado === 'error') {
          errores.push(resultado.mensaje || 'Error al agregar un curso.');
        } else {
          cursosAgregados++;
        }
      } catch (error: any) {
        errores.push(
          error?.error?.mensaje ||
          error?.error?.message ||
          'No se pudo agregar uno de los cursos.'
        );
      }
    }

    // Cerrar el modal de registro.
    this.mostrarFormulario = false;

    // Limpiar el formulario.
    this.estudianteId = null;
    this.periodoId = null;
    this.observacion = '';
    this.seccionesSeleccionadas = [];
    this.busquedaCurso = '';

    // Actualizar la tabla.
    await this.cargarMatriculas();

    // Mostrar confirmación en la pantalla principal.
    if (errores.length > 0) {
      this.mostrarMensaje(
        `Matrícula creada. Cursos agregados: ${cursosAgregados}. Algunos cursos no pudieron registrarse: ${errores.join(' ')}`,
        'error'
      );
    } else {
      this.mostrarMensaje(
        `¡Matrícula registrada correctamente! Se agregaron ${cursosAgregados} curso(s).`,
        'success'
      );
    }

    // No abrir automáticamente el modal de detalle.

  } catch (error) {
    this.mostrarMensaje(
      this.obtenerError(error, 'Ocurrió un error al registrar la matrícula.'),
      'error'
    );
  } finally {
    this.guardando = false;
  }
}


  // =====================================================
  // CONSULTAR DETALLE
  // =====================================================

  abrirDetalle(m: Matricula): void {
    this.mostrarDetalle = true;
    this.cargandoDetalle = true;
    this.errorDetalle = '';
    this.matriculaSeleccionada = null;
    this.detalles = [];

    this.http.get<any>(
      `${this.api}/matriculas/${m.id}`
    ).subscribe({
      next: (r) => {
        if (r.estado !== 'success' || !r.matricula) {
          this.errorDetalle =
            r.mensaje || 'No se recibió la información de la matrícula.';
          this.cargandoDetalle = false;
          return;
        }

        this.matriculaSeleccionada = {
          ...r.matricula,
          id: Number(r.matricula.id),
          estudiante_id: Number(r.matricula.estudiante_id),
          periodo_id: Number(r.matricula.periodo_id)
        };

        this.detalles = (r.detalles || []).map((d: any) => ({
          ...d,
          id: Number(d.id),
          curso_id: Number(d.curso_id),
          seccion_id: Number(d.seccion_id),
          capacidad: Number(d.capacidad),
          inscritos: Number(d.inscritos || 0)
        }));

        this.cargandoDetalle = false;
      },
      error: (error) => {
        this.errorDetalle = this.obtenerError(
          error,
          'No se pudo cargar el detalle de la matrícula.'
        );
        this.cargandoDetalle = false;
      }
    });
  }

  reintentarDetalle(): void {
    if (!this.matriculaSeleccionada) {
      return;
    }

    const id = this.matriculaSeleccionada.id;
    const matricula = this.matriculas.find(m => m.id === id);

    if (matricula) {
      this.abrirDetalle(matricula);
    }
  }

  cerrarDetalle(): void {
    this.mostrarDetalle = false;
    this.cargandoDetalle = false;
    this.errorDetalle = '';
    this.matriculaSeleccionada = null;
    this.detalles = [];
  }

  // =====================================================
  // CAMBIAR ESTADO DE MATRÍCULA
  // =====================================================

  async cambiarEstadoMatricula(estado: EstadoMatricula): Promise<void> {
    if (!this.matriculaSeleccionada) {
      return;
    }

    const id = this.matriculaSeleccionada.id;

    if (estado === 'anulada' &&
        !confirm('¿Estás seguro de anular esta matrícula?')) {
      return;
    }

    this.guardando = true;

    try {
      const respuesta: any = await firstValueFrom(
        this.http.patch(`${this.api}/matriculas/${id}/estado`, {
          estado
        })
      );

      if (respuesta.estado !== 'success') {
        throw new Error(respuesta.mensaje || 'No se pudo cambiar el estado.');
      }

      this.mostrarMensaje(
        'Estado de matrícula actualizado correctamente.',
        'success'
      );

      await this.cargarMatriculas();
      await this.recargarDetalle(id);
    } catch (error) {
      this.mostrarMensaje(
        this.obtenerError(error, 'No se pudo cambiar el estado.'),
        'error'
      );
    } finally {
      this.guardando = false;
    }
  }

  // =====================================================
  // CAMBIAR ESTADO DE UN CURSO
  // =====================================================

  async cambiarEstadoDetalle(
    detalle: DetalleMatricula,
    estado: EstadoDetalle
  ): Promise<void> {
    if (!this.matriculaSeleccionada) {
      return;
    }

    const idMatricula = this.matriculaSeleccionada.id;

    this.guardando = true;

    try {
      const respuesta: any = await firstValueFrom(
        this.http.patch(
          `${this.api}/matriculas/${idMatricula}/detalles/${detalle.id}/estado`,
          { estado }
        )
      );

      if (respuesta.estado !== 'success') {
        throw new Error(
          respuesta.mensaje || 'No se pudo actualizar el estado del curso.'
        );
      }

      this.mostrarMensaje(
        'Estado del curso actualizado correctamente.',
        'success'
      );

      await this.cargarMatriculas();
      await this.recargarDetalle(idMatricula);
    } catch (error) {
      this.mostrarMensaje(
        this.obtenerError(error, 'No se pudo actualizar el curso.'),
        'error'
      );
      await this.recargarDetalle(idMatricula);
    } finally {
      this.guardando = false;
    }
  }

  // =====================================================
  // ACTUALIZAR DATOS
  // =====================================================

  private async cargarMatriculas(): Promise<void> {
    const r: any = await firstValueFrom(
      this.http.get(`${this.api}/matriculas`)
    );

    this.matriculas = (r.matriculas || []).map((m: any) => ({
      ...m,
      id: Number(m.id),
      estudiante_id: Number(m.estudiante_id),
      periodo_id: Number(m.periodo_id),
      cursos_inscritos: Number(m.cursos_inscritos || 0)
    }));
  }

  private async recargarDetalle(id: number): Promise<void> {
    const r: any = await firstValueFrom(
      this.http.get(`${this.api}/matriculas/${id}`)
    );

    if (r.estado === 'success' && r.matricula) {
      this.matriculaSeleccionada = {
        ...r.matricula,
        id: Number(r.matricula.id),
        estudiante_id: Number(r.matricula.estudiante_id),
        periodo_id: Number(r.matricula.periodo_id)
      };

      this.detalles = (r.detalles || []).map((d: any) => ({
        ...d,
        id: Number(d.id),
        curso_id: Number(d.curso_id),
        seccion_id: Number(d.seccion_id),
        capacidad: Number(d.capacidad),
        inscritos: Number(d.inscritos || 0)
      }));
    }
  }

  cerrarFormulario(): void {
  if (this.guardando) {
    return;
  }

  this.mostrarFormulario = false;
}

  // =====================================================
  // UTILIDADES
  // =====================================================

  nombreDia(numero: number): string {
    const dias = [
      '',
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo'
    ];

    return dias[numero] || 'Día no definido';
  }

  nombreEstado(estado: string): string {
    const nombres: Record<string, string> = {
      activa: 'Activa',
      anulada: 'Anulada',
      finalizada: 'Finalizada',
      inscrito: 'Inscrito',
      retirado: 'Retirado',
      aprobado: 'Aprobado',
      desaprobado: 'Desaprobado',
      activo: 'Activo',
      planificado: 'Planificado',
      cerrado: 'Cerrado'
    };

    return nombres[estado] || estado;
  }

  fecha(valor: string): string {
    if (!valor) {
      return '—';
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      return valor;
    }

    return fecha.toLocaleDateString('es-PE');
  }

  mostrarMensaje(
    texto: string,
    tipo: 'success' | 'error'
  ): void {
    this.mensaje = texto;
    this.tipoMensaje = tipo;
  }

  limpiarMensaje(): void {
    this.mensaje = '';
  }

  private obtenerError(error: any, mensaje: string): string {
    return error?.error?.mensaje ||
      error?.error?.message ||
      error?.message ||
      mensaje;
  }
}
