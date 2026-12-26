import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TopbarComponent } from '../../shared/components/topbar.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main class="page auth-page">
        <section class="auth-card" aria-labelledby="register-title">
          <p class="eyebrow">Customer account</p>
          <h1 id="register-title">Create your FoodHub account</h1>
          <p class="auth-subtitle">
            Sign up to save delivery details and place cash-on-delivery orders.
          </p>

          @if (serverError()) {
            <div class="auth-alert" role="alert">
              {{ serverError() }}
            </div>
          }

          <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="form-field">
              <label for="register-name">Full name</label>
              <input
                id="register-name"
                type="text"
                formControlName="fullName"
                autocomplete="name"
                placeholder="e.g. Nour Hassan"
              />
              @if (form.controls.fullName.touched && form.controls.fullName.invalid) {
                <p class="field-error">Full name must be at least 2 characters.</p>
              }
            </div>

            <div class="form-field">
              <label for="register-email">Email address</label>
              <input
                id="register-email"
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
              <label for="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                formControlName="password"
                autocomplete="new-password"
                placeholder="At least 8 characters"
              />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="field-error">Password must be between 8 and 72 characters.</p>
              }
            </div>

            <button class="button button-primary auth-submit" type="submit" [disabled]="submitting()">
              {{ submitting() ? 'Creating account...' : 'Create account' }}
            </button>
          </form>

          <p class="auth-switch">
            Already have an account?
            <a routerLink="/login" queryParamsHandling="merge">Sign in</a>
          </p>
        </section>
      </main>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.serverError.set(null);

    this.authService.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const safeReturnUrl = returnUrl && returnUrl.startsWith('/') ? returnUrl : null;
        void this.router.navigateByUrl(safeReturnUrl ?? '/restaurants');
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && err.error?.detail) {
          this.serverError.set(String(err.error.detail));
        } else {
          this.serverError.set('Could not create your account right now. Please try again.');
        }
      },
    });
  }
}
