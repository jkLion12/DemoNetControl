import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/servicios/auth.service';
import { TemaService } from '../../../core/servicios/tema.service';
import { UiFeedbackService } from '../../../core/servicios/ui-feedback.service';
import { CentroAlertasComponent } from '../../../compartido/componentes/centro-alertas/centro-alertas.component';
import { IconoSvgComponent } from '../../../compartido/componentes/icono-svg/icono-svg.component';
import { BarraLateralComponent } from '../barra-lateral/barra-lateral.component';
import { BarraSuperiorComponent } from '../barra-superior/barra-superior.component';

@Component({
  selector: 'app-shell-app',
  standalone: true,
  imports: [RouterOutlet, BarraLateralComponent, BarraSuperiorComponent, CentroAlertasComponent, IconoSvgComponent],
  templateUrl: './shell-app.component.html',
  styleUrl: './shell-app.component.css',
})
export class ShellAppComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly feedback = inject(UiFeedbackService);
  readonly temaService = inject(TemaService);

  readonly menuMovilAbierto = signal(false);
  readonly rolActual = computed(() => this.authService.usuario()?.rol ?? 'TECNICO');
  readonly nombreUsuario = computed(() => {
    const usuario = this.authService.usuario();
    return usuario ? `${usuario.nombres} ${usuario.apellidos}` : 'Usuario';
  });
  readonly correoUsuario = computed(() => this.authService.usuario()?.email ?? '');
  readonly tituloActual = computed(() => {
    const url = this.router.url.split('?')[0];
    if (url.includes('clientes/nuevo')) return 'Registro de cliente';
    if (url.includes('clientes')) return 'Gestion de clientes';
    if (url.includes('instalaciones')) return 'Instalaciones';
    if (url.includes('planes')) return 'Planes';
    if (url.includes('incidencias')) return 'Incidencias';
    if (url.includes('cajas')) return 'Cajas de toma';
    if (url.includes('mapa')) return 'Mapa operativo';
    if (url.includes('reportes')) return 'Reportes';
    if (url.includes('usuarios')) return 'Usuarios';
    return 'Dashboard';
  });

  readonly ubicacionActual = 'Abancay, Apurimac';
  readonly autorSistema = 'Jack Edwin Huamani Aiquipa';
  readonly githubUrl = 'https://github.com/';
  readonly portafolioUrl = 'https://portfolio.example.com/';

  async cerrarSesion() {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Cerrar sesion',
      descripcion: 'Tu sesion actual se cerrara y volveras al acceso principal del sistema.',
      etiquetaConfirmar: 'Si, cerrar sesion',
    });
    if (!confirmado) return;
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }

  alternarMenu() {
    this.menuMovilAbierto.update((abierto) => !abierto);
  }

  alternarTema() {
    this.temaService.alternarTema();
  }

  cerrarMenu() {
    this.menuMovilAbierto.set(false);
  }
}
