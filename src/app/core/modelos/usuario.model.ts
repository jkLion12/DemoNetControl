export type RolUsuario = 'ADMIN' | 'TECNICO';

export interface UsuarioSesion {
  id: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono?: string | null;
  dni?: string | null;
  rol: RolUsuario;
  estado?: 'ACTIVO' | 'INACTIVO';
  passwordVisibleAdmin?: string | null;
}
