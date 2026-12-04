import { AfterViewInit, Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { filter, take } from 'rxjs';
import { AuthService } from './auth.service';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityApi {
  initialize(options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }): void;
  renderButton(element: HTMLElement, options: { theme: string; size: string; text: string; shape: string; width: number }): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentityApi } };
  }
}

@Component({
  selector: 'app-google-sign-in',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="min-h-screen flex items-center justify-center p-5 bg-[var(--app-bg)] text-[var(--app-text)]">
      <section class="w-full max-w-sm rounded-xl border border-[var(--app-card-border)] bg-[var(--app-card-bg)] p-6 shadow-sm" aria-labelledby="signin-title">
        <div class="mb-5 flex items-center gap-3">
          <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white"><i class="pi pi-bolt"></i></span>
          <div>
            <h1 id="signin-title" class="text-base font-semibold">Content Factory</h1>
            <p class="text-xs text-[var(--app-muted)]">Inicia sesión para continuar</p>
          </div>
        </div>

        <p *ngIf="auth.authError() || errorMessage()" class="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300" role="alert">
          {{ auth.authError() || errorMessage() }}
        </p>

        <div #googleButton class="flex min-h-11 justify-center" aria-label="Iniciar sesión con Google"></div>
        <p class="mt-4 text-center text-xs text-[var(--app-muted)]">El acceso requiere una invitación activa.</p>
      </section>
    </main>
  `
})
export class GoogleSignInComponent implements AfterViewInit {
  @ViewChild('googleButton') private googleButton?: ElementRef<HTMLElement>;
  readonly auth = inject(AuthService);
  readonly errorMessage = signal<string | null>(null);
  private readonly authConfig$ = toObservable(this.auth.authConfig);

  ngAfterViewInit(): void {
    this.authConfig$
      .pipe(filter((config): config is NonNullable<typeof config> => config !== null), take(1))
      .subscribe(config => void this.initialize(config.googleClientId, config.requiresGoogleSignIn));
  }

  private async initialize(clientId: string | null, requiresGoogleSignIn: boolean): Promise<void> {
    if (!requiresGoogleSignIn) {
      this.errorMessage.set('El proveedor de acceso no está disponible. Contacta al administrador.');
      return;
    }
    if (!clientId) return;

    try {
      await this.loadGoogleIdentityScript();
      const google = window.google?.accounts.id;
      const host = this.googleButton?.nativeElement;
      if (!google || !host) throw new Error('Google sign-in is unavailable.');

      google.initialize({
        client_id: clientId,
        callback: response => {
          if (response.credential) this.auth.signInWithGoogle(response.credential);
          else this.errorMessage.set('Google no devolvió una credencial de acceso. Inténtalo de nuevo.');
        }
      });
      google.renderButton(host, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 280 });
    } catch {
      this.errorMessage.set('No se pudo cargar el inicio de sesión de Google. Revisa tu conexión e inténtalo de nuevo.');
    }
  }

  private loadGoogleIdentityScript(): Promise<void> {
    if (window.google?.accounts.id) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-google-identity]');
      const script = existing ?? document.createElement('script');
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener('error', () => reject(new Error('Google Identity Services failed to load.')), { once: true });
      if (!existing) {
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.dataset['googleIdentity'] = 'true';
        document.head.appendChild(script);
      }
    });
  }
}
