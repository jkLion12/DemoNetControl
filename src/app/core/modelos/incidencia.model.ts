export type PrioridadIncidencia = 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
export type EstadoIncidencia = 'PENDIENTE' | 'TOMADO' | 'EN_PROCESO' | 'RESUELTO';

export interface Incidencia {
  id: string;
  tipo: string;
  descripcion: string;
  prioridad: PrioridadIncidencia;
  estado: EstadoIncidencia;
  fechaReporte: string;
  fechaToma?: string | null;
  fechaSolucion?: string | null;
  fotoAntes?: string | null;
  fotoDespues?: string | null;
  observacionesSolucion?: string | null;
  cliente: {
    id: string;
    nombres: string;
    apellidos: string;
    direccion?: string;
  };
  tecnico?: {
    id: string;
    nombres: string;
    apellidos: string;
  } | null;
}
