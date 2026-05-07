import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconoSvgComponent } from '../icono-svg/icono-svg.component';

export interface OpcionBuscable {
  id: string;
  etiqueta: string;
  descripcion?: string;
}

@Component({
  selector: 'app-selector-buscable',
  standalone: true,
  imports: [CommonModule, FormsModule, IconoSvgComponent],
  templateUrl: './selector-buscable.component.html',
  styleUrl: './selector-buscable.component.css',
})
export class SelectorBuscableComponent implements OnChanges {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @Input() opciones: OpcionBuscable[] = [];
  @Input() valor: string | null = null;
  @Input() placeholder = 'Buscar...';
  @Input() etiquetaVacia = 'Selecciona una opcion';
  @Input() deshabilitado = false;
  @Input() obligatorio = false;

  termino = '';
  abierto = false;

  get opcionesFiltradas() {
    const termino = this.termino.trim().toLowerCase();
    return this.opciones.filter((opcion) => {
      if (!termino) return true;
      return [opcion.etiqueta, opcion.descripcion ?? ''].join(' ').toLowerCase().includes(termino);
    }).slice(0, 30);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['valor'] || changes['opciones']) {
      this.sincronizarTermino();
    }
  }

  abrir() {
    if (this.deshabilitado) return;
    this.abierto = true;
  }

  seleccionar(opcion: OpcionBuscable) {
    this.valor = opcion.id;
    this.termino = opcion.etiqueta;
    this.abierto = false;
    this.valorChange.emit(opcion.id);
  }

  limpiar() {
    this.valor = null;
    this.termino = '';
    this.valorChange.emit(null);
    this.abierto = false;
  }

  actualizarTermino(valor: string) {
    this.termino = valor;
    this.abierto = true;
    if (!valor.trim() && this.valor) {
      this.valor = null;
      this.valorChange.emit(null);
    }
  }

  @HostListener('document:click', ['$event'])
  cerrarDesdeFuera(evento: MouseEvent) {
    if (!this.elementRef.nativeElement.contains(evento.target as Node)) {
      this.abierto = false;
      this.sincronizarTermino();
    }
  }

  private sincronizarTermino() {
    const opcion = this.opciones.find((item) => item.id === this.valor);
    this.termino = opcion?.etiqueta ?? '';
  }

  @Output() readonly valorChange = new EventEmitter<string | null>();
}
