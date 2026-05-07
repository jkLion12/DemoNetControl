import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import * as L from 'leaflet';
import { IconoSvgComponent } from '../../../../../app/compartido/componentes/icono-svg/icono-svg.component';
import { TarjetaKpiComponent } from '../../../../../app/compartido/componentes/tarjeta-kpi/tarjeta-kpi.component';
import { CajasService } from '../../../../../app/core/servicios/cajas.service';
import { ClientesService } from '../../../../../app/core/servicios/clientes.service';
import { UiFeedbackService } from '../../../../../app/core/servicios/ui-feedback.service';
import { Cliente } from '../../../../../app/core/modelos/cliente.model';
import { CajaToma } from '../../../../../app/core/modelos/caja-toma.model';

@Component({
  selector: 'app-mapa-general',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IconoSvgComponent, TarjetaKpiComponent],
  templateUrl: './mapa-general.component.html',
  styleUrl: './mapa-general.component.css',
})
export class MapaGeneralComponent implements AfterViewInit {
  private readonly clientesService = inject(ClientesService);
  private readonly cajasService = inject(CajasService);
  private readonly fb = inject(FormBuilder);
  private readonly feedback = inject(UiFeedbackService);
  private mapa?: L.Map;
  private capaClientes?: L.LayerGroup;
  private capaCajas?: L.LayerGroup;
  private marcadorTecnico?: L.CircleMarker;
  private marcadorNuevaCaja?: L.Marker;
  readonly clientes = signal<Cliente[]>([]);
  readonly cajas = signal<CajaToma[]>([]);
  readonly registrandoCaja = signal(false);
  readonly resumenAbierto = signal(true);
  readonly ubicacionTecnico = signal<{ latitud: number; longitud: number } | null>(null);
  readonly resumen = computed(() => ({
    clientesConGps: this.clientes().filter((cliente) => !!this.obtenerInstalacionConGps(cliente)).length,
    clientesSinGps: this.clientes().filter((cliente) => !this.obtenerInstalacionConGps(cliente)).length,
    cajasOperativas: this.cajas().filter((caja) => caja.estado === 'OPERATIVA').length,
    cajasMantenimiento: this.cajas().filter((caja) => caja.estado === 'MANTENIMIENTO').length,
  }));
  readonly formularioCaja = this.fb.nonNullable.group({
    codigo: ['', Validators.required],
    nombre: ['', Validators.required],
    descripcion: [''],
    latitud: ['', Validators.required],
    longitud: ['', Validators.required],
    estado: ['OPERATIVA' as const, Validators.required],
  });
  private readonly centroAbancay: L.LatLngExpression = [-13.6339, -72.8814];
  private readonly iconoCaja = L.divIcon({
    className: 'marcador-caja-drag',
    html: '<span class="bloque-caja"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

  ngAfterViewInit() {
    this.mapa = L.map('mapa-operativo').setView(this.centroAbancay, 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.capaClientes = L.layerGroup().addTo(this.mapa);
    this.capaCajas = L.layerGroup().addTo(this.mapa);

    this.mapa.on('click', (evento) => {
      if (!this.registrandoCaja()) return;
      this.colocarMarcadorCaja(evento.latlng.lat, evento.latlng.lng);
    });

    this.cargarClientes();
    this.cargarCajas();
    this.inicializarUbicacionTecnico();
  }

  cargarClientes() {
    if (!this.capaClientes) return;
    this.capaClientes.clearLayers();

    this.clientesService.listar().subscribe((clientes) => {
      this.clientes.set(clientes);
      clientes
        .map((cliente) => ({ cliente, instalacionGps: this.obtenerInstalacionConGps(cliente) }))
        .filter((item) => !!item.instalacionGps)
        .forEach(({ cliente, instalacionGps }) => {
          L.circleMarker([Number(instalacionGps!.latitud), Number(instalacionGps!.longitud)], {
            radius: 7,
            color: '#0891b2',
            fillColor: '#06b6d4',
            fillOpacity: 0.9,
          })
            .addTo(this.capaClientes!)
            .bindPopup(`<strong>${cliente.nombres} ${cliente.apellidos}</strong><br>${cliente.direccion}`);
        });
    });
  }

  cargarCajas() {
    if (!this.capaCajas) return;
    this.capaCajas.clearLayers();

    this.cajasService.listar().subscribe((cajas) => {
      this.cajas.set(cajas);
      cajas.forEach((caja) => {
        L.marker([Number(caja.latitud), Number(caja.longitud)], {
          icon: this.iconoCaja,
        })
          .addTo(this.capaCajas!)
          .bindPopup(`<strong>${caja.codigo}</strong><br>${caja.nombre}<br>${caja.estado}`);
      });
    });
  }

  activarRegistroCaja() {
    this.registrandoCaja.set(true);
    this.formularioCaja.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      latitud: '',
      longitud: '',
      estado: 'OPERATIVA',
    });
    this.feedback.info('Registro de caja activo', 'Haz clic en el mapa y luego arrastra el marcador si quieres afinar la posición.');
  }

  cancelarRegistroCaja() {
    this.registrandoCaja.set(false);
    this.formularioCaja.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      latitud: '',
      longitud: '',
      estado: 'OPERATIVA',
    });
    if (this.marcadorNuevaCaja) {
      this.marcadorNuevaCaja.remove();
      this.marcadorNuevaCaja = undefined;
    }
  }

  async guardarCaja() {
    if (this.formularioCaja.invalid) {
      this.formularioCaja.markAllAsTouched();
      return;
    }

    const confirmado = await this.feedback.confirmar({
      titulo: 'Registrar caja desde mapa',
      descripcion: 'Se guardara esta caja con la ubicacion seleccionada en el mapa operativo.',
      etiquetaConfirmar: 'Si, guardar caja',
    });
    if (!confirmado) return;

    this.cajasService.crear(this.formularioCaja.getRawValue()).subscribe({
      next: () => {
        this.cargarCajas();
        this.feedback.exito('Caja registrada', 'La nueva caja ya quedó guardada directamente desde el mapa.');
        this.cancelarRegistroCaja();
      },
      error: () => this.feedback.error('No se pudo guardar', 'Revisa el código de la caja o intenta nuevamente.'),
    });
  }

  abrirGoogleMaps() {
    const objetivo = this.marcadorNuevaCaja?.getLatLng() ?? this.marcadorTecnico?.getLatLng() ?? L.latLng(this.centroAbancay);
    const url = `https://www.google.com/maps?q=${objetivo.lat},${objetivo.lng}`;
    window.open(url, '_blank', 'noopener');
  }

  private inicializarUbicacionTecnico() {
    if (!this.mapa) return;
    if (!navigator.geolocation) {
      this.renderizarTecnico(-13.6339, -72.8814, 'Referencia operativa del técnico en Abancay');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        const { latitude, longitude } = posicion.coords;
        this.renderizarTecnico(latitude, longitude, 'Ubicación actual del técnico');
        this.mapa?.setView([latitude, longitude], 15);
      },
      () => this.renderizarTecnico(-13.6339, -72.8814, 'Referencia operativa del técnico en Abancay'),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  private renderizarTecnico(latitud: number, longitud: number, texto: string) {
    this.ubicacionTecnico.set({ latitud, longitud });
    if (this.marcadorTecnico) {
      this.marcadorTecnico.remove();
    }
    this.marcadorTecnico = L.circleMarker([latitud, longitud], {
      radius: 8,
      color: '#0f172a',
      fillColor: '#0f172a',
      fillOpacity: 1,
    })
      .addTo(this.mapa!)
      .bindPopup(texto);
  }

  private colocarMarcadorCaja(latitud: number, longitud: number) {
    if (!this.mapa) return;

    if (!this.marcadorNuevaCaja) {
      this.marcadorNuevaCaja = L.marker([latitud, longitud], {
        draggable: true,
        icon: this.iconoCaja,
      }).addTo(this.mapa);

      this.marcadorNuevaCaja.on('dragend', () => {
        const punto = this.marcadorNuevaCaja?.getLatLng();
        if (!punto) return;
        this.actualizarCoordenadasFormulario(punto.lat, punto.lng);
      });
    } else {
      this.marcadorNuevaCaja.setLatLng([latitud, longitud]);
    }

    this.actualizarCoordenadasFormulario(latitud, longitud);
  }

  private actualizarCoordenadasFormulario(latitud: number, longitud: number) {
    this.formularioCaja.patchValue({
      latitud: latitud.toFixed(6),
      longitud: longitud.toFixed(6),
    });
  }

  private obtenerInstalacionConGps(cliente: Cliente) {
    return [...(cliente.instalaciones ?? [])]
      .sort((a, b) => this.obtenerMarcaTiempo(b) - this.obtenerMarcaTiempo(a))
      .find((instalacion) => !!instalacion.latitud && !!instalacion.longitud);
  }

  private obtenerMarcaTiempo(instalacion: NonNullable<Cliente['instalaciones']>[number]) {
    return new Date(instalacion.fechaInstalacion ?? instalacion.fechaProgramada ?? 0).getTime();
  }
}
