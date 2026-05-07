import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, computed, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconoSvgComponent } from '../../../compartido/componentes/icono-svg/icono-svg.component';
import { RolUsuario } from '../../../core/modelos/usuario.model';

@Component({
  selector: 'app-barra-lateral',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, IconoSvgComponent],
  templateUrl: './barra-lateral.component.html',
  styleUrl: './barra-lateral.component.css',
})
export class BarraLateralComponent {
  readonly rol = input<RolUsuario>('TECNICO');
  readonly nombreUsuario = input('Usuario');
  readonly correoUsuario = input('');
  readonly abierto = input(false);
  @Output() readonly navegar = new EventEmitter<void>();
  readonly menuVisible = computed(() =>
    this.menu.filter((item) => !item.roles || item.roles.includes(this.rol())),
  );

  readonly menu = [
    { titulo: 'Dashboard', ruta: '/dashboard', icono: 'dashboard' },
    { titulo: 'Clientes', ruta: '/clientes', icono: 'clientes' },
    { titulo: 'Planes', ruta: '/planes', icono: 'moneda' },
    { titulo: 'Instalaciones', ruta: '/instalaciones', icono: 'instalaciones' },
    { titulo: 'Incidencias', ruta: '/incidencias', icono: 'incidencias' },
    { titulo: 'Cajas', ruta: '/cajas', icono: 'mapa' },
    { titulo: 'Mapa', ruta: '/mapa', icono: 'mapa' },
    { titulo: 'Reportes', ruta: '/reportes', icono: 'reportes' },
    { titulo: 'Usuarios', ruta: '/usuarios', icono: 'clientes', roles: ['ADMIN'] as RolUsuario[] },
  ];
}
