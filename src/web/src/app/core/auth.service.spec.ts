import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, UserDto } from './auth.service';
import { AuthTokenStore } from './auth-token.store';
import { authTokenInterceptor } from './auth-token.interceptor';

describe('AuthService production identity', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let tokenStore: AuthTokenStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authTokenInterceptor])),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    tokenStore = TestBed.inject(AuthTokenStore);
  });

  afterEach(() => http.verify());

  it('does not invent an owner when the backend rejects an unauthenticated request', () => {
    http.expectOne('/api/identity/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/identity/auth-config').flush({ requiresGoogleSignIn: true, googleClientId: 'web-client' });

    expect(service.currentUser()).toBeNull();
    expect(service.isTechnical()).toBe(false);
    expect(service.authConfig()?.googleClientId).toBe('web-client');
  });

  it('sends the Google ID token as a bearer token and accepts only the API identity response', () => {
    http.expectOne('/api/identity/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/identity/auth-config').flush({ requiresGoogleSignIn: true, googleClientId: 'web-client' });
    service.signInWithGoogle('google-id-token');

    const request = http.expectOne('/api/identity/me');
    expect(request.request.headers.get('Authorization')).toBe('Bearer google-id-token');
    request.flush({
      id: 'owner-id',
      email: 'silverio.bernal@gmail.com',
      isOwner: true,
      isActive: true,
      roles: ['TECHNICAL', 'EDITORIAL'],
      createdAtUtc: new Date().toISOString()
    } satisfies UserDto);

    expect(service.currentUser()?.isOwner).toBe(true);
    expect(service.isTechnical()).toBe(true);
  });

  it('clears a rejected Google token and remains unauthenticated', () => {
    http.expectOne('/api/identity/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/identity/auth-config').flush({ requiresGoogleSignIn: true, googleClientId: 'web-client' });
    service.signInWithGoogle('rejected-token');
    http.expectOne('/api/identity/me').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(tokenStore.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(service.authError()).toContain('cuenta Google invitada');
  });
});
