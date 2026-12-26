import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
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
          @if (authService.isOwner()) {
            <a class="nav-link" routerLink="/owner" routerLinkActive="is-current">
              Owner Portal
            </a>
          }
        </nav>

        <div class="topbar-actions">
          <span class="delivery-note">
            <span class="delivery-dot" aria-hidden="true"></span>
            Cash on delivery
          </span>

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
  private readonly router = inject(Router);

  signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/restaurants']);
  }
}
