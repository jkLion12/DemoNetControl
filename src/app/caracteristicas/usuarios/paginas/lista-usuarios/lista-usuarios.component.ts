import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { MenuAccionesComponent, OpcionAccion } from '../../../../../app/compartido/componentes/menu-acciones/menu-acciones.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { UsuarioSesion } from '../../../../../app/core/modelos/usuario.model';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';
import { CrearUsuarioPayload, UsuariosService } from '../../../../../app/core/servicios/usuarios.service';

@Component({
  selector: 'app-lista-usuarios',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IconoSvgComponent, MenuAccionesComponent, TarjetaKpiComponent],
  templateUrl: './lista-usuarios.component.html',
  styleUrl: './lista-usuarios.component.css',
})
export class ListaUsuariosComponent {
  private readonly usuariosService = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly feedback = inject(UiFeedbackService);
  readonly accionesFila: OpcionAccion[] = [
    { id: 'ver', etiqueta: 'Ver detalles', icono: 'ojo' },
    { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    { id: 'eliminar', etiqueta: 'Eliminar', tono: 'peligro', icono: 'eliminar' },
  ];

  readonly usuarios = signal<UsuarioSesion[]>([]);
  readonly modalAbierto = signal(false);
  readonly detalleAbierto = signal<UsuarioSesion | null>(null);
  readonly editando = signal<UsuarioSesion | null>(null);
  readonly resumenAbierto = signal(true);
  readonly mensaje = signal('');
  readonly totalAdmins = computed(() => this.usuarios().filter((item) => item.rol === 'ADMIN').length);
  readonly totalTecnicos = computed(() => this.usuarios().filter((item) => item.rol === 'TECNICO').length);
  readonly resumen = computed(() => ({
    total: this.usuarios().length,
    admins: this.totalAdmins(),
    tecnicos: this.totalTecnicos(),
    coberturaAdmin: this.usuarios().length ? Math.round((this.totalAdmins() / this.usuarios().length) * 100) : 0,
  }));

  readonly formulario = this.fb.group({
    nombres: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    apellidos: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    telefono: this.fb.nonNullable.control('', [Validators.pattern(/^\d{9}$/)]),
    dni: this.fb.nonNullable.control('', [Validators.pattern(/^\d{8}$/)]),
    password: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(6)]),
    rol: this.fb.nonNullable.control<'ADMIN' | 'TECNICO'>('TECNICO', Validators.required),
  });

  constructor() {
    this.cargarUsuarios();
  }

  cargarUsuarios() {
    this.usuariosService.listar().subscribe((usuarios) => this.usuarios.set(usuarios));
  }

  abrirModal() {
    this.editando.set(null);
    this.formulario.reset({
      nombres: '',
      apellidos: '',
      email: '',
      telefono: '',
      dni: '',
      password: '',
      rol: 'TECNICO',
    });
    this.formulario.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.formulario.controls.password.updateValueAndValidity();
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
    this.mensaje.set('');
    this.modalAbierto.set(true);
  }

  abrirEditar(usuario: UsuarioSesion) {
    this.editando.set(usuario);
    this.formulario.reset({
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      email: usuario.email,
      telefono: '',
      dni: '',
      password: '',
      rol: usuario.rol,
    });
    this.formulario.controls.password.clearValidators();
    this.formulario.controls.password.updateValueAndValidity();
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
    this.mensaje.set('');
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
    this.formulario.reset({
      nombres: '',
      apellidos: '',
      email: '',
      telefono: '',
      dni: '',
      password: '',
      rol: 'TECNICO',
    });
    this.formulario.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.formulario.controls.password.updateValueAndValidity();
    this.mensaje.set('');
  }

  verDetalle(usuario: UsuarioSesion) {
    this.usuariosService.buscarPorId(usuario.id).subscribe({
      next: (detalle) => this.detalleAbierto.set(detalle),
      error: () => this.feedback.error('No se pudo cargar el detalle', 'Intenta nuevamente para ver la informacion completa del usuario.'),
    });
  }

  cerrarDetalle() {
    this.detalleAbierto.set(null);
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const payload = this.formulario.getRawValue() as CrearUsuarioPayload;
    const esEdicion = !!this.editando();
    const confirmado = await this.feedback.confirmar({
      titulo: esEdicion ? 'Actualizar usuario' : 'Crear usuario',
      descripcion: esEdicion
        ? 'Se guardaran los cambios de este usuario y sus permisos de acceso.'
        : 'Se creara este usuario y podra ingresar al sistema con los datos registrados.',
      etiquetaConfirmar: esEdicion ? 'Si, actualizar usuario' : 'Si, crear usuario',
    });
    if (!confirmado) return;

    const request = esEdicion
      ? this.usuariosService.actualizar(this.editando()!.id, payload)
      : this.usuariosService.crear(payload);

    request.subscribe({
      next: () => {
        this.mensaje.set(esEdicion ? 'Usuario actualizado correctamente.' : 'Usuario creado correctamente.');
        this.cargarUsuarios();
        this.feedback.exito(
          esEdicion ? 'Usuario actualizado' : 'Usuario creado',
          esEdicion ? 'Los cambios del usuario quedaron guardados.' : 'El nuevo acceso ya fue creado correctamente.',
        );
        setTimeout(() => this.cerrarModal(), 700);
      },
      error: (error: HttpErrorResponse) => {
        const detalle =
          typeof error.error?.message === 'string'
            ? error.error.message
            : Array.isArray(error.error?.message)
              ? error.error.message.join(', ')
              : null;

        this.mensaje.set(detalle || 'No se pudo crear el usuario. Verifica permisos o datos duplicados.');
        this.feedback.error('No se pudo guardar', detalle || 'Verifica permisos o datos duplicados.');
      },
    });
  }

  async eliminar(usuario: UsuarioSesion) {
    const confirmado = await this.feedback.confirmar({
      titulo: 'Eliminar usuario',
      descripcion: `Se retirará el acceso de ${usuario.nombres} ${usuario.apellidos} del sistema.`,
      etiquetaConfirmar: 'Eliminar acceso',
      peligroso: true,
    });
    if (!confirmado) return;
    this.usuariosService.eliminar(usuario.id).subscribe({
      next: () => {
        this.cargarUsuarios();
        this.feedback.exito('Usuario eliminado', 'El acceso fue retirado correctamente.');
      },
      error: () => this.feedback.error('No se pudo eliminar', 'Puede que el usuario tenga registros vinculados o permisos restringidos.'),
    });
  }

  ejecutarAccion(accion: string, usuario: UsuarioSesion) {
    if (accion === 'ver') this.verDetalle(usuario);
    if (accion === 'editar') this.abrirEditar(usuario);
    if (accion === 'eliminar') void this.eliminar(usuario);
  }
}
