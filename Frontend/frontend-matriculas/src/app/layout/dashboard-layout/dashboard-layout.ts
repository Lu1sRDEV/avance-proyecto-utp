
import { Component, inject, signal } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import {
  LucideLayoutDashboard,
  LucideUsers,
  LucideGraduationCap,
  LucideSchool,
  LucideBookOpen,
  LucideClipboardList,
  LucideCalendarDays,
  LucidePanelsTopLeft,
  LucideClock3,
  LucideClipboardCheck,
  LucideMenu,
  LucideX,
  LucideLogOut,
  LucideLayers
} from '@lucide/angular';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,

    LucideLayoutDashboard,
    LucideUsers,
    LucideGraduationCap,
    LucideSchool,
    LucideBookOpen,
    LucideClipboardList,
    LucideCalendarDays,
    LucidePanelsTopLeft,
    LucideClock3,
    LucideClipboardCheck,
    LucideMenu,
    LucideX,
    LucideLogOut,
    LucideLayers
  ],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.css'
})
export class DashboardLayout {

  private authService = inject(AuthService);
  private router = inject(Router);

  menuAbierto = signal(false);

  usuario = this.authService.obtenerUsuario();

  alternarMenu(): void {
    this.menuAbierto.update(valor => !valor);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
