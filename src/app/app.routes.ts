import { Routes } from '@angular/router';
import { LoginComponent } from './caracteristicas/auth/paginas/login/login.component';
import { DashboardComponent } from './caracteristicas/dashboard/paginas/dashboard/dashboard.component';
import { ListaClientesComponent } from './caracteristicas/clientes/paginas/lista-clientes/lista-clientes.component';
import { RegistroClienteComponent } from './caracteristicas/clientes/paginas/registro-cliente/registro-cliente.component';
import { ListaInstalacionesComponent } from './caracteristicas/instalaciones/paginas/lista-instalaciones/lista-instalaciones.component';
import { ListaPlanesComponent } from './caracteristicas/planes/paginas/lista-planes/lista-planes.component';
import { ListaIncidenciasComponent } from './caracteristicas/incidencias/paginas/lista-incidencias/lista-incidencias.component';
import { MapaGeneralComponent } from './caracteristicas/mapa/paginas/mapa-general/mapa-general.component';
import { ReportesComponent } from './caracteristicas/reportes/paginas/reportes/reportes.component';
import { ListaUsuariosComponent } from './caracteristicas/usuarios/paginas/lista-usuarios/lista-usuarios.component';
import { ListaCajasComponent } from './caracteristicas/cajas/paginas/lista-cajas/lista-cajas.component';
import { authGuard } from './core/guardas/auth.guard';
import { ShellAppComponent } from './layout/componentes/shell-app/shell-app.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellAppComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'clientes', component: ListaClientesComponent },
      { path: 'clientes/nuevo', component: RegistroClienteComponent },
      { path: 'planes', component: ListaPlanesComponent },
      { path: 'instalaciones', component: ListaInstalacionesComponent },
      { path: 'incidencias', component: ListaIncidenciasComponent },
      { path: 'cajas', component: ListaCajasComponent },
      { path: 'mapa', component: MapaGeneralComponent },
      { path: 'reportes', component: ReportesComponent },
      { path: 'usuarios', component: ListaUsuariosComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
