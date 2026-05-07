import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { Incidencia } from '../../../../../app/core/modelos/incidencia.model';
import { Instalacion } from '../../../../../app/core/modelos/instalacion.model';
import { ExportacionService } from '../../../../../app/core/servicios/exportacion.service';
import { IncidenciasService } from '../../../../../app/core/servicios/incidencias.service';
import { InstalacionesService } from '../../../../../app/core/servicios/instalaciones.service';
import { ResumenGeneral } from '../../../../../app/core/modelos/reporte.model';
import { ReportesService } from '../../../../../app/core/servicios/reportes.service';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, FormsModule, ReactiveFormsModule, IconoSvgComponent, TarjetaKpiComponent],
  templateUrl: './reportes.component.html',
  styleUrl: './reportes.component.css',
})
export class ReportesComponent {
  private readonly reportesService = inject(ReportesService);
  private readonly instalacionesService = inject(InstalacionesService);
  private readonly incidenciasService = inject(IncidenciasService);
  private readonly exportacion = inject(ExportacionService);
  private readonly fb = inject(FormBuilder);
  readonly resumen = signal<ResumenGeneral | null>(null);
  readonly instalaciones = signal<Instalacion[]>([]);
  readonly incidencias = signal<Incidencia[]>([]);
  readonly filtroModalAbierto = signal(false);
  readonly resumenAbierto = signal(true);
  readonly filtrosVersion = signal(0);
  readonly mostrarInstaladas = signal(true);
  readonly mostrarResueltas = signal(true);
  readonly formularioFiltro = this.fb.nonNullable.group({
    periodo: ['MES' as 'SEMANA' | 'MES' | 'ANIO' | 'RANGO'],
    fechaDesde: [''],
    fechaHasta: [''],
  });
  readonly instalacionesFiltradas = computed(() => {
    const filtros = this.formularioFiltro.getRawValue();
    this.filtrosVersion();
    return this.instalaciones().filter((item) => {
      if (!this.mostrarInstaladas() && item.estado === 'INSTALADO') return false;
      const fechaBase = item.fechaInstalacion || item.fechaProgramada;
      const fecha = fechaBase ? new Date(fechaBase) : null;
      const desde = !filtros.fechaDesde || (fecha && fecha >= new Date(`${filtros.fechaDesde}T00:00:00`));
      const hasta = !filtros.fechaHasta || (fecha && fecha <= new Date(`${filtros.fechaHasta}T23:59:59`));
      return desde && hasta;
    });
  });
  readonly incidenciasFiltradas = computed(() => {
    const filtros = this.formularioFiltro.getRawValue();
    this.filtrosVersion();
    return this.incidencias().filter((item) => {
      if (!this.mostrarResueltas() && item.estado === 'RESUELTO') return false;
      const fecha = new Date(item.fechaReporte);
      const desde = !filtros.fechaDesde || fecha >= new Date(`${filtros.fechaDesde}T00:00:00`);
      const hasta = !filtros.fechaHasta || fecha <= new Date(`${filtros.fechaHasta}T23:59:59`);
      return desde && hasta;
    });
  });
  readonly resumenFiltrado = computed(() => ({
    instalaciones: this.instalacionesFiltradas().length,
    pendientes: this.instalacionesFiltradas().filter((item) => item.estado === 'PENDIENTE').length,
    canceladas: this.instalacionesFiltradas().filter((item) => item.estado === 'CANCELADO').length,
    incidencias: this.incidenciasFiltradas().length,
    resueltas: this.incidenciasFiltradas().filter((item) => item.estado === 'RESUELTO').length,
    tomadas: this.incidenciasFiltradas().filter((item) => !!item.tecnico).length,
    ingresos: this.instalacionesFiltradas()
      .filter((item) => item.estado === 'INSTALADO')
      .reduce((total, item) => total + Number(item.precio || 0), 0),
  }));
  readonly instalacionesPorPeriodo = computed(() => {
    const periodo = this.formularioFiltro.controls.periodo.value;
    const mapa = new Map<string, { etiqueta: string; total: number; instaladas: number; pendientes: number; canceladas: number }>();

    this.instalacionesFiltradas().forEach((item) => {
      const fechaBase = item.fechaInstalacion || item.fechaProgramada;
      if (!fechaBase) return;
      const fecha = new Date(fechaBase);
      const clave = this.obtenerClavePeriodo(fecha, periodo);
      const actual = mapa.get(clave) ?? {
        etiqueta: this.obtenerEtiquetaPeriodo(fecha, periodo),
        total: 0,
        instaladas: 0,
        pendientes: 0,
        canceladas: 0,
      };
      actual.total += 1;
      if (item.estado === 'INSTALADO') actual.instaladas += 1;
      if (item.estado === 'PENDIENTE') actual.pendientes += 1;
      if (item.estado === 'CANCELADO') actual.canceladas += 1;
      mapa.set(clave, actual);
    });

    return [...mapa.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, valor]) => valor);
  });

  readonly incidenciasPorPeriodo = computed(() => {
    const periodo = this.formularioFiltro.controls.periodo.value;
    const mapa = new Map<string, { etiqueta: string; total: number; resueltas: number; tomadas: number }>();

    this.incidenciasFiltradas().forEach((item) => {
      const fecha = new Date(item.fechaReporte);
      const clave = this.obtenerClavePeriodo(fecha, periodo);
      const actual = mapa.get(clave) ?? {
        etiqueta: this.obtenerEtiquetaPeriodo(fecha, periodo),
        total: 0,
        resueltas: 0,
        tomadas: 0,
      };
      actual.total += 1;
      if (item.estado === 'RESUELTO') actual.resueltas += 1;
      if (item.tecnico) actual.tomadas += 1;
      mapa.set(clave, actual);
    });

    return [...mapa.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, valor]) => valor);
  });

  constructor() {
    this.reportesService.resumenGeneral().subscribe((respuesta) => this.resumen.set(respuesta));
    this.instalacionesService.listar().subscribe((items) => this.instalaciones.set(items));
    this.incidenciasService.listar().subscribe((items) => this.incidencias.set(items));
    this.formularioFiltro.valueChanges.subscribe(() => this.filtrosVersion.update((valor) => valor + 1));
  }

  abrirFiltro() {
    this.filtroModalAbierto.set(true);
  }

  cerrarFiltro() {
    this.filtroModalAbierto.set(false);
  }

  limpiarFiltro() {
    this.formularioFiltro.reset({ periodo: 'MES', fechaDesde: '', fechaHasta: '' });
  }

  exportarResumenPdf() {
    this.exportacion.exportarPdf(
      'Resumen de reportes',
      ['Modulo', 'Cliente/Tipo', 'Estado', 'Fecha', 'Tecnico'],
      [
        ...this.instalacionesFiltradas().map((item) => [
          'Instalacion',
          `${item.cliente.nombres} ${item.cliente.apellidos}`,
          item.estado,
          item.fechaInstalacion || item.fechaProgramada || '',
          item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
        ]),
        ...this.incidenciasFiltradas().map((item) => [
          'Incidencia',
          item.tipo,
          item.estado,
          item.fechaReporte,
          item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
        ]),
      ],
      'reportes-netcontrol',
    );
  }

  exportarResumenExcel() {
    this.exportacion.exportarExcel(
      'indicadores-netcontrol',
      [
        ...this.instalacionesFiltradas().map((item) => ({
          Modulo: 'Instalacion',
          Cliente: `${item.cliente.nombres} ${item.cliente.apellidos}`,
          Telefono: item.cliente.telefono ?? '',
          Direccion: item.cliente.direccion ?? '',
          Responsable: item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
          Estado: item.estado,
          Fecha: item.fechaInstalacion || item.fechaProgramada || '',
          Precio: item.precio,
        })),
        ...this.incidenciasFiltradas().map((item) => ({
          Modulo: 'Incidencia',
          Cliente: `${item.cliente.nombres} ${item.cliente.apellidos}`,
          Telefono: '',
          Direccion: item.cliente.direccion ?? '',
          Responsable: item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin tomar',
          Estado: item.estado,
          Fecha: item.fechaReporte,
          Precio: '',
        })),
      ],
    );
  }

  private obtenerClavePeriodo(fecha: Date, periodo: 'SEMANA' | 'MES' | 'ANIO' | 'RANGO') {
    if (periodo === 'ANIO') return `${fecha.getFullYear()}`;
    if (periodo === 'MES') return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
    if (periodo === 'SEMANA') {
      const lunes = new Date(fecha);
      const dia = lunes.getDay() || 7;
      lunes.setDate(lunes.getDate() - dia + 1);
      return `${lunes.getFullYear()}-W${String(this.obtenerNumeroSemana(lunes)).padStart(2, '0')}`;
    }
    return fecha.toISOString().slice(0, 10);
  }

  private obtenerEtiquetaPeriodo(fecha: Date, periodo: 'SEMANA' | 'MES' | 'ANIO' | 'RANGO') {
    if (periodo === 'ANIO') return `${fecha.getFullYear()}`;
    if (periodo === 'MES') return fecha.toLocaleDateString('es-PE', { month: 'short', year: 'numeric' });
    if (periodo === 'SEMANA') return `Semana ${this.obtenerNumeroSemana(fecha)} - ${fecha.getFullYear()}`;
    return fecha.toLocaleDateString('es-PE');
  }

  private obtenerNumeroSemana(fecha: Date) {
    const objetivo = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
    const dia = objetivo.getUTCDay() || 7;
    objetivo.setUTCDate(objetivo.getUTCDate() + 4 - dia);
    const inicioAnio = new Date(Date.UTC(objetivo.getUTCFullYear(), 0, 1));
    return Math.ceil((((objetivo.getTime() - inicioAnio.getTime()) / 86400000) + 1) / 7);
  }
}
