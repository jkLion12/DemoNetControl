import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { UiFeedbackService } from '../../../core/servicios/ui-feedback.service';
import { IconoSvgComponent } from '../icono-svg/icono-svg.component';

@Component({
  selector: 'app-centro-alertas',
  standalone: true,
  imports: [CommonModule, IconoSvgComponent],
  templateUrl: './centro-alertas.component.html',
  styleUrl: './centro-alertas.component.css',
})
export class CentroAlertasComponent {
  readonly feedback = inject(UiFeedbackService);
}
