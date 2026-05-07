import { Injectable, signal } from '@angular/core';

type TipoToast = 'success' | 'error' | 'info';

interface ToastUi {
  id: number;
  titulo: string;
  descripcion: string;
  tipo: TipoToast;
}

interface ConfirmacionUi {
  titulo: string;
  descripcion: string;
  etiquetaConfirmar: string;
  etiquetaCancelar: string;
  peligroso: boolean;
  resolve: (value: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class UiFeedbackService {
  readonly toasts = signal<ToastUi[]>([]);
  readonly confirmacion = signal<ConfirmacionUi | null>(null);
  private contadorToast = 0;

  exito(titulo: string, descripcion: string) {
    this.agregarToast({ titulo, descripcion, tipo: 'success' });
  }

  error(titulo: string, descripcion: string) {
    this.agregarToast({ titulo, descripcion, tipo: 'error' });
  }

  info(titulo: string, descripcion: string) {
    this.agregarToast({ titulo, descripcion, tipo: 'info' });
  }

  confirmar(opciones: {
    titulo: string;
    descripcion: string;
    etiquetaConfirmar?: string;
    etiquetaCancelar?: string;
    peligroso?: boolean;
  }) {
    return new Promise<boolean>((resolve) => {
      this.confirmacion.set({
        titulo: opciones.titulo,
        descripcion: opciones.descripcion,
        etiquetaConfirmar: opciones.etiquetaConfirmar ?? 'Confirmar',
        etiquetaCancelar: opciones.etiquetaCancelar ?? 'Cancelar',
        peligroso: opciones.peligroso ?? false,
        resolve,
      });
    });
  }

  responderConfirmacion(valor: boolean) {
    const actual = this.confirmacion();
    if (!actual) return;
    actual.resolve(valor);
    this.confirmacion.set(null);
  }

  cerrarToast(id: number) {
    this.toasts.update((actuales) => actuales.filter((toast) => toast.id !== id));
  }

  private agregarToast(toast: Omit<ToastUi, 'id'>) {
    const id = ++this.contadorToast;
    this.toasts.update((actuales) => [...actuales, { id, ...toast }]);
    setTimeout(() => this.cerrarToast(id), 4200);
  }
}
