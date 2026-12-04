import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { environment } from '../environments/environment';

import { routes } from './app.routes';
import { authTokenInterceptor } from './core/auth-token.interceptor';

const primeNgConfig: any = {
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: '.dark'
    }
  }
};

if (environment.primengLicenseKey) {
  primeNgConfig.license = environment.primengLicenseKey;
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([authTokenInterceptor])),
    provideAnimationsAsync(),
    providePrimeNG(primeNgConfig)
  ]
};
