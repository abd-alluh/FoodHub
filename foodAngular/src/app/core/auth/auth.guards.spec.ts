import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard, ownerGuard } from './auth.guards';
import { AuthService } from './auth.service';

describe('auth guards', () => {
  function setupGuardTest(role: 'GUEST' | 'CUSTOMER' | 'OWNER') {
    const authStub = {
      hydrateSession: () => Promise.resolve(),
      isAuthenticated: () => role !== 'GUEST',
      isOwner: () => role === 'OWNER',
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authStub },
      ],
    });

    return TestBed.inject(Router);
  }

  it('redirects guests from authGuard to /login with returnUrl', async () => {
    const router = setupGuardTest('GUEST');
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/orders' } as RouterStateSnapshot),
    );

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Forders');
  });

  it('blocks customers from ownerGuard and allows owners', async () => {
    const customerRouter = setupGuardTest('CUSTOMER');
    const customerResult = await TestBed.runInInjectionContext(() =>
      ownerGuard({} as ActivatedRouteSnapshot, { url: '/owner' } as RouterStateSnapshot),
    );
    expect(customerRouter.serializeUrl(customerResult as UrlTree)).toBe('/restaurants');

    TestBed.resetTestingModule();
    setupGuardTest('OWNER');
    const ownerResult = await TestBed.runInInjectionContext(() =>
      ownerGuard({} as ActivatedRouteSnapshot, { url: '/owner' } as RouterStateSnapshot),
    );
    expect(ownerResult).toBe(true);
  });
});
