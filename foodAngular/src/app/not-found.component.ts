import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <a class="brand" routerLink="/restaurants" aria-label="FoodHub home">
            <span class="brand-mark" aria-hidden="true">F</span>
            <span>FoodHub</span>
          </a>

          <nav class="primary-nav" aria-label="Main navigation">
            <a class="nav-link" routerLink="/restaurants">Restaurants</a>
          </nav>

          <span class="delivery-note">
            <span class="delivery-dot" aria-hidden="true"></span>
            Cash on delivery
          </span>
        </div>
      </header>

      <main class="page">
        <section class="state-panel" role="status">
          <span class="state-icon" aria-hidden="true">404</span>
          <h1>Page not found</h1>
          <p>The page you are looking for doesn't exist or the link may be outdated.</p>
          <a class="button button-primary" routerLink="/restaurants">Browse restaurants</a>
        </section>
      </main>
    </div>
  `,
})
export class NotFoundComponent {}
