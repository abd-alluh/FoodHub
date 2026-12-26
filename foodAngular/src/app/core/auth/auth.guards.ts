import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.hydrateSession();

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

export const ownerGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.hydrateSession();

  if (authService.isOwner()) {
    return true;
  }

  if (authService.isAuthenticated()) {
    return router.createUrlTree(['/restaurants']);
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

export const guestOnlyGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.hydrateSession();

  if (!authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([authService.isOwner() ? '/owner' : '/restaurants']);
};
