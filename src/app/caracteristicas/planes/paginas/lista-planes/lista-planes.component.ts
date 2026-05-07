import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../../app/core/servicios/auth.service';
import { ExportacionService } from '../../../../../app/core/servicios/exportacion.service';
import { Plan } from '../../../../../app/core/modelos/plan.model';
import { PlanesService } from '../../../../../app/core/servicios/planes.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { MenuAccionesComponent, OpcionAccion } from '../../../../../app/compartido/componentes/menu-acciones/menu-acciones.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';

@Component({
  selector: 'app-lista-planes',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, CurrencyPipe, IconoSvgComponent, MenuAccionesComponent, TarjetaKpiComponent],
  templateUrl: './lista-planes.component.html',
  styleUrl: './lista-planes.component.css',
})
export class ListaPlanesComponent {
  private readonly planesService = inject(PlanesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly exportacion = inject(ExportacionService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly accionesFila: OpcionAccion[] = [
    { id: 'ver', etiqueta: 'Ver detalles', icono: 'ojo' },
    { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    { id: 'eliminar', etiqueta: 'Eliminar', tono: 'peligro', icono: 'eliminar' },
  ];

  readonly planes = signal<Plan[]>([]);
  readonly resumenAbierto = signal(true);
  readonly modalAbierto = signal(false);
  readonly detalleAbierto = signal<Plan | null>(null);
  readonly planEditando = signal<Plan | null>(null);
  readonly mensaje = signal('');
  readonly esAdmin = computed(() => this.authService.usuario()?.rol === 'ADMIN');
  filtro = '';

  readonly formulario = this.fb.group({
    nombre: this.fb.nonNullable.control('', Validators.required),
    tipoServicio: this.fb.nonNullable.control<'INTERNET' | 'TV' | 'COMBO'>('INTERNET', Validators.required),
    descripcion: this.fb.nonNullable.control(''),
    velocidadMegas: this.fb.nonNullable.control<number | null>(null),
    canalesTv: this.fb.nonNullable.control<number | null>(null),
    precio: this.fb.nonNullable.control('', Validators.required),
    activo: this.fb.nonNullable.control(true),
  });

  readonly planesFiltrados = computed(() => {
    const termino = this.filtro.trim().toLowerCase();
    return this.planes().filter((plan) =>
      !termino || [plan.nombre, plan.tipoServicio, plan.descripcion ?? '', plan.precio].join(' ').toLowerCase().includes(termino),
    );
  });

  readonly resumen = computed(() => ({
    total: this.planesFiltrados().length,
    internet: this.planesFiltrados().filter((plan) => plan.tipoServicio === 'INTERNET').length,
    tv: this.planesFiltrados().filter((plan) => plan.tipoServicio === 'TV').length,
    combo: this.planesFiltrados().filter((plan) => plan.tipoServicio === 'COMBO').length,
  }));

  constructor() {
    this.cargarPlanes();
  }

  cargarPlanes() {
    this.planesService.listar().subscribe((planes) => this.planes.set(planes));
  }

  abrirModal() {
    this.planEditando.set(null);
    this.formulario.reset({
      nombre: '',
      tipoServicio: 'INTERNET',
      descripcion: '',
      velocidadMegas: null,
      canalesTv: null,
      precio: '',
      activo: true,
    });
    this.mensaje.set('');
    this.modalAbierto.set(true);
  }

  abrirEditar(plan: Plan) {
    this.planEditando.set(plan);
    this.formulario.reset({
      nombre: plan.nombre,
      tipoServicio: plan.tipoServicio,
      descripcion: plan.descripcion ?? '',
      velocidadMegas: plan.velocidadMegas ?? null,
      canalesTv: plan.canalesTv ?? null,
      precio: plan.precio,
      activo: plan.activo,
    });
    this.mensaje.set('');
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.planEditando.set(null);
  }

  verDetalle(plan: Plan) {
    this.detalleAbierto.set(plan);
  }

  cerrarDetalle() {
    this.detalleAbierto.set(null);
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const esEdicion = !!this.planEditando();
    const confirmado = await this.feedback.confirmar({
      titulo: esEdicion ? 'Actualizar plan' : 'Crear plan',
      descripcion: esEdicion
        ? 'Se guardaran los cambios de este plan comercial.'
        : 'Se creara un nuevo plan y quedara disponible para ventas e instalaciones.',
      etiquetaConfirmar: esEdicion ? 'Si, actualizar plan' : 'Si, crear plan',
    });
    if (!confirmado) return;

    const payload = this.formulario.getRawValue();
    const request = esEdicion
      ? this.planesService.actualizar(this.planEditando()!.id, payload)
      : this.planesService.crear(payload);

    request.subscribe({
      next: () => {
        this.cargarPlanes();
        this.feedback.exito(esEdicion ? 'Plan actualizado' : 'Plan creado', 'La oferta comercial ya quedo registrada.');
        this.cerrarModal();
      },
      error: () => {
        this.mensaje.set('No se pudo guardar el plan.');
        this.feedback.error('No se pudo guardar', 'Revisa si hay un plan duplicado o datos incompletos.');
      },
    });
  }

  async eliminar(plan: Plan) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Eliminar plan',
      descripcion: `Se retirara el plan ${plan.nombre} del catalogo comercial.`,
      etiquetaConfirmar: 'Eliminar plan',
      peligroso: true,
    });
    if (!confirmado) return;

    this.planesService.eliminar(plan.id).subscribe({
      next: () => {
        this.cargarPlanes();
        this.feedback.exito('Plan eliminado', 'El plan fue retirado del catalogo.');
      },
      error: () => this.feedback.error('No se pudo eliminar', 'Puede que el plan tenga instalaciones asociadas.'),
    });
  }

  ejecutarAccion(accion: string, plan: Plan) {
    if (accion === 'ver') this.verDetalle(plan);
    if (accion === 'editar') this.abrirEditar(plan);
    if (accion === 'eliminar') void this.eliminar(plan);
  }

  exportarPdf() {
    this.exportacion.exportarPdf(
      'Listado de planes',
      ['Plan', 'Servicio', 'Precio', 'Megas', 'Canales', 'Activo'],
      this.planesFiltrados().map((plan) => [
        plan.nombre,
        plan.tipoServicio,
        plan.precio,
        `${plan.velocidadMegas ?? '-'}`,
        `${plan.canalesTv ?? '-'}`,
        plan.activo ? 'Si' : 'No',
      ]),
      'planes-netcontrol',
    );
  }

  exportarExcel() {
    this.exportacion.exportarExcel(
      'planes-netcontrol',
      this.planesFiltrados().map((plan) => ({
        Plan: plan.nombre,
        Servicio: plan.tipoServicio,
        Precio: plan.precio,
        Megas: plan.velocidadMegas ?? '',
        Canales: plan.canalesTv ?? '',
        Activo: plan.activo ? 'Si' : 'No',
      })),
    );
  }
}
