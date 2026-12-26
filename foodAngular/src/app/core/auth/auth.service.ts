import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, tap } from 'rxjs';
import { API_BASE_URL } from '../../api.config';
import { AuthResponse, LoginPayload, RegisterPayload, UserProfile } from './auth.models';

const TOKEN_STORAGE_KEY = 'foodhub.auth.token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly platformId = inject(PLATFORM_ID);

  private hydrationPromise: Promise<void> | null = null;

  readonly token = signal<string | null>(this.readStoredToken());
  readonly user = signal<UserProfile | null>(null);
  readonly initialized = signal(false);

  readonly isAuthenticated = computed(() => Boolean(this.token() && this.user()));
  readonly isOwner = computed(() => this.user()?.role === 'OWNER');
  readonly isCustomer = computed(() => this.user()?.role === 'CUSTOMER');

  hydrateSession(): Promise<void> {
    if (this.initialized()) {
      return Promise.resolve();
    }
    if (this.hydrationPromise) {
      return this.hydrationPromise;
    }

    const existingToken = this.token();
    if (!existingToken) {
      this.initialized.set(true);
      return Promise.resolve();
    }

    this.hydrationPromise = firstValueFrom(
      this.http.get<UserProfile>(`${this.apiBaseUrl}/auth/me`),
    )
      .then((profile) => {
        this.user.set(profile);
      })
      .catch((err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.clearSession();
        }
      })
      .finally(() => {
        this.initialized.set(true);
        this.hydrationPromise = null;
      });

    return this.hydrationPromise;
  }

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiBaseUrl}/auth/register`, payload)
      .pipe(tap((response) => this.applyAuthResponse(response)));
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiBaseUrl}/auth/login`, payload)
      .pipe(tap((response) => this.applyAuthResponse(response)));
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    this.token.set(null);
    this.user.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  private applyAuthResponse(response: AuthResponse): void {
    this.token.set(response.token);
    this.user.set(response.user);
    this.initialized.set(true);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    }
  }

  private readStoredToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }
}
