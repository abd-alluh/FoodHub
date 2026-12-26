import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Restaurant } from './restaurant';
import { RestaurantsService } from './restaurants.service';

@Component({
  selector: 'app-restaurants',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <a class="brand" routerLink="/restaurants" aria-label="FoodHub home">
            <span class="brand-mark" aria-hidden="true">F</span>
            <span>FoodHub</span>
          </a>

          <nav class="primary-nav" aria-label="Main navigation">
            <a class="nav-link" routerLink="/restaurants" aria-current="page">Restaurants</a>
          </nav>

          <span class="delivery-note">
            <span class="delivery-dot" aria-hidden="true"></span>
            Cash on delivery
          </span>
        </div>
      </header>

      <main class="page">
        <section class="hero" aria-labelledby="page-title">
          <div class="hero-copy">
            <p class="eyebrow">FoodHub delivery</p>
            <h1 id="page-title">Order fresh meals, delivered fast.</h1>
            <p class="lead">
              Browse local kitchens, explore live menus, and check dish availability in real time.
            </p>
          </div>

          <form class="search-box" (submit)="applySearch($event)">
            <label class="search-field">
              <span class="sr-only">Search by restaurant or cuisine</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8"></circle>
                <path d="m16 16 4.5 4.5"></path>
              </svg>
              <input
                #searchInput
                type="search"
                name="search"
                autocomplete="off"
                placeholder="Search by restaurant or cuisine..."
                [value]="searchText()"
                (input)="searchText.set(searchInput.value)"
              />
            </label>
            <button class="button button-primary" type="submit">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8"></circle>
                <path d="m16 16 4.5 4.5"></path>
              </svg>
              <span>Search</span>
            </button>
          </form>
        </section>

        <section class="browse-section" aria-label="Browse restaurants">
          <div class="filter-row" aria-label="Cuisine filters">
            @for (cuisine of cuisines(); track cuisine) {
              <button
                class="filter-chip"
                type="button"
                [class.is-active]="selectedCuisine() === cuisine"
                [attr.aria-pressed]="selectedCuisine() === cuisine"
                (click)="selectedCuisine.set(cuisine)"
              >
                {{ cuisine }}
              </button>
            }
          </div>

          <div class="section-head">
            <div>
              <h2>Restaurants near you</h2>
              @if (!loading() && !error()) {
                <p aria-live="polite">
                  {{ filteredRestaurants().length }}
                  {{ filteredRestaurants().length === 1 ? 'restaurant' : 'restaurants' }} available to browse
                </p>
              } @else {
                <p>Find a kitchen for your next meal.</p>
              }
            </div>
            @if (hasActiveFilters()) {
              <button class="clear-filters" type="button" (click)="clearFilters()">
                Clear filters
              </button>
            }
          </div>

          @if (loading()) {
            <div class="restaurant-grid" aria-label="Loading restaurants" aria-busy="true">
              @for (placeholder of skeletonCards; track placeholder) {
                <article class="restaurant-card skeleton-card" aria-hidden="true">
                  <div class="skeleton-art"></div>
                  <div class="skeleton-copy">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </article>
              }
            </div>
          } @else if (error()) {
            <section class="state-panel" role="alert">
              <span class="state-icon" aria-hidden="true">!</span>
              <h2>We couldn't load restaurants</h2>
              <p>Check your connection and try again.</p>
              <button class="button button-primary" type="button" (click)="loadRestaurants()">
                Try again
              </button>
            </section>
          } @else if (filteredRestaurants().length === 0) {
            <section class="state-panel" aria-live="polite">
              <span class="state-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <circle cx="10.8" cy="10.8" r="6.8"></circle>
                  <path d="m16 16 4.5 4.5"></path>
                </svg>
              </span>
              <h2>{{ hasActiveFilters() ? 'No restaurants match your filters' : 'No restaurants available yet' }}</h2>
              <p>
                {{ hasActiveFilters()
                  ? 'Try another restaurant name or cuisine.'
                  : 'Please check back soon for restaurants near you.' }}
              </p>
              @if (hasActiveFilters()) {
                <button class="button button-secondary" type="button" (click)="clearFilters()">
                  Clear filters
                </button>
              }
            </section>
          } @else {
            <div class="restaurant-grid" aria-label="Restaurants">
              @for (restaurant of filteredRestaurants(); track restaurant.id) {
                <a
                  class="restaurant-card-link"
                  [routerLink]="['/restaurants', restaurant.id, 'menu']"
                  [attr.aria-label]="'View menu at ' + restaurant.name"
                >
                  <article class="restaurant-card">
                    <div class="restaurant-art" aria-hidden="true">
                      <span class="art-orbit"></span>
                      <span class="art-plate"></span>
                      <span class="art-caption">Made for good moments</span>
                    </div>

                    <div class="card-body">
                      <div class="card-heading">
                        <div class="restaurant-name">
                          <h3>{{ restaurant.name }}</h3>
                          <p>{{ restaurant.cuisine }}</p>
                        </div>
                        <span class="status-badge" [class.is-open]="restaurant.open" [class.is-closed]="!restaurant.open">
                          <span class="status-dot" aria-hidden="true"></span>
                          {{ restaurant.open ? 'Open' : 'Closed' }}
                        </span>
                      </div>

                      <div class="card-footer">
                        <span class="delivery-label">Delivery fee</span>
                        <span class="delivery-price">{{ restaurant.deliveryFee | currency: 'EGP' }}</span>
                      </div>
                    </div>
                  </article>
                </a>
              }
            </div>
          }
        </section>
      </main>
    </div>
  `,
})
export class RestaurantsComponent implements OnInit {
  private readonly restaurantsService = inject(RestaurantsService);

  readonly restaurants = signal<Restaurant[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly searchText = signal('');
  readonly appliedSearch = signal('');
  readonly selectedCuisine = signal('All');
  readonly cuisines = computed(() => [
    'All',
    ...new Set(this.restaurants().map((restaurant) => restaurant.cuisine)),
  ]);
  readonly skeletonCards = [1, 2, 3];
  readonly hasActiveFilters = computed(
    () => Boolean(this.appliedSearch()) || this.selectedCuisine() !== 'All',
  );
  readonly filteredRestaurants = computed(() => {
    const query = this.appliedSearch().toLocaleLowerCase();
    const cuisine = this.selectedCuisine().toLocaleLowerCase();

    return this.restaurants().filter((restaurant) => {
      const matchesQuery = `${restaurant.name} ${restaurant.cuisine}`
        .toLocaleLowerCase()
        .includes(query);
      const matchesCuisine =
        this.selectedCuisine() === 'All' || restaurant.cuisine.toLocaleLowerCase().includes(cuisine);

      return matchesQuery && matchesCuisine;
    });
  });

  ngOnInit(): void {
    this.loadRestaurants();
  }

  applySearch(event: Event): void {
    event.preventDefault();
    this.appliedSearch.set(this.searchText().trim());
  }

  clearFilters(): void {
    this.searchText.set('');
    this.appliedSearch.set('');
    this.selectedCuisine.set('All');
  }

  loadRestaurants(): void {
    this.loading.set(true);
    this.error.set(false);

    this.restaurantsService.getAll().subscribe({
      next: (restaurants) => {
        this.restaurants.set(restaurants);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
