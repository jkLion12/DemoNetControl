import { Injectable, inject } from '@angular/core';
import { CajaToma } from '../modelos/caja-toma.model';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class CajasService {
  private readonly demoData = inject(DemoDataService);

  listar() {
    return this.demoData.listarCajas();
  }

  crear(payload: Partial<CajaToma> & { cajaPadreId?: string }) {
    return this.demoData.crearCaja(payload);
  }

  actualizar(id: string, payload: Partial<CajaToma> & { cajaPadreId?: string }) {
    return this.demoData.actualizarCaja(id, payload);
  }

  eliminar(id: string) {
    return this.demoData.eliminarCaja(id);
  }
}
