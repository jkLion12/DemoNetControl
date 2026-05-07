export interface Cliente {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string;
  telefono: string;
  sexo?: 'MASCULINO' | 'FEMENINO' | 'OTRO' | null;
  direccion: string;
  distrito?: string | null;
  provincia?: string | null;
  departamento?: string | null;
  referencia?: string | null;
  instalaciones?: Array<{
    id: string;
    latitud?: string | null;
    longitud?: string | null;
    evidenciaFoto?: string | null;
    fotoContrato?: string | null;
    fotoBoleta?: string | null;
    estado?: 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
    fechaInstalacion?: string | null;
    fechaProgramada?: string | null;
  }>;
  fechaRegistro: string;
}
