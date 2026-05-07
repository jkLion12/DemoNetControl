import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { MenuAccionesComponent, OpcionAccion } from '../../../../../app/compartido/componentes/menu-acciones/menu-acciones.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { Cliente } from '../../../../../app/core/modelos/cliente.model';
import { ClientesService } from '../../../../../app/core/servicios/clientes.service';
import { ExportacionService } from '../../../../../app/core/servicios/exportacion.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';
import { RegistroClienteComponent } from '../registro-cliente/registro-cliente.component';

@Component({
  selector: 'app-lista-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, IconoSvgComponent, RegistroClienteComponent, MenuAccionesComponent, TarjetaKpiComponent],
  templateUrl: './lista-clientes.component.html',
  styleUrl: './lista-clientes.component.css',
})
export class ListaClientesComponent {
  private readonly clientesService = inject(ClientesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly exportacion = inject(ExportacionService);
  private readonly fb = inject(FormBuilder);
  readonly accionesFila: OpcionAccion[] = [
    { id: 'ver', etiqueta: 'Ver detalles', icono: 'ojo' },
    { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    { id: 'eliminar', etiqueta: 'Eliminar', tono: 'peligro', icono: 'eliminar' },
  ];

  readonly clientes = signal<Cliente[]>([]);
  readonly modalAbierto = signal(false);
  readonly filtroModalAbierto = signal(false);
  readonly resumenAbierto = signal(true);
  readonly detalleAbierto = signal<Cliente | null>(null);
  readonly clienteEditando = signal<Cliente | null>(null);
  readonly pagina = signal(1);
  readonly porPagina = 8;
  readonly filtrosVersion = signal(0);
  filtro = '';
  readonly formularioFiltro = this.fb.nonNullable.group({
    sexo: [''],
    fechaDesde: [''],
    fechaHasta: [''],
    soloConGps: [false],
  });

  readonly filtrados = computed(() => {
    const termino = this.filtro.trim().toLowerCase();
    this.filtrosVersion();
    const filtros = this.formularioFiltro.getRawValue();

    return this.clientes().filter((cliente) => {
      const instalacionConGps = this.obtenerInstalacionConGps(cliente);
      const coincideBusqueda = !termino
        || [cliente.nombres, cliente.apellidos, cliente.dni, cliente.direccion, cliente.telefono]
          .join(' ')
          .toLowerCase()
          .includes(termino);

      const fechaRegistro = new Date(cliente.fechaRegistro);
      const coincideDesde = !filtros.fechaDesde || fechaRegistro >= new Date(`${filtros.fechaDesde}T00:00:00`);
      const coincideHasta = !filtros.fechaHasta || fechaRegistro <= new Date(`${filtros.fechaHasta}T23:59:59`);
      const coincideSexo = !filtros.sexo || (cliente.sexo ?? '') === filtros.sexo;
      const coincideGps = !filtros.soloConGps || !!instalacionConGps;

      return coincideBusqueda && coincideDesde && coincideHasta && coincideSexo && coincideGps;
    });
  });
  readonly resumen = computed(() => {
    const clientes = this.filtrados();
    return {
      total: clientes.length,
      masculinos: clientes.filter((item) => item.sexo === 'MASCULINO').length,
      femeninos: clientes.filter((item) => item.sexo === 'FEMENINO').length,
      otros: clientes.filter((item) => item.sexo === 'OTRO').length,
      sinSexo: clientes.filter((item) => !item.sexo).length,
      conGps: clientes.filter((item) => !!this.obtenerInstalacionConGps(item)).length,
    };
  });

  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / this.porPagina)));
  readonly paginaActual = computed(() => {
    const inicio = (this.pagina() - 1) * this.porPagina;
    return this.filtrados().slice(inicio, inicio + this.porPagina);
  });

  constructor() {
    this.cargarClientes();
    this.formularioFiltro.valueChanges.subscribe(() => this.filtrosVersion.update((valor) => valor + 1));
  }

  cargarClientes() {
    this.clientesService.listar().subscribe((clientes) => this.clientes.set(clientes));
  }

  anterior() {
    this.pagina.update((valor) => Math.max(1, valor - 1));
  }

  siguiente() {
    this.pagina.update((valor) => Math.min(this.totalPaginas(), valor + 1));
  }

  abrirModal() {
    this.clienteEditando.set(null);
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.clienteEditando.set(null);
  }

  abrirFiltro() {
    this.filtroModalAbierto.set(true);
  }

  cerrarFiltro() {
    this.filtroModalAbierto.set(false);
  }

  limpiarFiltro() {
    this.formularioFiltro.reset({
      sexo: '',
      fechaDesde: '',
      fechaHasta: '',
      soloConGps: false,
    });
  }

  actualizarBusqueda() {
    this.filtrosVersion.update((valor) => valor + 1);
  }

  recargarYcerrar() {
    this.cargarClientes();
    this.cerrarModal();
  }

  verDetalle(cliente: Cliente) {
    this.detalleAbierto.set(cliente);
  }

  cerrarDetalle() {
    this.detalleAbierto.set(null);
  }

  editar(cliente: Cliente) {
    this.clienteEditando.set(cliente);
    this.modalAbierto.set(true);
  }

  async eliminar(cliente: Cliente) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Eliminar cliente',
      descripcion: `Se eliminará el registro de ${cliente.nombres} ${cliente.apellidos}. Esta acción no se puede deshacer.`,
      etiquetaConfirmar: 'Eliminar cliente',
      peligroso: true,
    });
    if (!confirmado) return;
    this.clientesService.eliminar(cliente.id).subscribe({
      next: () => {
        this.cargarClientes();
        this.feedback.exito('Cliente eliminado', 'El registro salió correctamente del padrón operativo.');
      },
      error: () => this.feedback.error('No se pudo eliminar', 'Revisa si el cliente tiene instalaciones o incidencias asociadas.'),
    });
  }

  ejecutarAccion(accion: string, cliente: Cliente) {
    if (accion === 'ver') this.verDetalle(cliente);
    if (accion === 'editar') this.editar(cliente);
    if (accion === 'eliminar') void this.eliminar(cliente);
  }

  exportarExcel() {
    this.exportacion.exportarExcel(
      'clientes-netcontrol',
      this.filtrados().map((cliente) => {
        const instalacionConGps = this.obtenerInstalacionConGps(cliente);

        return {
        Cliente: `${cliente.nombres} ${cliente.apellidos}`,
        DNI: cliente.dni,
        Telefono: cliente.telefono,
        Sexo: cliente.sexo ?? 'Sin especificar',
        Direccion: cliente.direccion,
        Referencia: cliente.referencia ?? '',
        Latitud: instalacionConGps?.latitud ?? '',
        Longitud: instalacionConGps?.longitud ?? '',
        Registro: new Date(cliente.fechaRegistro).toLocaleString(),
        };
      }),
    );
  }

  exportarPdf() {
    this.exportacion.exportarPdf(
      'Listado de clientes',
      ['Cliente', 'DNI', 'Telefono', 'Sexo', 'Direccion', 'Registro'],
      this.filtrados().map((cliente) => [
        `${cliente.nombres} ${cliente.apellidos}`,
        cliente.dni,
        cliente.telefono,
        cliente.sexo ?? 'Sin especificar',
        cliente.direccion,
        new Date(cliente.fechaRegistro).toLocaleString(),
      ]),
      'clientes-netcontrol',
    );
  }

  obtenerInstalacionConGps(cliente: Cliente) {
    return [...(cliente.instalaciones ?? [])]
      .sort((a, b) => this.obtenerMarcaTiempo(b) - this.obtenerMarcaTiempo(a))
      .find((instalacion) => !!instalacion.latitud && !!instalacion.longitud);
  }

  obtenerMarcaTiempo(instalacion: NonNullable<Cliente['instalaciones']>[number]) {
    return new Date(instalacion.fechaInstalacion ?? instalacion.fechaProgramada ?? 0).getTime();
  }
}
