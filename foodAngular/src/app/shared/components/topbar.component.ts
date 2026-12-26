import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { CartService } from '../../features/cart/cart.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" routerLink="/restaurants" aria-label="FoodHub home">
          <span class="brand-mark" aria-hidden="true">F</span>
          <span>FoodHub</span>
        </a>

        <nav class="primary-nav" aria-label="Main navigation">
          <a
            class="nav-link"
            routerLink="/restaurants"
            routerLinkActive="is-current"
            [routerLinkActiveOptions]="{ exact: false }"
          >
            Restaurants
          </a>
          @if (authService.isCustomer()) {
            <a class="nav-link" routerLink="/orders" routerLinkActive="is-current">
              My Orders
            </a>
          }
          @if (authService.isOwner()) {
            <a class="nav-link" routerLink="/owner" routerLinkActive="is-current">
              Owner Portal
            </a>
          }
        </nav>

        <div class="topbar-actions">
          @if (!authService.isOwner()) {
            <a
              class="cart-pill"
              routerLink="/cart"
              routerLinkActive="is-current"
              aria-label="Shopping cart"
            >
              <span>Cart</span>
              @if (cartService.itemCount() > 0) {
                <span class="cart-pill-count">{{ cartService.itemCount() }}</span>
                <span class="cart-pill-total">{{ cartService.total() | currency: 'EGP' }}</span>
              }
            </a>
          }

          @if (authService.user(); as currentUser) {
            <div class="account-chip">
              <span class="account-name">{{ currentUser.fullName }}</span>
              <span class="account-role">{{ currentUser.role === 'OWNER' ? 'Owner' : 'Customer' }}</span>
            </div>
            <button class="button button-secondary topbar-btn" type="button" (click)="signOut()">
              Sign out
            </button>
          } @else {
            <a class="nav-link" routerLink="/login" routerLinkActive="is-current">Sign in</a>
            <a class="button button-primary topbar-btn" routerLink="/register">Create account</a>
          }
        </div>
      </div>
    </header>
  `,
})
export class TopbarComponent {
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/restaurants']);
  }
}
