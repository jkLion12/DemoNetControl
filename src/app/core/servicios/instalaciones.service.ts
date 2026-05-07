import { Injectable, inject } from '@angular/core';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class InstalacionesService {
  private readonly demoData = inject(DemoDataService);

  listar() {
    return this.demoData.listarInstalaciones();
  }

  crear(payload: {
    clienteId: string;
    planId?: string;
    tipoServicio: 'INTERNET' | 'TV' | 'COMBO';
    planNombre?: string;
    precio: string;
    fechaProgramada?: string;
    fechaInstalacion?: string;
    estado?: 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
    tecnicoId?: string;
    cajaTomaId?: string;
    latitud?: string;
    longitud?: string;
    observaciones?: string;
  }) {
    return this.demoData.crearInstalacion(payload);
  }

  actualizar(
    id: string,
    payload: Partial<{
      clienteId: string;
      planId: string;
      tipoServicio: 'INTERNET' | 'TV' | 'COMBO';
      planNombre: string;
      precio: string;
      fechaProgramada: string;
      fechaInstalacion: string;
      estado: 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
      tecnicoId: string;
      cajaTomaId: string;
      latitud: string;
      longitud: string;
      observaciones: string;
    }>,
  ) {
    return this.demoData.actualizarInstalacion(id, payload);
  }

  subirArchivo(id: string, tipo: 'domicilio' | 'contrato' | 'boleta', archivo: File) {
    return this.demoData.subirArchivoInstalacion(id, tipo, archivo);
  }

  eliminar(id: string) {
    return this.demoData.eliminarInstalacion(id);
  }
}
