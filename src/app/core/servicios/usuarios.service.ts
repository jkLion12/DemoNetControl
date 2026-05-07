import { Injectable, inject } from '@angular/core';
import { UsuarioSesion } from '../modelos/usuario.model';
import { DemoDataService } from './demo-data.service';

export interface CrearUsuarioPayload {
  nombres: string;
  apellidos: string;
  email: string;
  telefono?: string;
  dni?: string;
  password: string;
  rol: 'ADMIN' | 'TECNICO';
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly demoData = inject(DemoDataService);

  listar() {
    return this.demoData.listarUsuarios();
  }

  buscarPorId(id: string) {
    return this.demoData.buscarUsuarioPorId(id);
  }

  crear(payload: CrearUsuarioPayload) {
    return this.demoData.crearUsuario(payload);
  }

  actualizar(id: string, payload: Partial<CrearUsuarioPayload & { estado: 'ACTIVO' | 'INACTIVO' }>) {
    return this.demoData.actualizarUsuario(id, payload);
  }

  eliminar(id: string) {
    return this.demoData.eliminarUsuario(id);
  }
}
