import { Injectable, inject } from '@angular/core';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class IncidenciasService {
  private readonly demoData = inject(DemoDataService);

  listar() {
    return this.demoData.listarIncidencias();
  }

  crear(payload: {
    clienteId: string;
    tipo: string;
    descripcion: string;
    prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
  }) {
    return this.demoData.crearIncidencia(payload);
  }

  actualizar(
    id: string,
    payload: Partial<{
      clienteId: string;
      tecnicoId: string | null;
      tipo: string;
      descripcion: string;
      prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
      estado: 'PENDIENTE' | 'TOMADO' | 'EN_PROCESO' | 'RESUELTO';
      fotoAntes: string;
      fotoDespues: string;
      observacionesSolucion: string;
    }>,
  ) {
    return this.demoData.actualizarIncidencia(id, payload);
  }

  tomar(id: string) {
    return this.demoData.tomarIncidencia(id);
  }

  resolver(id: string, payload: { fotoDespues?: string; observacionesSolucion?: string }) {
    return this.demoData.resolverIncidencia(id, payload);
  }

  eliminar(id: string) {
    return this.demoData.eliminarIncidencia(id);
  }
}
