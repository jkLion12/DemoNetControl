import { Component, EventEmitter, Output, input } from '@angular/core';
import { IconoSvgComponent } from '../../../compartido/componentes/icono-svg/icono-svg.component';

@Component({
  selector: 'app-barra-superior',
  standalone: true,
  imports: [IconoSvgComponent],
  templateUrl: './barra-superior.component.html',
  styleUrl: './barra-superior.component.css',
})
export class BarraSuperiorComponent {
  readonly titulo = input('Dashboard');
  readonly ubicacionActual = input('GPS no capturado');
  readonly temaOscuro = input(false);

  @Output() alternarMenu = new EventEmitter<void>();
  @Output() alternarTema = new EventEmitter<void>();
  @Output() cerrarSesion = new EventEmitter<void>();
}
