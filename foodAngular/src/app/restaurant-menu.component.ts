import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MenuItem } from './menu-item';
import { Restaurant } from './restaurant';
import { RestaurantsService } from './restaurants.service';

@Component({
  selector: 'app-restaurant-menu',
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
            <a class="nav-link" routerLink="/restaurants">Restaurants</a>
          </nav>

          <span class="delivery-note">
            <span class="delivery-dot" aria-hidden="true"></span>
            Cash on delivery
          </span>
        </div>
      </header>

      <main class="page menu-page">
        <a class="menu-back-link" routerLink="/restaurants">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 18-6-6 6-6"></path>
            <path d="M9 12h11"></path>
          </svg>
          Back to restaurants
        </a>

        @if (loading()) {
          <section class="menu-loading" aria-label="Loading menu" aria-busy="true">
            <span></span>
            <span></span>
            <span></span>
          </section>
        } @else if (error()) {
          <section class="state-panel menu-state" role="alert">
            <span class="state-icon" aria-hidden="true">!</span>
            <h2>We couldn't load this menu</h2>
            <p>Check your connection and try again.</p>
            <button class="button button-primary" type="button" (click)="loadMenu()">
              Try again
            </button>
          </section>
        } @else if (restaurant(); as currentRestaurant) {
          <section class="menu-heading" aria-labelledby="restaurant-title">
            <div class="menu-heading-mark" aria-hidden="true">F</div>
            <div class="menu-heading-copy">
              <p class="eyebrow">Restaurant menu</p>
              <div class="menu-title-row">
                <h1 id="restaurant-title">{{ currentRestaurant.name }}</h1>
                <span class="status-badge" [class.is-open]="currentRestaurant.open" [class.is-closed]="!currentRestaurant.open">
                  <span class="status-dot" aria-hidden="true"></span>
                  {{ currentRestaurant.open ? 'Open' : 'Closed' }}
                </span>
              </div>
              <p class="menu-restaurant-meta">
                {{ currentRestaurant.cuisine }}
                <span aria-hidden="true">·</span>
                Delivery {{ currentRestaurant.deliveryFee | currency: 'EGP' }}
              </p>
            </div>
          </section>

          @if (!currentRestaurant.open) {
            <div class="closed-banner">
              <span class="closed-banner-icon" aria-hidden="true">i</span>
              <p>This restaurant is currently closed. You can browse the menu, but ordering is unavailable.</p>
            </div>
          }

          <section class="menu-content" aria-labelledby="menu-title">
            <div class="menu-section-head">
              <div>
                <h2 id="menu-title">The menu</h2>
                <p aria-live="polite">
                  {{ filteredMenuItems().length }}
                  {{ filteredMenuItems().length === 1 ? 'item' : 'items' }}
                </p>
              </div>
            </div>

            @if (menuItems().length > 0) {
              <div class="menu-categories" aria-label="Menu categories">
                @for (category of categories(); track category) {
                  <button
                    class="filter-chip"
                    type="button"
                    [class.is-active]="selectedCategory() === category"
                    [attr.aria-pressed]="selectedCategory() === category"
                    (click)="selectedCategory.set(category)"
                  >
                    {{ category }}
                  </button>
                }
              </div>
            }

            @if (filteredMenuItems().length === 0) {
              <section class="state-panel menu-state" aria-live="polite">
                <span class="state-icon" aria-hidden="true">·</span>
                <h2>{{ menuItems().length ? 'No meals in this category' : 'This menu is empty for now' }}</h2>
                <p>{{ menuItems().length ? 'Choose another category to see more meals.' : 'Please check back soon for menu items.' }}</p>
                @if (menuItems().length) {
                  <button class="button button-secondary" type="button" (click)="selectedCategory.set('All')">
                    Show all meals
                  </button>
                }
              </section>
            } @else {
              <div class="meal-list">
                @for (item of filteredMenuItems(); track item.id) {
                  <article class="meal-card">
                    <div class="meal-card-heading">
                      <div class="meal-title-group">
                        <p class="meal-category">{{ item.category }}</p>
                        <h3>{{ item.name }}</h3>
                      </div>
                      <span
                        class="meal-availability"
                        [class.is-available]="currentRestaurant.open && item.available"
                        [class.is-unavailable]="currentRestaurant.open && !item.available"
                        [class.is-pending]="!currentRestaurant.open"
                      >
                        <span class="status-dot" aria-hidden="true"></span>
                        {{ !currentRestaurant.open ? 'في انتظار فتح المطعم' : item.available ? 'جاهز للطلب' : 'غير متاح حاليًا' }}
                      </span>
                    </div>

                    <div class="meal-card-footer">
                      <div class="ingredients-block">
                        <span>Ingredients</span>
                        <p>{{ item.ingredients.join(' · ') }}</p>
                        @if (currentRestaurant.open && !item.available && item.outOfStockIngredients.length) {
                          <p class="out-of-stock-note">خارج المخزون: {{ item.outOfStockIngredients.join('، ') }}</p>
                        }
                      </div>
                      <span class="meal-price">{{ item.price | currency: 'EGP' }}</span>
                    </div>
                  </article>
                }
              </div>
            }
          </section>
        } @else {
          <section class="state-panel menu-state" role="status">
            <span class="state-icon" aria-hidden="true">?</span>
            <h2>Restaurant not found</h2>
            <p>This restaurant may have been removed or the link is incorrect.</p>
            <a class="button button-secondary" routerLink="/restaurants">Browse restaurants</a>
          </section>
        }
      </main>
    </div>
  `,
})
export class RestaurantMenuComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantsService = inject(RestaurantsService);

  readonly restaurant = signal<Restaurant | null>(null);
  readonly menuItems = signal<MenuItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly selectedCategory = signal('All');
  readonly categories = computed(() => [
    'All',
    ...new Set(this.menuItems().map((item) => item.category)),
  ]);
  readonly filteredMenuItems = computed(() => {
    const category = this.selectedCategory();

    return this.menuItems().filter((item) => category === 'All' || item.category === category);
  });

  ngOnInit(): void {
    this.loadMenu();
  }

  loadMenu(): void {
    const restaurantId = Number(this.route.snapshot.paramMap.get('id'));

    this.loading.set(true);
    this.error.set(false);

    if (!Number.isInteger(restaurantId) || restaurantId < 1) {
      this.restaurant.set(null);
      this.menuItems.set([]);
      this.loading.set(false);
      return;
    }

    forkJoin({
      restaurants: this.restaurantsService.getAll(),
      menuItems: this.restaurantsService.getMenu(restaurantId),
    }).subscribe({
      next: ({ restaurants, menuItems }) => {
        this.restaurant.set(restaurants.find((item) => item.id === restaurantId) ?? null);
        this.menuItems.set(menuItems);
        this.selectedCategory.set('All');
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
