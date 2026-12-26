import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('attaches Authorization Bearer header to /api requests when signed in', () => {
    authService.token.set('jwt-token-123');

    http.get('/api/auth/me').subscribe();

    const req = httpMock.expectOne('/api/auth/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-123');
    req.flush({ id: 1, fullName: 'Test', email: 'test@example.com', role: 'CUSTOMER', restaurantId: null });
  });

  it('clears session when a protected /api request returns 401', () => {
    authService.token.set('expired-token');

    let caughtStatus = 0;
    http.get('/api/owner/restaurant').subscribe({
      error: (err) => {
        caughtStatus = err.status;
      },
    });

    const req = httpMock.expectOne('/api/owner/restaurant');
    req.flush({ status: 401, code: 'UNAUTHORIZED' }, { status: 401, statusText: 'Unauthorized' });

    expect(caughtStatus).toBe(401);
    expect(authService.token()).toBeNull();
  });
});
