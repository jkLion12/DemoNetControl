import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { IconoSvgComponent } from '../icono-svg/icono-svg.component';

export interface OpcionAccion {
  id: string;
  etiqueta: string;
  tono?: 'normal' | 'peligro';
  icono?: string;
}

@Component({
  selector: 'app-menu-acciones',
  standalone: true,
  imports: [CommonModule, IconoSvgComponent, MatButtonModule, MatMenuModule],
  templateUrl: './menu-acciones.component.html',
  styleUrl: './menu-acciones.component.css',
})
export class MenuAccionesComponent {
  readonly opciones = input.required<OpcionAccion[]>();
  readonly etiqueta = input('Abrir acciones');
  readonly seleccionado = output<string>();

  elegir(id: string) {
    this.seleccionado.emit(id);
  }
}
