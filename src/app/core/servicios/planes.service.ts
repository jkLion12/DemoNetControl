import { Injectable, inject } from '@angular/core';
import { Plan } from '../modelos/plan.model';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class PlanesService {
  private readonly demoData = inject(DemoDataService);

  listar() {
    return this.demoData.listarPlanes();
  }

  crear(payload: Partial<Plan>) {
    return this.demoData.crearPlan(payload);
  }

  actualizar(id: string, payload: Partial<Plan>) {
    return this.demoData.actualizarPlan(id, payload);
  }

  eliminar(id: string) {
    return this.demoData.eliminarPlan(id);
  }
}
