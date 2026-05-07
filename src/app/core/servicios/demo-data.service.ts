import { Injectable } from '@angular/core';
import { Observable, defer, from, map, of } from 'rxjs';
import { CajaToma } from '../modelos/caja-toma.model';
import { Cliente } from '../modelos/cliente.model';
import { Incidencia } from '../modelos/incidencia.model';
import { Instalacion, TipoServicio } from '../modelos/instalacion.model';
import { Plan } from '../modelos/plan.model';
import { ResumenGeneral } from '../modelos/reporte.model';
import { UsuarioSesion } from '../modelos/usuario.model';

interface DemoState {
  usuarios: DemoUsuario[];
  clientes: Cliente[];
  planes: Plan[];
  cajas: DemoCaja[];
  instalaciones: DemoInstalacion[];
  incidencias: DemoIncidencia[];
}

interface DemoUsuario extends UsuarioSesion {
  password: string;
}

interface DemoCaja extends Omit<CajaToma, 'cajaPadre' | 'instalaciones'> {
  cajaPadreId?: string | null;
}

interface DemoInstalacion {
  id: string;
  clienteId: string;
  tipoServicio: TipoServicio;
  planId?: string | null;
  planNombre?: string | null;
  precio: string;
  fechaProgramada?: string | null;
  fechaInstalacion?: string | null;
  estado: 'PENDIENTE' | 'INSTALADO' | 'CANCELADO';
  latitud?: string | null;
  longitud?: string | null;
  evidenciaFoto?: string | null;
  fotoContrato?: string | null;
  fotoBoleta?: string | null;
  tecnicoId?: string | null;
  cajaTomaId?: string | null;
  observaciones?: string | null;
}

interface DemoIncidencia {
  id: string;
  clienteId: string;
  tecnicoId?: string | null;
  tipo: string;
  descripcion: string;
  prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
  estado: 'PENDIENTE' | 'TOMADO' | 'EN_PROCESO' | 'RESUELTO';
  fechaReporte: string;
  fechaToma?: string | null;
  fechaSolucion?: string | null;
  fotoAntes?: string | null;
  fotoDespues?: string | null;
  observacionesSolucion?: string | null;
}

interface DemoLogin {
  accessToken: string;
  usuario: UsuarioSesion;
}

const STORAGE_KEY = 'demo-netcontrol-db';

const INITIAL_STATE: DemoState = {
  usuarios: [
    {
      id: 'usr-admin-01',
      nombres: 'Jack Edwin',
      apellidos: 'Huamani Aiquipa',
      email: 'admin@netcontrol.com',
      telefono: '987654321',
      dni: '12345678',
      rol: 'ADMIN',
      estado: 'ACTIVO',
      passwordVisibleAdmin: 'admin123',
      password: 'admin123',
    },
    {
      id: 'usr-tec-01',
      nombres: 'Luis Alberto',
      apellidos: 'Quispe Ramos',
      email: 'tecnico1@netcontrol.com',
      telefono: '912345678',
      dni: '87654321',
      rol: 'TECNICO',
      estado: 'ACTIVO',
      passwordVisibleAdmin: 'tecnico123',
      password: 'tecnico123',
    },
    {
      id: 'usr-tec-02',
      nombres: 'Ruth Elena',
      apellidos: 'Puma Torres',
      email: 'tecnico2@netcontrol.com',
      telefono: '934567812',
      dni: '45671234',
      rol: 'TECNICO',
      estado: 'ACTIVO',
      passwordVisibleAdmin: 'tecnico123',
      password: 'tecnico123',
    },
  ],
  clientes: [
    {
      id: 'cli-001',
      nombres: 'Ana Lucia',
      apellidos: 'Palomino Gutierrez',
      dni: '74185296',
      telefono: '987111222',
      sexo: 'FEMENINO',
      direccion: 'Av. Micaela Bastidas 245',
      distrito: 'Abancay',
      provincia: 'Abancay',
      departamento: 'Apurimac',
      referencia: 'Frente a la farmacia central',
      fechaRegistro: '2026-04-02T09:15:00.000Z',
    },
    {
      id: 'cli-002',
      nombres: 'Carlos Andres',
      apellidos: 'Huillca Medina',
      dni: '75315984',
      telefono: '965222333',
      sexo: 'MASCULINO',
      direccion: 'Jr. Arequipa 512',
      distrito: 'Tamburco',
      provincia: 'Abancay',
      departamento: 'Apurimac',
      referencia: 'A media cuadra del colegio',
      fechaRegistro: '2026-04-08T14:40:00.000Z',
    },
    {
      id: 'cli-003',
      nombres: 'Miriam Sofia',
      apellidos: 'Nina Chambi',
      dni: '70246815',
      telefono: '954333444',
      sexo: 'FEMENINO',
      direccion: 'Psje. Los Rosales 113',
      distrito: 'Abancay',
      provincia: 'Abancay',
      departamento: 'Apurimac',
      referencia: 'Casa de porton verde',
      fechaRegistro: '2026-04-13T11:20:00.000Z',
    },
    {
      id: 'cli-004',
      nombres: 'Jose Manuel',
      apellidos: 'Ccapa Valencia',
      dni: '71478523',
      telefono: '943444555',
      sexo: 'MASCULINO',
      direccion: 'Av. Nunez 890',
      distrito: 'Tamburco',
      provincia: 'Abancay',
      departamento: 'Apurimac',
      referencia: 'Segundo piso, tienda azul',
      fechaRegistro: '2026-04-18T16:05:00.000Z',
    },
    {
      id: 'cli-005',
      nombres: 'Elena Marisol',
      apellidos: 'Sotelo Cruz',
      dni: '76321458',
      telefono: '976555666',
      sexo: 'OTRO',
      direccion: 'Jr. Cusco 144',
      distrito: 'Curahuasi',
      provincia: 'Abancay',
      departamento: 'Apurimac',
      referencia: 'Costado del mercado',
      fechaRegistro: '2026-04-25T10:35:00.000Z',
    },
  ],
  planes: [
    {
      id: 'plan-001',
      nombre: 'Fibra 100',
      tipoServicio: 'INTERNET',
      descripcion: 'Fibra optica para hogares con alta demanda.',
      velocidadMegas: 100,
      canalesTv: null,
      precio: '79.90',
      activo: true,
    },
    {
      id: 'plan-002',
      nombre: 'Streaming Max',
      tipoServicio: 'TV',
      descripcion: 'Parrilla HD con canales nacionales e infantiles.',
      velocidadMegas: null,
      canalesTv: 120,
      precio: '55.00',
      activo: true,
    },
    {
      id: 'plan-003',
      nombre: 'Combo Familiar 200',
      tipoServicio: 'COMBO',
      descripcion: 'Internet y TV para hogares con multiples dispositivos.',
      velocidadMegas: 200,
      canalesTv: 150,
      precio: '119.90',
      activo: true,
    },
  ],
  cajas: [
    {
      id: 'caja-001',
      codigo: 'CX-AB-01',
      nombre: 'Caja Principal Centro',
      descripcion: 'Nodo principal del casco urbano.',
      latitud: '-13.636100',
      longitud: '-72.879500',
      estado: 'OPERATIVA',
      nivel: 'NIVEL_1',
      capacidadMaxima: 24,
    },
    {
      id: 'caja-002',
      codigo: 'CX-AB-02',
      nombre: 'Caja Las Americas',
      descripcion: 'Cobertura para zona residencial este.',
      latitud: '-13.633400',
      longitud: '-72.875900',
      estado: 'OPERATIVA',
      nivel: 'NIVEL_2',
      cajaPadreId: 'caja-001',
      capacidadMaxima: 12,
    },
    {
      id: 'caja-003',
      codigo: 'CX-TB-01',
      nombre: 'Caja Tamburco Norte',
      descripcion: 'En mantenimiento preventivo.',
      latitud: '-13.620900',
      longitud: '-72.890800',
      estado: 'MANTENIMIENTO',
      nivel: 'NIVEL_1',
      capacidadMaxima: 18,
    },
  ],
  instalaciones: [
    {
      id: 'ins-001',
      clienteId: 'cli-001',
      tipoServicio: 'INTERNET',
      planId: 'plan-001',
      planNombre: 'Fibra 100',
      precio: '79.90',
      fechaProgramada: '2026-04-03T09:00:00.000Z',
      fechaInstalacion: '2026-04-03T11:30:00.000Z',
      estado: 'INSTALADO',
      latitud: '-13.635710',
      longitud: '-72.880910',
      tecnicoId: 'usr-tec-01',
      cajaTomaId: 'caja-001',
      observaciones: 'Instalacion concluida con prueba de velocidad estable.',
    },
    {
      id: 'ins-002',
      clienteId: 'cli-002',
      tipoServicio: 'COMBO',
      planId: 'plan-003',
      planNombre: 'Combo Familiar 200',
      precio: '119.90',
      fechaProgramada: '2026-05-10T15:00:00.000Z',
      estado: 'PENDIENTE',
      tecnicoId: 'usr-tec-02',
      cajaTomaId: 'caja-002',
      observaciones: 'Pendiente firma de contrato.',
    },
    {
      id: 'ins-003',
      clienteId: 'cli-003',
      tipoServicio: 'TV',
      planId: 'plan-002',
      planNombre: 'Streaming Max',
      precio: '55.00',
      fechaProgramada: '2026-04-15T13:00:00.000Z',
      fechaInstalacion: '2026-04-15T15:10:00.000Z',
      estado: 'INSTALADO',
      latitud: '-13.632820',
      longitud: '-72.878120',
      tecnicoId: 'usr-tec-02',
      cajaTomaId: 'caja-002',
      observaciones: 'Cliente solicito extension adicional de cable.',
    },
    {
      id: 'ins-004',
      clienteId: 'cli-004',
      tipoServicio: 'INTERNET',
      planId: 'plan-001',
      planNombre: 'Fibra 100',
      precio: '79.90',
      fechaProgramada: '2026-04-20T10:00:00.000Z',
      estado: 'CANCELADO',
      tecnicoId: 'usr-tec-01',
      cajaTomaId: 'caja-003',
      observaciones: 'Cliente reprogramara por obra civil.',
    },
  ],
  incidencias: [
    {
      id: 'inc-001',
      clienteId: 'cli-001',
      tecnicoId: 'usr-tec-01',
      tipo: 'Baja velocidad nocturna',
      descripcion: 'El cliente reporta caidas intermitentes en horario nocturno.',
      prioridad: 'ALTA',
      estado: 'EN_PROCESO',
      fechaReporte: '2026-05-04T20:15:00.000Z',
      fechaToma: '2026-05-05T08:00:00.000Z',
    },
    {
      id: 'inc-002',
      clienteId: 'cli-003',
      tecnicoId: 'usr-tec-02',
      tipo: 'Sin senal en decodificador',
      descripcion: 'No cargan canales HD luego de una tormenta electrica.',
      prioridad: 'MEDIA',
      estado: 'RESUELTO',
      fechaReporte: '2026-05-01T18:30:00.000Z',
      fechaToma: '2026-05-02T09:20:00.000Z',
      fechaSolucion: '2026-05-02T11:10:00.000Z',
      observacionesSolucion: 'Se reajusto la conexion y el servicio quedo estable.',
    },
    {
      id: 'inc-003',
      clienteId: 'cli-005',
      tipo: 'Corte de fibra en fachada',
      descripcion: 'El cable exterior presenta dano visible y el servicio esta inactivo.',
      prioridad: 'URGENTE',
      estado: 'PENDIENTE',
      fechaReporte: '2026-05-06T07:45:00.000Z',
    },
  ],
};

@Injectable({ providedIn: 'root' })
export class DemoDataService {
  private state = this.loadState();

  login(email: string, password: string): Observable<DemoLogin> {
    return defer(() => {
      const usuario = this.state.usuarios.find(
        (item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password,
      );
      if (!usuario) {
        throw new Error('Credenciales invalidas');
      }

      return of({
        accessToken: `demo-token-${usuario.id}`,
        usuario: this.sanitizeUsuario(usuario),
      });
    });
  }

  listarClientes() {
    return of(this.state.clientes.map((cliente) => this.attachClienteInstalaciones(cliente)));
  }

  crearCliente(payload: Partial<Cliente>) {
    const cliente: Cliente = {
      id: this.generateId('cli'),
      nombres: payload.nombres ?? '',
      apellidos: payload.apellidos ?? '',
      dni: payload.dni ?? '',
      telefono: payload.telefono ?? '',
      sexo: payload.sexo ?? null,
      direccion: payload.direccion ?? '',
      distrito: payload.distrito ?? null,
      provincia: payload.provincia ?? null,
      departamento: payload.departamento ?? null,
      referencia: payload.referencia ?? null,
      fechaRegistro: new Date().toISOString(),
    };
    this.state.clientes.unshift(cliente);
    this.persist();
    return of(this.attachClienteInstalaciones(cliente));
  }

  actualizarCliente(id: string, payload: Partial<Cliente>) {
    const cliente = this.requireById(this.state.clientes, id, 'Cliente');
    Object.assign(cliente, payload);
    this.persist();
    return of(this.attachClienteInstalaciones(cliente));
  }

  eliminarCliente(id: string) {
    this.state.clientes = this.state.clientes.filter((item) => item.id !== id);
    this.state.instalaciones = this.state.instalaciones.filter((item) => item.clienteId !== id);
    this.state.incidencias = this.state.incidencias.filter((item) => item.clienteId !== id);
    this.persist();
    return of({ ok: true });
  }

  buscarClientePorId(id: string) {
    return of(this.attachClienteInstalaciones(this.requireById(this.state.clientes, id, 'Cliente')));
  }

  listarPlanes() {
    return of(this.clone(this.state.planes));
  }

  crearPlan(payload: Partial<Plan>) {
    const plan: Plan = {
      id: this.generateId('plan'),
      nombre: payload.nombre ?? 'Nuevo plan',
      tipoServicio: payload.tipoServicio ?? 'INTERNET',
      descripcion: payload.descripcion ?? '',
      velocidadMegas: payload.velocidadMegas ?? null,
      canalesTv: payload.canalesTv ?? null,
      precio: payload.precio ?? '0.00',
      activo: payload.activo ?? true,
    };
    this.state.planes.unshift(plan);
    this.persist();
    return of(this.clone(plan));
  }

  actualizarPlan(id: string, payload: Partial<Plan>) {
    const plan = this.requireById(this.state.planes, id, 'Plan');
    Object.assign(plan, payload);
    this.state.instalaciones.forEach((instalacion) => {
      if (instalacion.planId === id) {
        instalacion.planNombre = plan.nombre;
        instalacion.tipoServicio = plan.tipoServicio;
      }
    });
    this.persist();
    return of(this.clone(plan));
  }

  eliminarPlan(id: string) {
    this.state.planes = this.state.planes.filter((item) => item.id !== id);
    this.state.instalaciones.forEach((instalacion) => {
      if (instalacion.planId === id) {
        instalacion.planId = null;
      }
    });
    this.persist();
    return of({ ok: true });
  }

  listarUsuarios() {
    return of(this.state.usuarios.map((item) => this.sanitizeUsuario(item)));
  }

  buscarUsuarioPorId(id: string) {
    return of(this.sanitizeUsuario(this.requireById(this.state.usuarios, id, 'Usuario')));
  }

  crearUsuario(payload: Partial<DemoUsuario>) {
    const usuario: DemoUsuario = {
      id: this.generateId('usr'),
      nombres: payload.nombres ?? '',
      apellidos: payload.apellidos ?? '',
      email: payload.email ?? '',
      telefono: payload.telefono ?? '',
      dni: payload.dni ?? '',
      rol: payload.rol ?? 'TECNICO',
      estado: 'ACTIVO',
      passwordVisibleAdmin: payload.password ?? 'demo123',
      password: payload.password ?? 'demo123',
    };
    this.state.usuarios.unshift(usuario);
    this.persist();
    return of(this.sanitizeUsuario(usuario));
  }

  actualizarUsuario(id: string, payload: Partial<DemoUsuario>) {
    const usuario = this.requireById(this.state.usuarios, id, 'Usuario');
    Object.assign(usuario, payload);
    if (payload.password) {
      usuario.passwordVisibleAdmin = payload.password;
    }
    this.persist();
    return of(this.sanitizeUsuario(usuario));
  }

  eliminarUsuario(id: string) {
    this.state.usuarios = this.state.usuarios.filter((item) => item.id !== id);
    this.state.instalaciones.forEach((instalacion) => {
      if (instalacion.tecnicoId === id) {
        instalacion.tecnicoId = null;
      }
    });
    this.state.incidencias.forEach((incidencia) => {
      if (incidencia.tecnicoId === id) {
        incidencia.tecnicoId = null;
      }
    });
    this.persist();
    return of({ ok: true });
  }

  listarCajas() {
    return of(this.state.cajas.map((caja) => this.resolveCaja(caja)));
  }

  crearCaja(payload: Partial<DemoCaja>) {
    const caja: DemoCaja = {
      id: this.generateId('caja'),
      codigo: payload.codigo ?? '',
      nombre: payload.nombre ?? '',
      descripcion: payload.descripcion ?? '',
      latitud: payload.latitud ?? '',
      longitud: payload.longitud ?? '',
      estado: payload.estado ?? 'OPERATIVA',
      nivel: payload.nivel ?? 'NIVEL_1',
      cajaPadreId: payload.cajaPadreId ?? null,
      capacidadMaxima: payload.capacidadMaxima ?? 8,
    };
    this.state.cajas.unshift(caja);
    this.persist();
    return of(this.resolveCaja(caja));
  }

  actualizarCaja(id: string, payload: Partial<DemoCaja>) {
    const caja = this.requireById(this.state.cajas, id, 'Caja');
    Object.assign(caja, payload);
    this.persist();
    return of(this.resolveCaja(caja));
  }

  eliminarCaja(id: string) {
    this.state.cajas = this.state.cajas.filter((item) => item.id !== id);
    this.state.instalaciones.forEach((instalacion) => {
      if (instalacion.cajaTomaId === id) {
        instalacion.cajaTomaId = null;
      }
    });
    this.persist();
    return of({ ok: true });
  }

  listarInstalaciones() {
    return of(this.state.instalaciones.map((item) => this.resolveInstalacion(item)));
  }

  crearInstalacion(payload: Partial<DemoInstalacion>) {
    const plan = payload.planId ? this.state.planes.find((item) => item.id === payload.planId) : null;
    const instalacion: DemoInstalacion = {
      id: this.generateId('ins'),
      clienteId: payload.clienteId ?? '',
      tipoServicio: payload.tipoServicio ?? plan?.tipoServicio ?? 'INTERNET',
      planId: payload.planId ?? null,
      planNombre: payload.planNombre ?? plan?.nombre ?? null,
      precio: payload.precio ?? plan?.precio ?? '0.00',
      fechaProgramada: payload.fechaProgramada ?? new Date().toISOString(),
      fechaInstalacion: payload.fechaInstalacion ?? null,
      estado: payload.estado ?? 'PENDIENTE',
      tecnicoId: payload.tecnicoId ?? null,
      cajaTomaId: payload.cajaTomaId ?? null,
      latitud: payload.latitud ?? null,
      longitud: payload.longitud ?? null,
      observaciones: payload.observaciones ?? null,
      evidenciaFoto: null,
      fotoContrato: null,
      fotoBoleta: null,
    };
    this.state.instalaciones.unshift(instalacion);
    this.persist();
    return of(this.resolveInstalacion(instalacion));
  }

  actualizarInstalacion(id: string, payload: Partial<DemoInstalacion>) {
    const instalacion = this.requireById(this.state.instalaciones, id, 'Instalacion');
    const plan = payload.planId ? this.state.planes.find((item) => item.id === payload.planId) : null;
    Object.assign(instalacion, payload);
    if (plan) {
      instalacion.planNombre = plan.nombre;
      instalacion.tipoServicio = plan.tipoServicio;
      instalacion.precio = payload.precio ?? plan.precio;
    }
    this.persist();
    return of(this.resolveInstalacion(instalacion));
  }

  subirArchivoInstalacion(id: string, tipo: 'domicilio' | 'contrato' | 'boleta', archivo: File) {
    return from(this.fileToDataUrl(archivo)).pipe(
      map((contenido) => {
        const instalacion = this.requireById(this.state.instalaciones, id, 'Instalacion');
        if (tipo === 'domicilio') instalacion.evidenciaFoto = contenido;
        if (tipo === 'contrato') instalacion.fotoContrato = contenido;
        if (tipo === 'boleta') instalacion.fotoBoleta = contenido;
        this.persist();
        return this.resolveInstalacion(instalacion);
      }),
    );
  }

  eliminarInstalacion(id: string) {
    this.state.instalaciones = this.state.instalaciones.filter((item) => item.id !== id);
    this.persist();
    return of({ ok: true });
  }

  listarIncidencias() {
    return of(this.state.incidencias.map((item) => this.resolveIncidencia(item)));
  }

  crearIncidencia(payload: Partial<DemoIncidencia>) {
    const incidencia: DemoIncidencia = {
      id: this.generateId('inc'),
      clienteId: payload.clienteId ?? '',
      tecnicoId: null,
      tipo: payload.tipo ?? '',
      descripcion: payload.descripcion ?? '',
      prioridad: payload.prioridad ?? 'MEDIA',
      estado: 'PENDIENTE',
      fechaReporte: new Date().toISOString(),
      observacionesSolucion: null,
    };
    this.state.incidencias.unshift(incidencia);
    this.persist();
    return of(this.resolveIncidencia(incidencia));
  }

  actualizarIncidencia(id: string, payload: Partial<DemoIncidencia>) {
    const incidencia = this.requireById(this.state.incidencias, id, 'Incidencia');
    Object.assign(incidencia, payload);
    if (payload.estado === 'RESUELTO' && !incidencia.fechaSolucion) {
      incidencia.fechaSolucion = new Date().toISOString();
    }
    this.persist();
    return of(this.resolveIncidencia(incidencia));
  }

  tomarIncidencia(id: string) {
    const usuario = this.getSessionUser();
    const incidencia = this.requireById(this.state.incidencias, id, 'Incidencia');
    incidencia.tecnicoId = usuario?.rol === 'TECNICO' ? usuario.id : this.firstTecnicoId();
    incidencia.estado = 'TOMADO';
    incidencia.fechaToma = new Date().toISOString();
    this.persist();
    return of(this.resolveIncidencia(incidencia));
  }

  resolverIncidencia(id: string, payload: { fotoDespues?: string; observacionesSolucion?: string }) {
    const incidencia = this.requireById(this.state.incidencias, id, 'Incidencia');
    incidencia.estado = 'RESUELTO';
    incidencia.fechaSolucion = new Date().toISOString();
    incidencia.observacionesSolucion = payload.observacionesSolucion ?? incidencia.observacionesSolucion ?? null;
    incidencia.fotoDespues = payload.fotoDespues ?? incidencia.fotoDespues ?? null;
    this.persist();
    return of(this.resolveIncidencia(incidencia));
  }

  eliminarIncidencia(id: string) {
    this.state.incidencias = this.state.incidencias.filter((item) => item.id !== id);
    this.persist();
    return of({ ok: true });
  }

  resumenGeneral() {
    return of(this.buildResumen());
  }

  reset() {
    this.state = this.clone(INITIAL_STATE);
    this.persist();
  }

  private buildResumen(): ResumenGeneral {
    const instalaciones = this.state.instalaciones;
    const incidencias = this.state.incidencias;
    const tecnicos = this.state.usuarios.filter((item) => item.rol === 'TECNICO');

    return {
      instalaciones: {
        total: instalaciones.length,
        instaladas: instalaciones.filter((item) => item.estado === 'INSTALADO').length,
        ingresos_estimados: instalaciones
          .filter((item) => item.estado === 'INSTALADO')
          .reduce((total, item) => total + Number(item.precio || 0), 0),
      },
      incidencias: {
        total: incidencias.length,
        pendientes: incidencias.filter((item) => item.estado !== 'RESUELTO').length,
        resueltas: incidencias.filter((item) => item.estado === 'RESUELTO').length,
      },
      rendimientoTecnicos: tecnicos.map((tecnico) => {
        const asignadas = instalaciones.filter((item) => item.tecnicoId === tecnico.id);
        const completadas = asignadas.filter((item) => item.estado === 'INSTALADO').length;
        return {
          tecnico: `${tecnico.nombres} ${tecnico.apellidos}`,
          instalaciones: asignadas.length,
          completadas,
        };
      }),
    };
  }

  private attachClienteInstalaciones(cliente: Cliente): Cliente {
    const instalaciones = this.state.instalaciones
      .filter((item) => item.clienteId === cliente.id)
      .map((item) => ({
        id: item.id,
        latitud: item.latitud ?? null,
        longitud: item.longitud ?? null,
        evidenciaFoto: item.evidenciaFoto ?? null,
        fotoContrato: item.fotoContrato ?? null,
        fotoBoleta: item.fotoBoleta ?? null,
        estado: item.estado,
        fechaInstalacion: item.fechaInstalacion ?? null,
        fechaProgramada: item.fechaProgramada ?? null,
      }));

    return {
      ...this.clone(cliente),
      instalaciones,
    };
  }

  private resolveCaja(caja: DemoCaja): CajaToma {
    const cajaPadre = caja.cajaPadreId ? this.state.cajas.find((item) => item.id === caja.cajaPadreId) : null;
    return {
      ...this.clone(caja),
      cajaPadre: cajaPadre
        ? {
            id: cajaPadre.id,
            codigo: cajaPadre.codigo,
            nombre: cajaPadre.nombre,
          }
        : null,
      instalaciones: this.state.instalaciones
        .filter((item) => item.cajaTomaId === caja.id)
        .map((item) => ({ id: item.id, estado: item.estado })),
    };
  }

  private resolveInstalacion(item: DemoInstalacion): Instalacion {
    const cliente = this.requireById(this.state.clientes, item.clienteId, 'Cliente');
    const tecnico = item.tecnicoId ? this.state.usuarios.find((usuario) => usuario.id === item.tecnicoId) : null;
    const caja = item.cajaTomaId ? this.state.cajas.find((cajaActual) => cajaActual.id === item.cajaTomaId) : null;

    return {
      ...this.clone(item),
      cliente: {
        id: cliente.id,
        nombres: cliente.nombres,
        apellidos: cliente.apellidos,
        direccion: cliente.direccion,
        telefono: cliente.telefono,
      },
      tecnico: tecnico
        ? {
            id: tecnico.id,
            nombres: tecnico.nombres,
            apellidos: tecnico.apellidos,
          }
        : null,
      cajaToma: caja
        ? {
            id: caja.id,
            codigo: caja.codigo,
            nombre: caja.nombre,
          }
        : null,
    };
  }

  private resolveIncidencia(item: DemoIncidencia): Incidencia {
    const cliente = this.requireById(this.state.clientes, item.clienteId, 'Cliente');
    const tecnico = item.tecnicoId ? this.state.usuarios.find((usuario) => usuario.id === item.tecnicoId) : null;

    return {
      ...this.clone(item),
      cliente: {
        id: cliente.id,
        nombres: cliente.nombres,
        apellidos: cliente.apellidos,
        direccion: cliente.direccion,
      },
      tecnico: tecnico
        ? {
            id: tecnico.id,
            nombres: tecnico.nombres,
            apellidos: tecnico.apellidos,
          }
        : null,
    };
  }

  private sanitizeUsuario(usuario: DemoUsuario): UsuarioSesion {
    const { password, ...resto } = usuario;
    return this.clone(resto);
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
      reader.readAsDataURL(file);
    });
  }

  private firstTecnicoId() {
    return this.state.usuarios.find((item) => item.rol === 'TECNICO')?.id ?? null;
  }

  private getSessionUser() {
    const raw = localStorage.getItem('usuario');
    if (!raw) return null;
    const session = JSON.parse(raw) as UsuarioSesion;
    return this.state.usuarios.find((item) => item.id === session.id) ?? null;
  }

  private loadState(): DemoState {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return this.clone(INITIAL_STATE);
    }

    try {
      return {
        ...this.clone(INITIAL_STATE),
        ...JSON.parse(raw),
      } as DemoState;
    } catch {
      return this.clone(INITIAL_STATE);
    }
  }

  private persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  private generateId(prefix: string) {
    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private requireById<T extends { id: string }>(items: T[], id: string, label: string) {
    const found = items.find((item) => item.id === id);
    if (!found) {
      throw new Error(`${label} no encontrado`);
    }
    return found;
  }

  private clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
  }
}
