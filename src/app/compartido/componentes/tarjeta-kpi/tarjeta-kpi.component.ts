import { Component, input } from '@angular/core';
import { IconoSvgComponent } from '../icono-svg/icono-svg.component';

@Component({
  selector: 'app-tarjeta-kpi',
  standalone: true,
  imports: [IconoSvgComponent],
  templateUrl: './tarjeta-kpi.component.html',
  styleUrl: './tarjeta-kpi.component.css',
})
export class TarjetaKpiComponent {
  readonly titulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly descripcion = input('');
  readonly tendencia = input('Estable');
  readonly claseEstado = input('bg-sky-100/80 text-sky-900');
  readonly icono = input('dashboard');
  readonly claseIcono = input('bg-[#E1F5FE] text-[#005F8D]');
}
