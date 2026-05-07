import { Injectable, inject } from '@angular/core';
import { Cliente } from '../modelos/cliente.model';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly demoData = inject(DemoDataService);

  listar() {
    return this.demoData.listarClientes();
  }

  crear(payload: Partial<Cliente>) {
    return this.demoData.crearCliente(payload);
  }

  actualizar(id: string, payload: Partial<Cliente>) {
    return this.demoData.actualizarCliente(id, payload);
  }

  eliminar(id: string) {
    return this.demoData.eliminarCliente(id);
  }

  buscarPorId(id: string) {
    return this.demoData.buscarClientePorId(id);
  }
}
