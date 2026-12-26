import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../api.config';
import { AuthService } from '../../core/auth/auth.service';
import { Restaurant } from '../../restaurant';

@Component({
  selector: 'app-owner-portal',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  template: `
    <div class="owner-shell">
      <aside class="owner-sidebar" aria-label="Owner navigation">
        <a class="owner-brand" routerLink="/restaurants">
          <span class="brand-mark" aria-hidden="true">F</span>
          <span>FoodHub Owner</span>
        </a>

        @if (restaurant(); as owned) {
          <div class="owner-restaurant-pill">
            <p class="owner-pill-label">Assigned kitchen</p>
            <strong>{{ owned.name }}</strong>
            <span>{{ owned.open ? 'Open' : 'Closed' }} · {{ owned.cuisine }}</span>
          </div>
        }

        <nav class="owner-nav">
          <a class="owner-nav-link is-active" routerLink="/owner">Overview</a>
          <a class="owner-nav-link" routerLink="/restaurants">View storefront</a>
        </nav>

        <button class="owner-signout" type="button" (click)="signOut()">
          Sign out
        </button>
      </aside>

      <main class="owner-main">
        <header class="owner-header">
          <div>
            <p class="eyebrow">Restaurant Owner Portal</p>
            <h1>Welcome, {{ authService.user()?.fullName }}</h1>
          </div>
        </header>

        @if (loading()) {
          <section class="owner-card" aria-busy="true">
            <p>Loading your restaurant details...</p>
          </section>
        } @else if (error()) {
          <section class="owner-card" role="alert">
            <h2>Could not load your restaurant</h2>
            <p>{{ error() }}</p>
            <button class="button button-primary" type="button" (click)="loadOwnedRestaurant()">
              Try again
            </button>
          </section>
        } @else if (restaurant(); as owned) {
          <section class="owner-card">
            <div class="owner-card-head">
              <div>
                <p class="eyebrow">Verified owner access</p>
                <h2>{{ owned.name }}</h2>
              </div>
              <span class="status-badge" [class.is-open]="owned.open" [class.is-closed]="!owned.open">
                <span class="status-dot" aria-hidden="true"></span>
                {{ owned.open ? 'Open' : 'Closed' }}
              </span>
            </div>
            <p class="owner-meta">
              Cuisine: <strong>{{ owned.cuisine }}</strong> · Delivery fee:
              <strong class="tabular">{{ owned.deliveryFee | currency: 'EGP' }}</strong>
            </p>
            <a class="button button-secondary" [routerLink]="['/restaurants', owned.id, 'menu']">
              Open public menu
            </a>
          </section>

          <section class="owner-next-grid" aria-label="Upcoming owner tools">
            <article class="owner-card">
              <h3>Incoming Orders</h3>
              <p>Accept, reject, prepare, and mark cash-on-delivery orders ready (Phase 4).</p>
            </article>
            <article class="owner-card">
              <h3>Menu Availability</h3>
              <p>Toggle dish availability and out-of-stock ingredients in real time (Phase 4).</p>
            </article>
          </section>
        }
      </main>
    </div>
  `,
})
export class OwnerPortalComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly router = inject(Router);

  readonly restaurant = signal<Restaurant | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadOwnedRestaurant();
  }

  loadOwnedRestaurant(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http.get<Restaurant>(`${this.apiBaseUrl}/owner/restaurant`).subscribe({
      next: (owned) => {
        this.restaurant.set(owned);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No restaurant could be loaded for this owner account.');
        this.loading.set(false);
      },
    });
  }

  signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/restaurants']);
  }
}
