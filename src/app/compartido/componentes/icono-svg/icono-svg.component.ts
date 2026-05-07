import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-icono-svg',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './icono-svg.component.html',
  styleUrl: './icono-svg.component.css',
})
export class IconoSvgComponent {
  readonly nombre = input.required<string>();
  readonly tamano = input(18);
  readonly clase = computed(() => '');
}
