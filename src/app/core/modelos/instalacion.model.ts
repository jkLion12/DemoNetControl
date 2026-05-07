export type EstadoInstalacion = 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
export type TipoServicio = 'INTERNET' | 'TV' | 'COMBO';

export interface Instalacion {
  id: string;
  cliente: {
    id: string;
    nombres: string;
    apellidos: string;
    direccion?: string;
    telefono?: string;
  };
  tipoServicio: TipoServicio;
  planNombre?: string | null;
  precio: string;
  fechaProgramada?: string | null;
  fechaInstalacion?: string | null;
  estado: EstadoInstalacion;
  latitud?: string | null;
  longitud?: string | null;
  evidenciaFoto?: string | null;
  fotoContrato?: string | null;
  fotoBoleta?: string | null;
  tecnico?: {
    id: string;
    nombres: string;
    apellidos: string;
  } | null;
  cajaToma?: {
    id: string;
    codigo: string;
    nombre: string;
  } | null;
  observaciones?: string | null;
}
