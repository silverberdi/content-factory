import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthTokenStore } from './auth-token.store';

export interface UserDto {
  id: string;
  email: string;
  isOwner: boolean;
  isActive: boolean;
  roles: string[];
  createdAtUtc: string;
}

export interface GoogleAuthConfigurationDto {
  requiresGoogleSignIn: boolean;
  googleClientId: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenStore = inject(AuthTokenStore);
  private readonly baseUrl = environment.apiUrl || 'http://localhost:5000/api';

  readonly currentUser = signal<UserDto | null>(null);
  readonly isLoading = signal(true);
  readonly authConfig = signal<GoogleAuthConfigurationDto | null>(null);
  readonly authError = signal<string | null>(null);

  constructor() {
    this.loadCurrentUser();
  }

  private loadCurrentUser(): void {
    this.http.get<UserDto>(`${this.baseUrl}/identity/me`).subscribe({
      next: user => {
        this.currentUser.set(user);
        this.isLoading.set(false);
      },
      error: () => {
        this.currentUser.set(null);
        this.isLoading.set(false);
        this.loadAuthConfiguration();
      }
    });
  }

  private loadAuthConfiguration(): void {
    this.http.get<GoogleAuthConfigurationDto>(`${this.baseUrl}/identity/auth-config`).subscribe({
      next: config => {
        this.authConfig.set(config);
        if (config.requiresGoogleSignIn && !config.googleClientId) {
          this.authError.set('Falta configurar el cliente de Google para iniciar sesión.');
        }
      },
      error: () => this.authError.set('No se pudo cargar la configuración de acceso. Recarga la página para volver a intentar.')
    });
  }

  signInWithGoogle(idToken: string): void {
    this.authError.set(null);
    this.isLoading.set(true);
    this.tokenStore.set(idToken);
    this.http.get<UserDto>(`${this.baseUrl}/identity/me`).subscribe({
      next: user => {
        this.currentUser.set(user);
        this.isLoading.set(false);
      },
      error: () => {
        this.tokenStore.clear();
        this.currentUser.set(null);
        this.authError.set('No se pudo verificar el acceso. Usa la cuenta Google invitada.');
        this.isLoading.set(false);
      }
    });
  }

  signOut(): void {
    this.tokenStore.clear();
    this.currentUser.set(null);
    this.authError.set(null);
    this.isLoading.set(false);
  }

  isTechnical(): boolean {
    const user = this.currentUser();
    return user ? user.roles.includes('TECHNICAL') || user.isOwner : false;
  }

  isEditorial(): boolean {
    const user = this.currentUser();
    return user ? user.roles.includes('EDITORIAL') || user.isOwner : false;
  }
}
