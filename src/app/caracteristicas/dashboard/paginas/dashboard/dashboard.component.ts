import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ClientesService } from '../../../../../app/core/servicios/clientes.service';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { Cliente } from '../../../../../app/core/modelos/cliente.model';
import { Incidencia } from '../../../../../app/core/modelos/incidencia.model';
import { Instalacion } from '../../../../../app/core/modelos/instalacion.model';
import { ReportesService } from '../../../../../app/core/servicios/reportes.service';
import { IncidenciasService } from '../../../../../app/core/servicios/incidencias.service';
import { InstalacionesService } from '../../../../../app/core/servicios/instalaciones.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, TarjetaKpiComponent, IconoSvgComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly reportesService = inject(ReportesService);
  private readonly incidenciasService = inject(IncidenciasService);
  private readonly instalacionesService = inject(InstalacionesService);
  private readonly clientesService = inject(ClientesService);

  readonly clientes = signal<Cliente[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly instalaciones = signal<Instalacion[]>([]);
  readonly resumen = signal<{ instalaciones?: { ingresos_estimados?: number }; incidencias?: unknown; rendimientoTecnicos?: Array<{ tecnico: string; completadas: number; instalaciones: number }> } | null>(null);

  readonly agenda = [
    { titulo: 'Ruta de instalaciones zona este', descripcion: '5 altas nuevas con coordenadas capturadas.', hora: '08:00', color: 'bg-[#005F8D]' },
    { titulo: 'Incidencia de fibra cortada', descripcion: 'Cliente empresarial con prioridad urgente.', hora: '10:30', color: 'bg-rose-500' },
    { titulo: 'Activacion de combo hogar', descripcion: 'Firma digital pendiente y foto de fachada.', hora: '13:00', color: 'bg-emerald-500' },
  ];

  readonly clientesConGps = computed(() => this.clientes().filter((cliente) => this.clienteTieneGps(cliente)).length);
  readonly clientesSinGps = computed(() => this.clientes().length - this.clientesConGps());
  readonly incidenciasResueltas = computed(() => this.incidencias().filter((item) => item.estado === 'RESUELTO').length);
  readonly instalacionesPendientes = computed(() => this.instalaciones().filter((item) => item.estado === 'PENDIENTE').length);
  readonly porcentajeResolucion = computed(() => {
    const total = this.incidencias().length;
    return total ? Math.round((this.incidenciasResueltas() / total) * 100) : 0;
  });
  readonly porcentajeCobertura = computed(() => {
    const total = this.clientes().length;
    return total ? Math.round((this.clientesConGps() / total) * 100) : 0;
  });
  readonly resumenOperativo = computed(() => [
    { titulo: 'Clientes georreferenciados', valor: this.clientesConGps(), subtitulo: `${this.porcentajeCobertura()}% de la base con coordenadas listas`, icono: 'gps' },
    { titulo: 'Instalaciones por ejecutar', valor: this.instalacionesPendientes(), subtitulo: 'Ordenes listas para agenda tecnica', icono: 'instalaciones' },
    { titulo: 'Resolucion de soporte', valor: `${this.porcentajeResolucion()}%`, subtitulo: `${this.incidenciasResueltas()} incidencias ya cerradas`, icono: 'actividad' },
  ]);

  readonly instalacionesPorEstado = computed(() => {
    const total = Math.max(this.instalaciones().length, 1);
    const estados = ['PENDIENTE', 'INSTALADO', 'CANCELADO'] as const;
    return estados.map((estado) => {
      const cantidad = this.instalaciones().filter((item) => item.estado === estado).length;
      return {
        estado,
        cantidad,
        porcentaje: Math.round((cantidad / total) * 100),
        clase:
          estado === 'INSTALADO'
            ? 'bg-emerald-500'
            : estado === 'PENDIENTE'
              ? 'bg-amber-500'
              : 'bg-slate-400',
      };
    });
  });

  readonly incidenciasPorPrioridad = computed(() => {
    const prioridades = ['URGENTE', 'ALTA', 'MEDIA', 'BAJA'] as const;
    const maximo = Math.max(...prioridades.map((prioridad) => this.incidencias().filter((item) => item.prioridad === prioridad).length), 1);
    return prioridades.map((prioridad) => {
      const cantidad = this.incidencias().filter((item) => item.prioridad === prioridad).length;
      return {
        prioridad,
        cantidad,
        ancho: Math.max(12, Math.round((cantidad / maximo) * 100)),
      };
    });
  });

  readonly ingresosMensuales = computed(() => [
    { mes: 'Ene', valor: 28, monto: 'S/ 9.4k' },
    { mes: 'Feb', valor: 44, monto: 'S/ 12.8k' },
    { mes: 'Mar', valor: 36, monto: 'S/ 11.3k' },
    { mes: 'Abr', valor: 52, monto: 'S/ 14.9k' },
    { mes: 'May', valor: 61, monto: 'S/ 18.1k' },
    { mes: 'Jun', valor: 48, monto: 'S/ 15.6k' },
  ]);

  readonly tecnicos = computed(
    () =>
      this.resumen()?.rendimientoTecnicos?.map((item) => ({
        nombre: item.tecnico,
        valor: item.instalaciones ? Math.round((item.completadas / item.instalaciones) * 100) : 0,
      })) ?? [],
  );

  constructor() {
    this.clientesService.listar().subscribe((data) => this.clientes.set(data));
    this.reportesService.resumenGeneral().subscribe((data) => this.resumen.set(data as never));
    this.incidenciasService.listar().subscribe((data) => this.incidencias.set(data));
    this.instalacionesService.listar().subscribe((data) => this.instalaciones.set(data));
  }

  private clienteTieneGps(cliente: Cliente) {
    return (cliente.instalaciones ?? []).some((instalacion) => !!instalacion.latitud && !!instalacion.longitud);
  }
}
