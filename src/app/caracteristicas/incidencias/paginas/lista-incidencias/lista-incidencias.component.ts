import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { MenuAccionesComponent, OpcionAccion } from '../../../../../app/compartido/componentes/menu-acciones/menu-acciones.component';
import { OpcionBuscable, SelectorBuscableComponent } from '../../../../../app/compartido/componentes/selector-buscable/selector-buscable.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { Cliente } from '../../../../../app/core/modelos/cliente.model';
import { Incidencia } from '../../../../../app/core/modelos/incidencia.model';
import { UsuarioSesion } from '../../../../../app/core/modelos/usuario.model';
import { AuthService } from '../../../../../app/core/servicios/auth.service';
import { ClientesService } from '../../../../../app/core/servicios/clientes.service';
import { ExportacionService } from '../../../../../app/core/servicios/exportacion.service';
import { IncidenciasService } from '../../../../../app/core/servicios/incidencias.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';
import { UsuariosService } from '../../../../../app/core/servicios/usuarios.service';

@Component({
  selector: 'app-lista-incidencias',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, IconoSvgComponent, MenuAccionesComponent, TarjetaKpiComponent, SelectorBuscableComponent],
  templateUrl: './lista-incidencias.component.html',
  styleUrl: './lista-incidencias.component.css',
})
export class ListaIncidenciasComponent {
  private readonly fb = inject(FormBuilder);
  private readonly incidenciasService = inject(IncidenciasService);
  private readonly clientesService = inject(ClientesService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly authService = inject(AuthService);
  private readonly exportacion = inject(ExportacionService);
  private readonly feedback = inject(UiFeedbackService);

  readonly incidencias = signal<Incidencia[]>([]);
  readonly clientes = signal<Cliente[]>([]);
  readonly tecnicos = signal<UsuarioSesion[]>([]);
  readonly modalAbierto = signal(false);
  readonly modalFiltrosAbierto = signal(false);
  readonly detalleAbierto = signal<Incidencia | null>(null);
  readonly incidenciaEditando = signal<Incidencia | null>(null);
  readonly resumenAbierto = signal(true);
  readonly mensaje = signal('');
  filtro = '';
  readonly filtrosVersion = signal(0);
  readonly accionesFila: OpcionAccion[] = [
    { id: 'ver', etiqueta: 'Ver detalles', icono: 'ojo' },
    { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    { id: 'eliminar', etiqueta: 'Eliminar', tono: 'peligro', icono: 'eliminar' },
  ];
  readonly formulario = this.fb.group({
    clienteId: this.fb.nonNullable.control('', Validators.required),
    tecnicoId: this.fb.control<string | null>(null),
    tipo: this.fb.nonNullable.control('', Validators.required),
    descripcion: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(10)]),
    prioridad: this.fb.nonNullable.control<'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE'>('MEDIA', Validators.required),
    estado: this.fb.nonNullable.control<'PENDIENTE' | 'TOMADO' | 'EN_PROCESO' | 'RESUELTO'>('PENDIENTE', Validators.required),
    observacionesSolucion: this.fb.nonNullable.control(''),
  });
  readonly formularioFiltros = this.fb.group({
    periodo: this.fb.nonNullable.control<'TODOS' | 'HOY' | 'SEMANA' | 'MES' | 'RANGO'>('TODOS'),
    fechaDesde: this.fb.control<string | null>(null),
    fechaHasta: this.fb.control<string | null>(null),
    prioridad: this.fb.control<'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE' | ''>(''),
    estado: this.fb.control<'PENDIENTE' | 'TOMADO' | 'EN_PROCESO' | 'RESUELTO' | ''>(''),
  });
  readonly incidenciasPendientes = computed(() => this.incidencias().filter((item) => item.estado !== 'RESUELTO').length);
  readonly incidenciasUrgentes = computed(() => this.incidencias().filter((item) => item.prioridad === 'URGENTE').length);
  readonly esAdmin = computed(() => this.authService.usuario()?.rol === 'ADMIN');
  readonly esTecnico = computed(() => this.authService.usuario()?.rol === 'TECNICO');
  readonly incidenciasFiltradas = computed(() => {
    this.filtrosVersion();
    const termino = this.filtro.trim().toLowerCase();
    const filtros = this.formularioFiltros.getRawValue();
    return this.incidencias().filter((item) =>
      this.cumpleFiltroFecha(item.fechaReporte, filtros.periodo ?? 'TODOS', filtros.fechaDesde ?? null, filtros.fechaHasta ?? null)
      && (!filtros.prioridad || item.prioridad === filtros.prioridad)
      && (!filtros.estado || item.estado === filtros.estado)
      && (!termino
      || [
        item.tipo,
        item.descripcion,
        item.prioridad,
        item.estado,
        item.cliente.nombres,
        item.cliente.apellidos,
        item.tecnico?.nombres ?? '',
        item.tecnico?.apellidos ?? '',
      ].join(' ').toLowerCase().includes(termino)),
    );
  });
  readonly incidenciasAgrupadas = computed(() => {
    const grupos = new Map<string, { etiqueta: string; fecha: number; items: Incidencia[] }>();
    for (const incidencia of this.incidenciasFiltradas()) {
      const fecha = new Date(incidencia.fechaReporte);
      const llave = `${fecha.getFullYear()}-${fecha.getMonth()}-${fecha.getDate()}`;
      const existente = grupos.get(llave);
      if (existente) {
        existente.items.push(incidencia);
        continue;
      }
      grupos.set(llave, {
        fecha: new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime(),
        etiqueta: this.formatearFechaGrupo(fecha),
        items: [incidencia],
      });
    }

    return Array.from(grupos.values())
      .sort((a, b) => b.fecha - a.fecha)
      .map((grupo) => ({
        etiqueta: this.capitalizar(grupo.etiqueta),
        items: grupo.items.sort((a, b) => new Date(b.fechaReporte).getTime() - new Date(a.fechaReporte).getTime()),
      }));
  });
  readonly resumenFiltros = computed(() => {
    const filtros = this.formularioFiltros.getRawValue();
    const partes: string[] = [];
    if (filtros.periodo && filtros.periodo !== 'TODOS') {
      partes.push(
        {
          HOY: 'Hoy',
          SEMANA: 'Esta semana',
          MES: 'Este mes',
          RANGO: 'Rango personalizado',
        }[filtros.periodo] ?? 'Periodo',
      );
    }
    if (filtros.prioridad) partes.push(`Prioridad ${filtros.prioridad.toLowerCase()}`);
    if (filtros.estado) partes.push(`Estado ${filtros.estado.toLowerCase().replace('_', ' ')}`);
    return partes.join(' · ');
  });
  readonly opcionesClientes = computed<OpcionBuscable[]>(() =>
    this.clientes().map((cliente) => ({
      id: cliente.id,
      etiqueta: `${cliente.nombres} ${cliente.apellidos}`,
      descripcion: `${cliente.dni} | ${cliente.direccion}`,
    })),
  );
  readonly opcionesTecnicos = computed<OpcionBuscable[]>(() =>
    this.tecnicos().map((tecnico) => ({
      id: tecnico.id,
      etiqueta: `${tecnico.nombres} ${tecnico.apellidos}`,
      descripcion: tecnico.email,
    })),
  );

  constructor() {
    this.cargarIncidencias();
    this.cargarClientes();
    this.cargarTecnicos();
  }

  cargarIncidencias() {
    this.incidenciasService.listar().subscribe((items) => this.incidencias.set(items));
  }

  cargarClientes() {
    this.clientesService.listar().subscribe((items) => this.clientes.set(items));
  }

  cargarTecnicos() {
    this.usuariosService.listar().subscribe((items) => this.tecnicos.set(items.filter((usuario) => usuario.rol === 'TECNICO')));
  }

  actualizarBusqueda() {
    this.filtrosVersion.update((valor) => valor + 1);
  }

  abrirFiltros() {
    this.modalFiltrosAbierto.set(true);
  }

  cerrarFiltros() {
    this.modalFiltrosAbierto.set(false);
  }

  aplicarFiltros() {
    this.filtrosVersion.update((valor) => valor + 1);
    this.cerrarFiltros();
  }

  limpiarFiltros() {
    this.formularioFiltros.reset({
      periodo: 'TODOS',
      fechaDesde: null,
      fechaHasta: null,
      prioridad: '',
      estado: '',
    });
    this.filtrosVersion.update((valor) => valor + 1);
  }

  clasePrioridad(prioridad: string) {
    return {
      'bg-slate-100 text-slate-700': prioridad === 'BAJA',
      'bg-amber-50 text-amber-700': prioridad === 'MEDIA',
      'bg-orange-50 text-orange-700': prioridad === 'ALTA',
      'bg-rose-50 text-rose-700': prioridad === 'URGENTE',
    };
  }

  claseTarjeta(prioridad: string) {
    return {
      'border-slate-200 bg-white': prioridad === 'BAJA',
      'border-amber-200/80 bg-white': prioridad === 'MEDIA',
      'border-orange-200/80 bg-white': prioridad === 'ALTA',
      'border-rose-200/80 bg-white': prioridad === 'URGENTE',
    };
  }

  claseEncabezado(prioridad: string) {
    return {
      'from-slate-100 via-slate-50 to-white': prioridad === 'BAJA',
      'from-amber-100 via-amber-50 to-white': prioridad === 'MEDIA',
      'from-orange-100 via-orange-50 to-white': prioridad === 'ALTA',
      'from-rose-100 via-rose-50 to-white': prioridad === 'URGENTE',
    };
  }

  abrirCrear() {
    this.incidenciaEditando.set(null);
    this.modalAbierto.set(true);
    this.mensaje.set('');
    this.formulario.reset({
      clienteId: '',
      tecnicoId: null,
      tipo: '',
      descripcion: '',
      prioridad: 'MEDIA',
      estado: 'PENDIENTE',
      observacionesSolucion: '',
    });
  }

  abrirEditar(incidencia: Incidencia) {
    this.incidenciaEditando.set(incidencia);
    this.modalAbierto.set(true);
    this.mensaje.set('');
    this.formulario.reset({
      clienteId: incidencia.cliente.id,
      tecnicoId: incidencia.tecnico?.id ?? null,
      tipo: incidencia.tipo,
      descripcion: incidencia.descripcion,
      prioridad: incidencia.prioridad,
      estado: incidencia.estado,
      observacionesSolucion: incidencia.observacionesSolucion ?? '',
    });
  }

  verDetalle(incidencia: Incidencia) {
    this.detalleAbierto.set(incidencia);
  }

  cerrarDetalle() {
    this.detalleAbierto.set(null);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.incidenciaEditando.set(null);
    this.formulario.reset({
      clienteId: '',
      tecnicoId: null,
      tipo: '',
      descripcion: '',
      prioridad: 'MEDIA',
      estado: 'PENDIENTE',
      observacionesSolucion: '',
    });
    this.mensaje.set('');
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    const esEdicion = !!this.incidenciaEditando();
    const confirmado = await this.feedback.confirmar({
      titulo: esEdicion ? 'Actualizar incidencia' : 'Registrar incidencia',
      descripcion: esEdicion
        ? 'Se guardaran los cambios de esta incidencia en la base de datos.'
        : 'Se registrara una nueva incidencia y quedara disponible en el panel operativo.',
      etiquetaConfirmar: esEdicion ? 'Si, actualizar incidencia' : 'Si, registrar incidencia',
    });
    if (!confirmado) return;

    const request = esEdicion
      ? this.incidenciasService.actualizar(this.incidenciaEditando()!.id, valores)
      : this.incidenciasService.crear({
          clienteId: valores.clienteId,
          tipo: valores.tipo,
          descripcion: valores.descripcion,
          prioridad: valores.prioridad,
        });

    request.subscribe({
      next: () => {
        this.mensaje.set(esEdicion ? 'Incidencia actualizada correctamente.' : 'Incidencia registrada correctamente.');
        this.cargarIncidencias();
        this.feedback.exito(
          esEdicion ? 'Incidencia actualizada' : 'Incidencia registrada',
          esEdicion ? 'Los cambios ya quedaron reflejados en mesa de ayuda.' : 'La nueva incidencia ya quedo disponible para atencion.',
        );
        setTimeout(() => this.cerrarModal(), 650);
      },
      error: (error: HttpErrorResponse) => {
        const detalle = Array.isArray(error.error?.message)
          ? error.error.message.join(', ')
          : typeof error.error?.message === 'string'
            ? error.error.message
            : 'No se pudo guardar la incidencia.';
        this.mensaje.set(detalle);
        this.feedback.error('No se pudo guardar', detalle);
      },
    });
  }

  async eliminar(incidencia: Incidencia) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Eliminar incidencia',
      descripcion: `Se eliminara la incidencia "${incidencia.tipo}" del cliente ${incidencia.cliente.nombres} ${incidencia.cliente.apellidos}.`,
      etiquetaConfirmar: 'Eliminar incidencia',
      peligroso: true,
    });
    if (!confirmado) return;

    this.incidenciasService.eliminar(incidencia.id).subscribe({
      next: () => {
        this.cargarIncidencias();
        this.feedback.exito('Incidencia eliminada', 'La incidencia fue retirada del panel operativo.');
      },
      error: () => this.feedback.error('No se pudo eliminar', 'La incidencia no pudo retirarse en este momento.'),
    });
  }

  async tomar(incidencia: Incidencia) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Tomar incidencia',
      descripcion: `Quieres tomar la incidencia "${incidencia.tipo}" de ${incidencia.cliente.nombres} ${incidencia.cliente.apellidos}?`,
      etiquetaConfirmar: 'Si, tomar incidencia',
    });
    if (!confirmado) return;

    this.incidenciasService.tomar(incidencia.id).subscribe({
      next: () => {
        this.cargarIncidencias();
        this.feedback.exito('Incidencia tomada', 'La incidencia ya quedo asignada al tecnico actual.');
      },
      error: (error: HttpErrorResponse) => {
        const detalle = typeof error.error?.message === 'string' ? error.error.message : 'No se pudo tomar la incidencia.';
        this.feedback.error('No se pudo tomar', detalle);
      },
    });
  }

  async resolver(incidencia: Incidencia) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Cerrar incidencia',
      descripcion: `Quieres marcar como resuelta la incidencia "${incidencia.tipo}"?`,
      etiquetaConfirmar: 'Si, cerrar incidencia',
    });
    if (!confirmado) return;

    this.incidenciasService
      .resolver(incidencia.id, { observacionesSolucion: 'Resuelta desde panel operativo.' })
      .subscribe({
        next: () => {
          this.cargarIncidencias();
          this.feedback.exito('Incidencia resuelta', 'La incidencia ya figura como atendida.');
        },
        error: () => this.feedback.error('No se pudo resolver', 'Intenta nuevamente o revisa el estado actual de la incidencia.'),
      });
  }

  ejecutarAccion(accion: string, incidencia: Incidencia) {
    if (accion === 'ver') this.verDetalle(incidencia);
    if (accion === 'editar') this.abrirEditar(incidencia);
    if (accion === 'eliminar') void this.eliminar(incidencia);
  }

  exportarExcel() {
    this.exportacion.exportarExcel('incidencias-netcontrol', this.incidenciasFiltradas().map((item) => ({
      Tipo: item.tipo,
      Cliente: `${item.cliente.nombres} ${item.cliente.apellidos}`,
      Prioridad: item.prioridad,
      Estado: item.estado,
      Tecnico: item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
      Reporte: new Date(item.fechaReporte).toLocaleString(),
      Descripcion: item.descripcion,
    })));
  }

  exportarPdf() {
    this.exportacion.exportarPdf(
      'Listado de incidencias',
      ['Tipo', 'Cliente', 'Prioridad', 'Estado', 'Tecnico', 'Reporte'],
      this.incidenciasFiltradas().map((item) => [
        item.tipo,
        `${item.cliente.nombres} ${item.cliente.apellidos}`,
        item.prioridad,
        item.estado,
        item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
        new Date(item.fechaReporte).toLocaleString(),
      ]),
      'incidencias-netcontrol',
    );
  }

  seleccionarCliente(clienteId: string | null) {
    this.formulario.patchValue({ clienteId: clienteId ?? '' });
  }

  seleccionarTecnico(tecnicoId: string | null) {
    this.formulario.patchValue({ tecnicoId });
  }

  incidenciaAsignadaAMi(incidencia: Incidencia) {
    const usuario = this.authService.usuario();
    return !!usuario && usuario.rol === 'TECNICO' && incidencia.tecnico?.id === usuario.id;
  }

  private cumpleFiltroFecha(fechaValor: string, periodo: 'TODOS' | 'HOY' | 'SEMANA' | 'MES' | 'RANGO', desde: string | null, hasta: string | null) {
    const fecha = new Date(fechaValor);
    const hoy = new Date();
    const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    const inicioFecha = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());

    if (periodo === 'HOY') {
      return inicioFecha.getTime() === inicioHoy.getTime();
    }

    if (periodo === 'SEMANA') {
      const dia = inicioHoy.getDay();
      const desplazamiento = dia === 0 ? 6 : dia - 1;
      const inicioSemana = new Date(inicioHoy);
      inicioSemana.setDate(inicioHoy.getDate() - desplazamiento);
      const finSemana = new Date(inicioSemana);
      finSemana.setDate(inicioSemana.getDate() + 6);
      return inicioFecha >= inicioSemana && inicioFecha <= finSemana;
    }

    if (periodo === 'MES') {
      return fecha.getFullYear() === hoy.getFullYear() && fecha.getMonth() === hoy.getMonth();
    }

    if (periodo === 'RANGO') {
      const fechaDesde = desde ? new Date(desde) : null;
      const fechaHasta = hasta ? new Date(hasta) : null;
      if (fechaDesde) fechaDesde.setHours(0, 0, 0, 0);
      if (fechaHasta) fechaHasta.setHours(23, 59, 59, 999);
      return (!fechaDesde || fecha >= fechaDesde) && (!fechaHasta || fecha <= fechaHasta);
    }

    return true;
  }

  private capitalizar(texto: string) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  private formatearFechaGrupo(fecha: Date) {
    return new Intl.DateTimeFormat('es-PE', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(fecha);
  }
}
