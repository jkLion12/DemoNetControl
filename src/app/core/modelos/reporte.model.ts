export interface ResumenGeneral {
  instalaciones: {
    total: number;
    instaladas: number;
    ingresos_estimados: number;
  };
  incidencias: {
    total: number;
    pendientes: number;
    resueltas: number;
  };
  rendimientoTecnicos: Array<{
    tecnico: string;
    instalaciones: number;
    completadas: number;
  }>;
}

