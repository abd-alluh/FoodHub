import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../../api.config';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const apiBaseUrl = inject(API_BASE_URL);
  const token = authService.token();

  const isApiRequest = req.url.startsWith(`${apiBaseUrl}/`) || req.url === apiBaseUrl;
  const isAuthCredentialsRequest =
    req.url === `${apiBaseUrl}/auth/login` || req.url === `${apiBaseUrl}/auth/register`;

  const outgoing =
    isApiRequest && token && !req.headers.has('Authorization')
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(outgoing).pipe(
    catchError((err: unknown) => {
      if (
        isApiRequest &&
        !isAuthCredentialsRequest &&
        err instanceof HttpErrorResponse &&
        err.status === 401 &&
        authService.token()
      ) {
        authService.clearSession();
      }
      return throwError(() => err);
    }),
  );
};
