
import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';


export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/dashboard-layout/dashboard-layout')
        .then(m => m.DashboardLayout),

    children: [

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard')
            .then(m => m.Dashboard)
      },

      {
  path: 'usuarios',
  loadComponent: () =>
    import('./features/usuarios/usuarios')
      .then(m => m.Usuarios)
},
{
        path: 'carreras',
        loadComponent: () =>
          import('./features/carreras/carreras')
            .then(m => m.Carreras)
      },
      {
        path: 'aulas',
        loadComponent: () =>
          import('./features/aulas/aulas')
            .then(m => m.Aulas)
      },

{
  path: 'cursos',
  loadComponent: () =>
    import('./features/cursos/cursos')
      .then(m => m.Cursos)
},
{
  path: 'planes-estudio',
  loadComponent: () =>
    import('./features/planes-estudio/planes-estudio')
      .then(m => m.PlanesEstudioComponent)
},

{
  path: 'periodos-academicos',
  loadComponent: () =>
    import('./features/periodos-academicos/periodos-academicos')
      .then(m => m.PeriodosAcademicosComponent)
},
{
  path: 'secciones',
  loadComponent: () =>
    import('./features/secciones/secciones')
      .then(m => m.SeccionesComponent)
},
{
  path: 'horarios',
  loadComponent: () =>
    import('./features/horarios/horarios')
      .then(m => m.HorariosComponent)
}
,
{
  path: 'matriculas',
  loadComponent: () =>
    import('./features/matriculas/matriculas')
      .then(m => m.MatriculasComponent)
}



    ]
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
