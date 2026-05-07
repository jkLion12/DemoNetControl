export interface CajaToma {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  latitud: string;
  longitud: string;
  estado: 'OPERATIVA' | 'MANTENIMIENTO' | 'INACTIVA';
  nivel: 'NIVEL_1' | 'NIVEL_2';
  capacidadMaxima: number;
  cajaPadre?: {
    id: string;
    codigo: string;
    nombre: string;
  } | null;
  instalaciones?: Array<{
    id: string;
    estado: 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
  }>;
}
