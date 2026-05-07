import { TipoServicio } from './instalacion.model';

export interface Plan {
  id: string;
  nombre: string;
  tipoServicio: TipoServicio;
  descripcion?: string | null;
  velocidadMegas?: number | null;
  canalesTv?: number | null;
  precio: string;
  activo: boolean;
}

