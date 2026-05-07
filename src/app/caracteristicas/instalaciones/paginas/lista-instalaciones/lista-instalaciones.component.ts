import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { MenuAccionesComponent, OpcionAccion } from '../../../../../app/compartido/componentes/menu-acciones/menu-acciones.component';
import { OpcionBuscable, SelectorBuscableComponent } from '../../../../../app/compartido/componentes/selector-buscable/selector-buscable.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { CajaToma } from '../../../../../app/core/modelos/caja-toma.model';
import { Cliente } from '../../../../../app/core/modelos/cliente.model';
import { Instalacion } from '../../../../../app/core/modelos/instalacion.model';
import { Plan } from '../../../../../app/core/modelos/plan.model';
import { UsuarioSesion } from '../../../../../app/core/modelos/usuario.model';
import { AuthService } from '../../../../../app/core/servicios/auth.service';
import { CajasService } from '../../../../../app/core/servicios/cajas.service';
import { ClientesService } from '../../../../../app/core/servicios/clientes.service';
import { ExportacionService } from '../../../../../app/core/servicios/exportacion.service';
import { InstalacionesService } from '../../../../../app/core/servicios/instalaciones.service';
import { PlanesService } from '../../../../../app/core/servicios/planes.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';
import { UsuariosService } from '../../../../../app/core/servicios/usuarios.service';

@Component({
  selector: 'app-lista-instalaciones',
  standalone: true,
  imports: [CommonModule, DatePipe, CurrencyPipe, FormsModule, ReactiveFormsModule, IconoSvgComponent, MenuAccionesComponent, TarjetaKpiComponent, SelectorBuscableComponent],
  templateUrl: './lista-instalaciones.component.html',
  styleUrl: './lista-instalaciones.component.css',
})
export class ListaInstalacionesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly instalacionesService = inject(InstalacionesService);
  private readonly clientesService = inject(ClientesService);
  private readonly planesService = inject(PlanesService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly cajasService = inject(CajasService);
  private readonly exportacion = inject(ExportacionService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);
  readonly accionesFila: OpcionAccion[] = [
    { id: 'ver', etiqueta: 'Ver detalles', icono: 'ojo' },
    { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    { id: 'eliminar', etiqueta: 'Eliminar', tono: 'peligro', icono: 'eliminar' },
  ];

  readonly instalaciones = signal<Instalacion[]>([]);
  readonly clientes = signal<Cliente[]>([]);
  readonly planes = signal<Plan[]>([]);
  readonly tecnicos = signal<UsuarioSesion[]>([]);
  readonly cajas = signal<CajaToma[]>([]);
  readonly modalAbierto = signal(false);
  readonly detalleAbierto = signal<Instalacion | null>(null);
  readonly instalacionEditando = signal<Instalacion | null>(null);
  readonly filtroModalAbierto = signal(false);
  readonly resumenAbierto = signal(true);
  readonly mensaje = signal('');
  readonly filtrosVersion = signal(0);
  readonly archivosSeleccionados = signal<{
    domicilio: File | null;
    contrato: File | null;
    boleta: File | null;
  }>({ domicilio: null, contrato: null, boleta: null });
  readonly vistasPrevias = signal<{
    domicilio: string | null;
    contrato: string | null;
    boleta: string | null;
  }>({ domicilio: null, contrato: null, boleta: null });
  filtro = '';
  private readonly urlsTemporales: string[] = [];
  readonly formularioFiltro = this.fb.nonNullable.group({
    estado: [''],
    fechaDesde: [''],
    fechaHasta: [''],
  });

  readonly formulario = this.fb.group({
    clienteId: this.fb.nonNullable.control('', Validators.required),
    planId: this.fb.nonNullable.control(''),
    tipoServicio: this.fb.nonNullable.control<'INTERNET' | 'TV' | 'COMBO'>('INTERNET', Validators.required),
    precio: this.fb.nonNullable.control('', Validators.required),
    fechaProgramada: this.fb.nonNullable.control(''),
    tecnicoId: this.fb.nonNullable.control(''),
    cajaTomaId: this.fb.nonNullable.control(''),
    latitud: this.fb.nonNullable.control(''),
    longitud: this.fb.nonNullable.control(''),
    observaciones: this.fb.nonNullable.control(''),
  });
  readonly instalacionesFiltradas = computed(() => {
    const termino = this.filtro.trim().toLowerCase();
    this.filtrosVersion();
    const filtros = this.formularioFiltro.getRawValue();
    return this.instalaciones().filter((instalacion) => {
      const fecha = instalacion.fechaInstalacion || instalacion.fechaProgramada;
      const fechaBase = fecha ? new Date(fecha) : null;
      const coincideBusqueda = !termino || [
        instalacion.cliente.nombres,
        instalacion.cliente.apellidos,
        instalacion.planNombre ?? '',
        instalacion.tipoServicio,
        instalacion.tecnico?.nombres ?? '',
        instalacion.tecnico?.apellidos ?? '',
      ].join(' ').toLowerCase().includes(termino);
      const coincideEstado = !filtros.estado || instalacion.estado === filtros.estado;
      const coincideDesde = !filtros.fechaDesde || (fechaBase && fechaBase >= new Date(`${filtros.fechaDesde}T00:00:00`));
      const coincideHasta = !filtros.fechaHasta || (fechaBase && fechaBase <= new Date(`${filtros.fechaHasta}T23:59:59`));
      return coincideBusqueda && coincideEstado && coincideDesde && coincideHasta;
    });
  });
  readonly resumen = computed(() => {
    const items = this.instalacionesFiltradas();
    const total = items.length;
    const instalados = items.filter((item) => item.estado === 'INSTALADO').length;
    const pendientes = items.filter((item) => item.estado === 'PENDIENTE').length;
    const cancelados = items.filter((item) => item.estado === 'CANCELADO').length;
    const porcentajeInstalado = total ? Math.round((instalados / total) * 100) : 0;
    const porcentajePendiente = total ? Math.round((pendientes / total) * 100) : 0;
    const porcentajeCancelado = total ? Math.round((cancelados / total) * 100) : 0;
    return { total, instalados, pendientes, cancelados, porcentajeInstalado, porcentajePendiente, porcentajeCancelado };
  });
  readonly opcionesClientes = computed<OpcionBuscable[]>(() =>
    this.clientes().map((cliente) => ({
      id: cliente.id,
      etiqueta: `${cliente.nombres} ${cliente.apellidos}`,
      descripcion: `${cliente.dni} | ${cliente.direccion}`,
    })),
  );
  readonly opcionesPlanes = computed<OpcionBuscable[]>(() =>
    this.planes().map((plan) => ({
      id: plan.id,
      etiqueta: `${plan.nombre} (${plan.tipoServicio})`,
      descripcion: `Precio referencial S/ ${plan.precio}`,
    })),
  );
  readonly opcionesTecnicos = computed<OpcionBuscable[]>(() =>
    this.tecnicos().map((tecnico) => ({
      id: tecnico.id,
      etiqueta: `${tecnico.nombres} ${tecnico.apellidos}`,
      descripcion: tecnico.email,
    })),
  );
  readonly opcionesCajas = computed<OpcionBuscable[]>(() =>
    this.cajas().map((caja) => ({
      id: caja.id,
      etiqueta: `${caja.codigo} - ${caja.nombre}`,
      descripcion: `${caja.nivel} | ${this.obtenerOcupacionCaja(caja)}/${caja.capacidadMaxima} clientes`,
    })),
  );
  readonly esTecnico = computed(() => this.authService.usuario()?.rol === 'TECNICO');

  constructor() {
    this.cargarTodo();
    this.formularioFiltro.valueChanges.subscribe(() => this.filtrosVersion.update((valor) => valor + 1));
  }

  claseEstado(estado: string) {
    return {
      'bg-amber-50 text-amber-700': estado === 'PENDIENTE',
      'bg-emerald-50 text-emerald-700': estado === 'INSTALADO',
      'bg-slate-100 text-slate-700': estado === 'CANCELADO',
    };
  }

  cargarTodo() {
    this.instalacionesService.listar().subscribe((items) => this.instalaciones.set(items));
    this.clientesService.listar().subscribe((items) => this.clientes.set(items));
    this.planesService.listar().subscribe((items) => this.planes.set(items));
    this.usuariosService.listar().subscribe((items) => this.tecnicos.set(items.filter((item) => item.rol === 'TECNICO')));
    this.cajasService.listar().subscribe((items) => this.cajas.set(items));
  }

  abrirModal() {
    this.instalacionEditando.set(null);
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.instalacionEditando.set(null);
    this.formulario.reset({
      clienteId: '',
      planId: '',
      tipoServicio: 'INTERNET',
      precio: '',
      fechaProgramada: '',
      tecnicoId: '',
      cajaTomaId: '',
      latitud: '',
      longitud: '',
      observaciones: '',
    });
    this.archivosSeleccionados.set({ domicilio: null, contrato: null, boleta: null });
    this.limpiarVistasPrevias();
    this.mensaje.set('');
  }

  abrirFiltro() {
    this.filtroModalAbierto.set(true);
  }

  cerrarFiltro() {
    this.filtroModalAbierto.set(false);
  }

  limpiarFiltro() {
    this.formularioFiltro.reset({ estado: '', fechaDesde: '', fechaHasta: '' });
  }

  actualizarBusqueda() {
    this.filtrosVersion.update((valor) => valor + 1);
  }

  abrirEditar(instalacion: Instalacion) {
    this.instalacionEditando.set(instalacion);
    this.modalAbierto.set(true);
    this.formulario.reset({
      clienteId: instalacion.cliente.id,
      planId: this.planes().find((item) => item.nombre === instalacion.planNombre)?.id ?? '',
      tipoServicio: instalacion.tipoServicio,
      precio: instalacion.precio,
      fechaProgramada: instalacion.fechaProgramada ? instalacion.fechaProgramada.slice(0, 16) : '',
      tecnicoId: instalacion.tecnico?.id ?? '',
      cajaTomaId: instalacion.cajaToma?.id ?? '',
      latitud: instalacion.latitud ?? '',
      longitud: instalacion.longitud ?? '',
      observaciones: instalacion.observaciones ?? '',
    });
    this.archivosSeleccionados.set({ domicilio: null, contrato: null, boleta: null });
    this.vistasPrevias.set({
      domicilio: instalacion.evidenciaFoto ?? null,
      contrato: instalacion.fotoContrato ?? null,
      boleta: instalacion.fotoBoleta ?? null,
    });
  }

  capturarGps() {
    if (!navigator.geolocation) {
      this.feedback.error('GPS no disponible', 'Este dispositivo no permite obtener coordenadas.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.formulario.patchValue({
          latitud: position.coords.latitude.toFixed(7),
          longitud: position.coords.longitude.toFixed(7),
        });
        this.feedback.exito('Ubicacion capturada', 'Las coordenadas del domicilio ya quedaron listas.');
      },
      () => this.feedback.error('No se pudo capturar GPS', 'Permite el acceso a ubicacion y vuelve a intentar.'),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  seleccionarArchivo(evento: Event, tipo: 'domicilio' | 'contrato' | 'boleta') {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    if (!archivo) {
      return;
    }

    if (archivo.size > 20 * 1024 * 1024) {
      this.feedback.error('Archivo demasiado grande', 'Cada archivo puede pesar como maximo 20 MB.');
      input.value = '';
      return;
    }

    this.archivosSeleccionados.update((actual) => ({ ...actual, [tipo]: archivo }));
    this.vistasPrevias.update((actual) => ({ ...actual, [tipo]: this.crearVistaPrevia(archivo, actual[tipo]) }));
  }

  verDetalle(instalacion: Instalacion) {
    this.detalleAbierto.set(instalacion);
  }

  cerrarDetalle() {
    this.detalleAbierto.set(null);
  }

  onPlanChange(planId: string) {
    const plan = this.planes().find((item) => item.id === planId);
    if (!plan) {
      return;
    }

    this.formulario.patchValue({
      tipoServicio: plan.tipoServicio as 'INTERNET' | 'TV' | 'COMBO',
    });
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valor = this.formulario.getRawValue();
    const plan = this.planes().find((item) => item.id === valor.planId);

    const payload: {
      clienteId: string;
      planId?: string;
      tipoServicio: 'INTERNET' | 'TV' | 'COMBO';
      planNombre?: string;
      precio: string;
      fechaProgramada?: string;
      tecnicoId?: string;
      cajaTomaId?: string;
      latitud?: string;
      longitud?: string;
      observaciones?: string;
      estado: 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
    } = {
        clienteId: valor.clienteId,
        planId: valor.planId || undefined,
        tipoServicio: valor.tipoServicio,
        planNombre: plan?.nombre,
        precio: valor.precio,
        fechaProgramada: valor.fechaProgramada || undefined,
        tecnicoId: valor.tecnicoId || undefined,
        cajaTomaId: valor.cajaTomaId || undefined,
        latitud: valor.latitud || undefined,
        longitud: valor.longitud || undefined,
        observaciones: valor.observaciones || undefined,
        estado: 'PENDIENTE',
      };
    const esEdicion = !!this.instalacionEditando();
    const confirmado = await this.feedback.confirmar({
      titulo: esEdicion ? 'Actualizar instalacion' : 'Crear instalacion',
      descripcion: esEdicion
        ? 'Se guardaran los cambios de esta orden de instalacion en la base de datos.'
        : 'Se registrara esta nueva orden de instalacion y quedara disponible para seguimiento.',
      etiquetaConfirmar: esEdicion ? 'Si, actualizar instalacion' : 'Si, crear instalacion',
    });
    if (!confirmado) return;

    const request = esEdicion
      ? this.instalacionesService.actualizar(this.instalacionEditando()!.id, payload)
      : this.instalacionesService.crear(payload);

    request.subscribe({
        next: (instalacion) => {
          this.mensaje.set(esEdicion ? 'Instalacion actualizada correctamente.' : 'Instalacion creada correctamente.');
          this.subirAdjuntosPendientes(instalacion.id, () => {
            this.cargarTodo();
            this.feedback.exito(
              esEdicion ? 'Instalacion actualizada' : 'Instalacion creada',
              esEdicion ? 'La orden de instalacion quedo actualizada.' : 'La orden de instalacion ya fue registrada.',
            );
            setTimeout(() => this.cerrarModal(), 700);
          });
        },
        error: (error: HttpErrorResponse) => {
          const detalle = Array.isArray(error.error?.message)
            ? error.error.message.join(', ')
            : typeof error.error?.message === 'string'
              ? error.error.message
              : 'Revisa los datos de la instalacion e intenta nuevamente.';
          this.mensaje.set(detalle);
          this.feedback.error('No se pudo guardar', detalle);
        },
      });
  }

  async eliminar(instalacion: Instalacion) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Eliminar instalacion',
      descripcion: `Se eliminara la instalacion de ${instalacion.cliente.nombres} ${instalacion.cliente.apellidos}.`,
      etiquetaConfirmar: 'Eliminar instalacion',
      peligroso: true,
    });
    if (!confirmado) return;
    this.instalacionesService.eliminar(instalacion.id).subscribe({
      next: () => {
        this.cargarTodo();
        this.feedback.exito('Instalacion eliminada', 'La instalacion fue eliminada correctamente.');
      },
      error: () => this.feedback.error('No se pudo eliminar', 'Revisa si la instalacion tiene contrato asociado.'),
    });
  }

  ejecutarAccion(accion: string, instalacion: Instalacion) {
    if (accion === 'ver') this.verDetalle(instalacion);
    if (accion === 'editar') this.abrirEditar(instalacion);
    if (accion === 'eliminar') void this.eliminar(instalacion);
  }

  exportarExcel() {
    this.exportacion.exportarExcel('instalaciones-netcontrol', this.instalacionesFiltradas().map((item) => ({
      Cliente: `${item.cliente.nombres} ${item.cliente.apellidos}`,
      Servicio: item.tipoServicio,
      Plan: item.planNombre ?? 'Plan libre',
      Precio: item.precio,
      Estado: item.estado,
      Tecnico: item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
      Fecha: new Date(item.fechaInstalacion || item.fechaProgramada || '').toLocaleString(),
    })));
  }

  exportarPdf() {
    this.exportacion.exportarPdf(
      'Listado de instalaciones',
      ['Cliente', 'Servicio', 'Plan', 'Precio', 'Estado', 'Tecnico', 'Fecha'],
      this.instalacionesFiltradas().map((item) => [
        `${item.cliente.nombres} ${item.cliente.apellidos}`,
        item.tipoServicio,
        item.planNombre ?? 'Plan libre',
        item.precio,
        item.estado,
        item.tecnico ? `${item.tecnico.nombres} ${item.tecnico.apellidos}` : 'Sin asignar',
        item.fechaInstalacion || item.fechaProgramada || '',
      ]),
      'instalaciones-netcontrol',
    );
  }

  private subirAdjuntosPendientes(id: string, finalizar: () => void) {
    const archivos = this.archivosSeleccionados();
    const tareas = (Object.entries(archivos) as Array<['domicilio' | 'contrato' | 'boleta', File | null]>).filter(([, archivo]) => !!archivo);
    if (!tareas.length) {
      finalizar();
      return;
    }

    let pendientes = tareas.length;
    let huboError = false;
    const terminarTarea = () => {
      pendientes -= 1;
      if (pendientes === 0) {
        if (huboError) {
          this.feedback.info('Instalacion guardada', 'La instalacion se guardo, pero algunos archivos no se pudieron subir.');
        }
        finalizar();
      }
    };

    tareas.forEach(([tipo, archivo]) => {
      this.instalacionesService.subirArchivo(id, tipo, archivo!).subscribe({
        next: () => terminarTarea(),
        error: (error: HttpErrorResponse) => {
          huboError = true;
          if (error.status === 413) {
            this.feedback.error('Archivo demasiado pesado', `El archivo de ${tipo} supera el limite permitido por el servidor.`);
          }
          terminarTarea();
        },
      });
    });
  }

  seleccionarCliente(clienteId: string | null) {
    this.formulario.patchValue({ clienteId: clienteId ?? '' });
  }

  seleccionarPlan(planId: string | null) {
    this.formulario.patchValue({ planId: planId ?? '' });
    this.onPlanChange(planId ?? '');
  }

  seleccionarTecnico(tecnicoId: string | null) {
    this.formulario.patchValue({ tecnicoId: tecnicoId ?? '' });
  }

  seleccionarCaja(cajaId: string | null) {
    this.formulario.patchValue({ cajaTomaId: cajaId ?? '' });
  }

  obtenerOcupacionCaja(caja: CajaToma) {
    return (caja.instalaciones ?? []).filter((instalacion) => instalacion.estado !== 'CANCELADO').length;
  }

  obtenerPlanSeleccionado() {
    return this.planes().find((plan) => plan.id === this.formulario.controls.planId.value) ?? null;
  }

  instalacionAsignadaAMi(instalacion: Instalacion) {
    const usuario = this.authService.usuario();
    return !!usuario && usuario.rol === 'TECNICO' && instalacion.tecnico?.id === usuario.id;
  }

  esImagen(ruta?: string | null) {
    return !!ruta && /\.(png|jpe?g|webp)$/i.test(ruta);
  }

  private crearVistaPrevia(archivo: File, anterior: string | null) {
    if (anterior?.startsWith('blob:')) {
      URL.revokeObjectURL(anterior);
    }

    if (!archivo.type.startsWith('image/')) {
      return null;
    }

    const url = URL.createObjectURL(archivo);
    this.urlsTemporales.push(url);
    return url;
  }

  private limpiarVistasPrevias() {
    this.urlsTemporales.splice(0).forEach((url) => URL.revokeObjectURL(url));
    this.vistasPrevias.set({ domicilio: null, contrato: null, boleta: null });
  }
}
