import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ModoTema = 'claro' | 'oscuro';

@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly document = inject(DOCUMENT);
  private readonly claveStorage = 'netcontrol-tema';
  private readonly temaSignal = signal<ModoTema>(this.obtenerTemaInicial());

  readonly tema = this.temaSignal.asReadonly();
  readonly esOscuro = computed(() => this.temaSignal() === 'oscuro');

  constructor() {
    this.aplicarTema(this.temaSignal());
  }

  alternarTema() {
    const siguiente: ModoTema = this.temaSignal() === 'oscuro' ? 'claro' : 'oscuro';
    this.establecerTema(siguiente);
  }

  establecerTema(tema: ModoTema) {
    this.temaSignal.set(tema);
    localStorage.setItem(this.claveStorage, tema);
    this.aplicarTema(tema);
  }

  private obtenerTemaInicial(): ModoTema {
    const almacenado = localStorage.getItem(this.claveStorage);
    if (almacenado === 'claro' || almacenado === 'oscuro') {
      return almacenado;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
  }

  private aplicarTema(tema: ModoTema) {
    const raiz = this.document.documentElement;
    raiz.classList.toggle('dark', tema === 'oscuro');
    raiz.setAttribute('data-theme', tema);
  }
}
