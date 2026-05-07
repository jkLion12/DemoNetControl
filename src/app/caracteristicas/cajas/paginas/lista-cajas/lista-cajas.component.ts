import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { MenuAccionesComponent, OpcionAccion } from '../../../../../app/compartido/componentes/menu-acciones/menu-acciones.component';
import { OpcionBuscable, SelectorBuscableComponent } from '../../../../../app/compartido/componentes/selector-buscable/selector-buscable.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { CajaToma } from '../../../../../app/core/modelos/caja-toma.model';
import { CajasService } from '../../../../../app/core/servicios/cajas.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';

@Component({
  selector: 'app-lista-cajas',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IconoSvgComponent, MenuAccionesComponent, TarjetaKpiComponent, SelectorBuscableComponent],
  templateUrl: './lista-cajas.component.html',
  styleUrl: './lista-cajas.component.css',
})
export class ListaCajasComponent {
  private readonly cajasService = inject(CajasService);
  private readonly fb = inject(FormBuilder);
  private readonly feedback = inject(UiFeedbackService);
  readonly accionesFila: OpcionAccion[] = [
    { id: 'ver', etiqueta: 'Ver detalles', icono: 'ojo' },
    { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    { id: 'eliminar', etiqueta: 'Eliminar', tono: 'peligro', icono: 'eliminar' },
  ];

  readonly cajas = signal<CajaToma[]>([]);
  readonly modalAbierto = signal(false);
  readonly detalleAbierto = signal<CajaToma | null>(null);
  readonly editandoId = signal<string | null>(null);
  readonly resumenAbierto = signal(true);
  readonly mensaje = signal('');
  readonly resumen = computed(() => ({
    total: this.cajas().length,
    operativas: this.cajas().filter((item) => item.estado === 'OPERATIVA').length,
    mantenimiento: this.cajas().filter((item) => item.estado === 'MANTENIMIENTO').length,
    inactivas: this.cajas().filter((item) => item.estado === 'INACTIVA').length,
    nivelUno: this.cajas().filter((item) => item.nivel === 'NIVEL_1').length,
    nivelDos: this.cajas().filter((item) => item.nivel === 'NIVEL_2').length,
  }));
  readonly opcionesCajaPadre = computed<OpcionBuscable[]>(() =>
    this.cajas()
      .filter((caja) => caja.nivel === 'NIVEL_1' && caja.id !== this.editandoId())
      .map((caja) => ({
        id: caja.id,
        etiqueta: `${caja.codigo} - ${caja.nombre}`,
        descripcion: `${this.obtenerOcupacion(caja)}/${caja.capacidadMaxima} clientes conectados`,
      })),
  );

  readonly formulario = this.fb.group({
    codigo: this.fb.nonNullable.control('', Validators.required),
    nombre: this.fb.nonNullable.control('', Validators.required),
    descripcion: this.fb.nonNullable.control(''),
    latitud: this.fb.nonNullable.control('', Validators.required),
    longitud: this.fb.nonNullable.control('', Validators.required),
    estado: this.fb.nonNullable.control<'OPERATIVA' | 'MANTENIMIENTO' | 'INACTIVA'>('OPERATIVA', Validators.required),
    nivel: this.fb.nonNullable.control<'NIVEL_1' | 'NIVEL_2'>('NIVEL_1', Validators.required),
    cajaPadreId: this.fb.nonNullable.control(''),
    capacidadMaxima: this.fb.nonNullable.control(8, Validators.required),
  });

  constructor() {
    this.cargarCajas();
  }

  cargarCajas() {
    this.cajasService.listar().subscribe((items) => this.cajas.set(items));
  }

  abrirCrear() {
    this.editandoId.set(null);
    this.formulario.reset({ codigo: '', nombre: '', descripcion: '', latitud: '', longitud: '', estado: 'OPERATIVA', nivel: 'NIVEL_1', cajaPadreId: '', capacidadMaxima: 8 });
    this.mensaje.set('');
    this.modalAbierto.set(true);
  }

  abrirEditar(caja: CajaToma) {
    this.editandoId.set(caja.id);
    this.formulario.reset({
      codigo: caja.codigo,
      nombre: caja.nombre,
      descripcion: caja.descripcion ?? '',
      latitud: caja.latitud,
      longitud: caja.longitud,
      estado: caja.estado,
      nivel: caja.nivel,
      cajaPadreId: caja.cajaPadre?.id ?? '',
      capacidadMaxima: caja.capacidadMaxima,
    });
    this.mensaje.set('');
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.editandoId.set(null);
  }

  verDetalle(caja: CajaToma) {
    this.detalleAbierto.set(caja);
  }

  cerrarDetalle() {
    this.detalleAbierto.set(null);
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const payload = {
      ...this.formulario.getRawValue(),
      cajaPadreId: this.formulario.controls.nivel.value === 'NIVEL_2' ? this.formulario.controls.cajaPadreId.value || undefined : undefined,
    };
    const esEdicion = !!this.editandoId();
    const confirmado = await this.feedback.confirmar({
      titulo: esEdicion ? 'Actualizar caja de toma' : 'Registrar caja de toma',
      descripcion: esEdicion
        ? 'Se actualizaran los datos y coordenadas de esta caja en el mapa operativo.'
        : 'Se registrara una nueva caja de toma y quedara visible en el mapa operativo.',
      etiquetaConfirmar: esEdicion ? 'Si, actualizar caja' : 'Si, registrar caja',
    });
    if (!confirmado) return;

    const request = esEdicion
      ? this.cajasService.actualizar(this.editandoId()!, payload)
      : this.cajasService.crear(payload);

    request.subscribe({
      next: () => {
        this.mensaje.set(esEdicion ? 'Caja actualizada correctamente.' : 'Caja registrada correctamente.');
        this.cargarCajas();
        this.feedback.exito(
          esEdicion ? 'Caja actualizada' : 'Caja registrada',
          esEdicion ? 'La caja quedo actualizada correctamente.' : 'La caja ya quedo registrada en el inventario.',
        );
        setTimeout(() => this.cerrarModal(), 600);
      },
      error: (error: HttpErrorResponse) => {
        const detalle = typeof error.error?.message === 'string' ? error.error.message : 'No se pudo guardar la caja.';
        this.mensaje.set(detalle);
        this.feedback.error('No se pudo guardar', detalle);
      },
    });
  }

  async eliminar(caja: CajaToma) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Eliminar caja de toma',
      descripcion: `La caja ${caja.codigo} dejará de estar disponible en el mapa y en las asignaciones.`,
      etiquetaConfirmar: 'Eliminar caja',
      peligroso: true,
    });
    if (!confirmado) return;
    this.cajasService.eliminar(caja.id).subscribe({
      next: () => {
        this.cargarCajas();
        this.feedback.exito('Caja eliminada', 'La caja fue retirada del inventario operativo.');
      },
      error: () => this.feedback.error('No se pudo eliminar', 'Puede que la caja tenga instalaciones asociadas.'),
    });
  }

  ejecutarAccion(accion: string, caja: CajaToma) {
    if (accion === 'ver') this.verDetalle(caja);
    if (accion === 'editar') this.abrirEditar(caja);
    if (accion === 'eliminar') void this.eliminar(caja);
  }

  seleccionarCajaPadre(cajaPadreId: string | null) {
    this.formulario.patchValue({ cajaPadreId: cajaPadreId ?? '' });
  }

  obtenerOcupacion(caja: CajaToma) {
    return (caja.instalaciones ?? []).filter((instalacion) => instalacion.estado !== 'CANCELADO').length;
  }

  cambiarNivel(nivel: 'NIVEL_1' | 'NIVEL_2') {
    this.formulario.patchValue({
      nivel,
      cajaPadreId: nivel === 'NIVEL_2' ? this.formulario.controls.cajaPadreId.value : '',
    });
  }
}
