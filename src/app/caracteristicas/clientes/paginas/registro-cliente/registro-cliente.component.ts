import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { Cliente } from '../../../../../app/core/modelos/cliente.model';
import { ClientesService } from '../../../../../app/core/servicios/clientes.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';

@Component({
  selector: 'app-registro-cliente',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IconoSvgComponent],
  templateUrl: './registro-cliente.component.html',
  styleUrl: './registro-cliente.component.css',
})
export class RegistroClienteComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clientesService = inject(ClientesService);
  private readonly feedback = inject(UiFeedbackService);

  readonly enModal = input(false);
  readonly clienteEditar = input<Cliente | null>(null);
  @Output() readonly guardado = new EventEmitter<void>();
  @Output() readonly cancelar = new EventEmitter<void>();

  readonly mensaje = signal('');
  readonly checklist = [
    'Confirmar nombre completo y DNI.',
    'Validar telefono, direccion y referencia.',
    'Registrar sexo y observaciones administrativas.',
    'Asignar luego la instalacion al tecnico correspondiente.',
  ];

  readonly formulario = this.fb.nonNullable.group({
    nombres: ['', Validators.required],
    apellidos: ['', Validators.required],
    dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
    sexo: this.fb.control<'MASCULINO' | 'FEMENINO' | 'OTRO' | ''>(''),
    direccion: ['', Validators.required],
    distrito: [''],
    provincia: [''],
    departamento: [''],
    referencia: [''],
  });

  ngOnInit() {
    const cliente = this.clienteEditar();
    if (cliente) {
      this.formulario.patchValue({
        nombres: cliente.nombres,
        apellidos: cliente.apellidos,
        dni: cliente.dni,
        telefono: cliente.telefono,
        sexo: cliente.sexo ?? '',
        direccion: cliente.direccion,
        distrito: cliente.distrito ?? '',
        provincia: cliente.provincia ?? '',
        departamento: cliente.departamento ?? '',
        referencia: cliente.referencia ?? '',
      });
    }
  }

  async guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valor = this.formulario.getRawValue();
    const payload = {
      ...valor,
      sexo: valor.sexo || null,
    };
    const esEdicion = !!this.clienteEditar();
    const confirmado = await this.feedback.confirmar({
      titulo: esEdicion ? 'Actualizar cliente' : 'Registrar cliente',
      descripcion: esEdicion
        ? 'Se guardaran los cambios del cliente en la base de datos.'
        : 'Se registrara este cliente desde administracion para programar su posterior instalacion.',
      etiquetaConfirmar: esEdicion ? 'Si, actualizar cliente' : 'Si, registrar cliente',
    });
    if (!confirmado) return;

    const request = esEdicion
      ? this.clientesService.actualizar(this.clienteEditar()!.id, payload)
      : this.clientesService.crear(payload);

    request.subscribe({
      next: () => {
        this.mensaje.set(esEdicion ? 'Cliente actualizado correctamente.' : 'Cliente registrado correctamente.');
        this.feedback.exito(
          esEdicion ? 'Cliente actualizado' : 'Cliente registrado',
          esEdicion ? 'Los datos del cliente quedaron actualizados.' : 'El cliente ya quedo registrado correctamente.',
        );
        this.formulario.reset();
        this.guardado.emit();
      },
      error: () => {
        this.mensaje.set('No se pudo guardar el cliente. Revisa la conexion con el backend.');
        this.feedback.error('No se pudo guardar', 'Revisa la conexion con el backend e intenta nuevamente.');
      },
    });
  }
}
