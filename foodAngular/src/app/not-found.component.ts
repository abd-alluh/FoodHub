import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TopbarComponent } from './shared/components/topbar.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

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
