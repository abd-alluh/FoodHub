import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TopbarComponent } from '../../shared/components/topbar.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main class="page auth-page">
        <section class="auth-card" aria-labelledby="login-title">
          <p class="eyebrow">Welcome back</p>
          <h1 id="login-title">Sign in to FoodHub</h1>
          <p class="auth-subtitle">
            Sign in with your customer or restaurant owner account.
          </p>

          @if (serverError()) {
            <div class="auth-alert" role="alert">
              {{ serverError() }}
            </div>
          }

          <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="form-field">
              <label for="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                formControlName="email"
                autocomplete="email"
                placeholder="you@example.com"
              />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <p class="field-error">Please enter a valid email address.</p>
              }
            </div>

            <div class="form-field">
              <label for="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                formControlName="password"
                autocomplete="current-password"
                placeholder="Enter your password"
              />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="field-error">Password is required.</p>
              }
            </div>

            <button class="button button-primary auth-submit" type="submit" [disabled]="submitting()">
              {{ submitting() ? 'Signing in...' : 'Sign in' }}
            </button>
          </form>

          <p class="auth-switch">
            New to FoodHub?
            <a routerLink="/register" queryParamsHandling="merge">Create a customer account</a>
          </p>
        </section>
      </main>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.serverError.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.submitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const safeReturnUrl = returnUrl && returnUrl.startsWith('/') ? returnUrl : null;
        const defaultTarget = response.user.role === 'OWNER' ? '/owner' : '/restaurants';
        void this.router.navigateByUrl(safeReturnUrl ?? defaultTarget);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && err.error?.detail) {
          this.serverError.set(String(err.error.detail));
        } else {
          this.serverError.set('Could not sign in right now. Please try again.');
        }
      },
    });
  }
}
