
import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

import {
  LucideUsers,
  LucideGraduationCap,
  LucideBookOpen,
  LucideClipboardCheck,
  LucideSchool,
  LucideCalendarDays,
  LucideRefreshCw,
  LucideCircleAlert
} from '@lucide/angular';

import {
  DashboardService,
  DashboardResumen,
  PeriodoAcademico,
  UltimaMatricula
} from '../../core/services/dashboard.service';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    LucideUsers,
    LucideGraduationCap,
    LucideBookOpen,
    LucideClipboardCheck,
    LucideSchool,
    LucideCalendarDays,
    LucideRefreshCw,
    LucideCircleAlert
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);

  usuario = this.authService.obtenerUsuario();

  cargando = signal(true);
  mensajeError = signal('');

  resumen = signal<DashboardResumen | null>(null);
  periodoActivo = signal<PeriodoAcademico | null>(null);
  ultimasMatriculas = signal<UltimaMatricula[]>([]);

  ngOnInit(): void {
    this.cargarResumen();
  }

  cargarResumen(): void {

    this.cargando.set(true);
    this.mensajeError.set('');

    this.dashboardService.obtenerResumen().subscribe({

      next: (respuesta) => {

        this.resumen.set(respuesta.resumen);
        this.periodoActivo.set(respuesta.periodo_activo);
        this.ultimasMatriculas.set(respuesta.ultimas_matriculas);

        this.cargando.set(false);
      },

      error: (error) => {

        console.error('Error al cargar el dashboard:', error);

        this.mensajeError.set(
          error.status === 401
            ? 'Tu sesión ha expirado. Inicia sesión nuevamente.'
            : 'No se pudo cargar la información del dashboard.'
        );

        this.cargando.set(false);
      }

    });
  }

}
