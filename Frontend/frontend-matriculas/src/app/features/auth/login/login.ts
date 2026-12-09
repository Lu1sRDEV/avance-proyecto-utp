
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';

import {
  LucideGraduationCap,
  LucideMail,
  LucideLockKeyhole,
  LucideEye,
  LucideEyeOff,
  LucideAlertCircle,
  LucideLoaderCircle
} from '@lucide/angular';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideGraduationCap,
    LucideMail,
    LucideLockKeyhole,
    LucideEye,
    LucideEyeOff,
    LucideAlertCircle,
    LucideLoaderCircle
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  cargando = signal(false);
  mostrarPassword = signal(false);
  mensajeError = signal('');

  formulario = this.fb.nonNullable.group({
    correo: ['', [
      Validators.required,
      Validators.email
    ]],
    password: ['', [
      Validators.required
    ]]
  });

  iniciarSesion(): void {
    this.mensajeError.set('');

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.cargando.set(true);

    this.authService.login(this.formulario.getRawValue())
      .subscribe({
        next: (respuesta) => {
          this.cargando.set(false);

          if (respuesta.estado === 'correcto') {
            this.router.navigate(['/dashboard']);
          }
        },

        error: (error) => {
          this.cargando.set(false);

          this.mensajeError.set(
            error.error?.mensaje ||
            'No se pudo conectar con el servidor.'
          );
        }
      });
  }

  alternarPassword(): void {
    this.mostrarPassword.update(valor => !valor);
  }
}
