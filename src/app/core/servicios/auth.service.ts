import { computed, inject, Injectable, signal } from '@angular/core';
import { map, tap } from 'rxjs/operators';
import { DemoDataService } from './demo-data.service';
import { UsuarioSesion } from '../modelos/usuario.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly demoData = inject(DemoDataService);
  private readonly tokenSignal = signal<string | null>(localStorage.getItem('token'));
  private readonly usuarioSignal = signal<UsuarioSesion | null>(
    JSON.parse(localStorage.getItem('usuario') ?? 'null'),
  );

  readonly autenticado = computed(() => !!this.tokenSignal());
  readonly usuario = this.usuarioSignal.asReadonly();

  login(email: string, password: string) {
    return this.demoData.login(email, password).pipe(
      tap((respuesta) => {
        localStorage.setItem('token', respuesta.accessToken);
        localStorage.setItem('usuario', JSON.stringify(respuesta.usuario));
        this.tokenSignal.set(respuesta.accessToken);
        this.usuarioSignal.set(respuesta.usuario);
      }),
      map((respuesta) => respuesta.usuario),
    );
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.tokenSignal.set(null);
    this.usuarioSignal.set(null);
  }
}
