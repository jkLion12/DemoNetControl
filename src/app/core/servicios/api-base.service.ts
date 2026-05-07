import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiBaseService {
  protected readonly http = inject(HttpClient);
  protected readonly apiUrl = 'http://localhost:3000/api';
  protected readonly backendUrl = 'http://localhost:3000';

  protected absolutizarRutaArchivo(ruta?: string | null) {
    if (!ruta) return ruta ?? null;
    if (/^https?:\/\//i.test(ruta)) return ruta;
    return `${this.backendUrl}${ruta.startsWith('/') ? ruta : `/${ruta}`}`;
  }
}
