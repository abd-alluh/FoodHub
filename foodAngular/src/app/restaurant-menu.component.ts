import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from './core/auth/auth.service';
import { CART_MAX_ITEM_QUANTITY } from './features/cart/cart.models';
import { CartService } from './features/cart/cart.service';
import { MenuItem } from './menu-item';
import { Restaurant } from './restaurant';
import { RestaurantsService } from './restaurants.service';
import { TopbarComponent } from './shared/components/topbar.component';

type MenuLoadResult =
  | { kind: 'ok'; restaurant: Restaurant; menuItems: MenuItem[] }
  | { kind: 'not-found' }
  | { kind: 'error' };

@Component({
  selector: 'app-restaurant-menu',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main
        class="page menu-page menu-page-wide"
        [class.menu-page-has-cart]="!cartService.isEmpty() && !authService.isOwner()"
      >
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

          <div class="menu-workspace">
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
                          {{ !currentRestaurant.open ? 'Waiting for restaurant to open' : item.available ? 'Available' : 'Unavailable' }}
                        </span>
                      </div>

                      <div class="meal-card-footer">
                        <div class="ingredients-block">
                          <span>Ingredients</span>
                          <p>{{ item.ingredients.join(' · ') }}</p>
                          @if (currentRestaurant.open && !item.available && item.outOfStockIngredients.length) {
                            <p class="out-of-stock-note">Out of stock: {{ item.outOfStockIngredients.join(', ') }}</p>
                          }
                        </div>

                        <div class="meal-card-right">
                          <span class="meal-price">{{ item.price | currency: 'EGP' }}</span>

                          @if (!authService.isOwner()) {
                            @if (isInCurrentRestaurantCart(currentRestaurant.id, item.id)) {
                              <div class="qty-stepper" aria-label="Meal quantity in cart">
                                <button
                                  class="qty-btn"
                                  type="button"
                                  [attr.aria-label]="'Decrease quantity of ' + item.name"
                                  (click)="cartService.decrement(item.id)"
                                >
                                  −
                                </button>
                                <span class="qty-value tabular">{{ cartService.getItemQuantity(item.id) }}</span>
                                <button
                                  class="qty-btn"
                                  type="button"
                                  [disabled]="cartService.getItemQuantity(item.id) >= maxQuantity"
                                  [attr.aria-label]="'Increase quantity of ' + item.name"
                                  (click)="cartService.increment(item.id)"
                                >
                                  +
                                </button>
                              </div>
                            } @else {
                              <button
                                class="button button-primary meal-add-btn"
                                type="button"
                                [disabled]="!currentRestaurant.open || !item.available"
                                (click)="addToCart(currentRestaurant, item)"
                              >
                                {{ !currentRestaurant.open ? 'Closed' : item.available ? 'Add to cart' : 'Unavailable' }}
                              </button>
                            }
                          }
                        </div>
                      </div>
                    </article>
                  }
                </div>
              }
            </section>

            @if (!authService.isOwner()) {
              <aside class="summary-card sticky-panel menu-cart-sidebar" aria-label="Your cart">
                <h2>Your cart</h2>

                @if (cartService.isEmpty()) {
                  <p class="sidebar-cart-empty">
                    Add available meals from an open kitchen to build your cash-on-delivery order.
                  </p>
                } @else {
                  @if (cartService.restaurant(); as cartRest) {
                    <p class="muted-meta">
                      From <strong>{{ cartRest.name }}</strong>
                    </p>
                  }

                  <ul class="sidebar-cart-items">
                    @for (line of cartService.items(); track line.menuItemId) {
                      <li>
                        <span>
                          <strong class="tabular">{{ line.quantity }}×</strong> {{ line.name }}
                        </span>
                        <span class="tabular">{{ line.price * line.quantity | currency: 'EGP' }}</span>
                      </li>
                    }
                  </ul>

                  <dl class="summary-rows">
                    <div>
                      <dt>Subtotal</dt>
                      <dd class="tabular">{{ cartService.subtotal() | currency: 'EGP' }}</dd>
                    </div>
                    <div>
                      <dt>Delivery fee</dt>
                      <dd class="tabular">{{ cartService.deliveryFee() | currency: 'EGP' }}</dd>
                    </div>
                    <div class="summary-total-row">
                      <dt>Total</dt>
                      <dd class="tabular">{{ cartService.total() | currency: 'EGP' }}</dd>
                    </div>
                  </dl>

                  <a class="button button-primary full-width-btn" routerLink="/checkout">
                    Proceed to checkout
                  </a>
                  <a
                    class="button button-secondary full-width-btn"
                    style="margin-top: 8px"
                    routerLink="/cart"
                  >
                    Review cart ({{ cartService.itemCount() }})
                  </a>
                }
              </aside>
            }
          </div>

          @if (!authService.isOwner() && !cartService.isEmpty()) {
            <a class="mobile-cart-bar" routerLink="/cart" aria-label="View shopping cart">
              <span>
                <strong class="tabular">{{ cartService.itemCount() }}</strong>
                {{ cartService.itemCount() === 1 ? 'item' : 'items' }} · View cart
              </span>
              <strong class="tabular">{{ cartService.total() | currency: 'EGP' }}</strong>
            </a>
          }
        } @else {
          <section class="state-panel menu-state" role="status">
            <span class="state-icon" aria-hidden="true">?</span>
            <h2>Restaurant not found</h2>
            <p>This restaurant may have been removed or the link is incorrect.</p>
            <a class="button button-secondary" routerLink="/restaurants">Browse restaurants</a>
          </section>
        }
      </main>

      @if (cartService.pendingSwitch(); as switchPrompt) {
        <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="switch-modal-title">
          <div class="modal-card">
            <p class="eyebrow">Single-restaurant cart</p>
            <h2 id="switch-modal-title">Start a new order?</h2>
            <p>
              Your cart currently contains items from
              <strong>{{ cartService.restaurant()?.name }}</strong>.
              Adding <strong>{{ switchPrompt.item.name }}</strong> from
              <strong>{{ switchPrompt.newRestaurant.name }}</strong>
              will clear your current cart.
            </p>
            <div class="modal-actions">
              <button
                class="button button-secondary"
                type="button"
                (click)="cartService.cancelRestaurantSwitch()"
              >
                Keep current cart
              </button>
              <button
                class="button button-primary"
                type="button"
                (click)="cartService.confirmRestaurantSwitch()"
              >
                Clear cart &amp; add
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class RestaurantMenuComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantsService = inject(RestaurantsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<void>();

  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  readonly maxQuantity = CART_MAX_ITEM_QUANTITY;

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
    combineLatest([this.route.paramMap, this.reload$.pipe(startWith(undefined))])
      .pipe(
        switchMap(([params]) => {
          const restaurantId = Number(params.get('id'));
          this.loading.set(true);
          this.error.set(false);

          if (!Number.isInteger(restaurantId) || restaurantId < 1) {
            return of<MenuLoadResult>({ kind: 'not-found' });
          }

          return forkJoin({
            restaurant: this.restaurantsService.getById(restaurantId),
            menuItems: this.restaurantsService.getMenu(restaurantId),
          }).pipe(
            map<
              { restaurant: Restaurant; menuItems: MenuItem[] },
              MenuLoadResult
            >(({ restaurant, menuItems }) => ({
              kind: 'ok',
              restaurant,
              menuItems,
            })),
            catchError((err: unknown) => {
              if (err instanceof HttpErrorResponse && err.status === 404) {
                return of<MenuLoadResult>({ kind: 'not-found' });
              }
              return of<MenuLoadResult>({ kind: 'error' });
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.kind === 'ok') {
          this.restaurant.set(result.restaurant);
          this.menuItems.set(result.menuItems);
          this.selectedCategory.set('All');
          this.error.set(false);
        } else if (result.kind === 'not-found') {
          this.restaurant.set(null);
          this.menuItems.set([]);
          this.error.set(false);
        } else {
          this.restaurant.set(null);
          this.menuItems.set([]);
          this.error.set(true);
        }
        this.loading.set(false);
      });
  }

  loadMenu(): void {
    this.reload$.next();
  }

  addToCart(restaurant: Restaurant, item: MenuItem): void {
    this.cartService.addItem(restaurant, item);
  }

  isInCurrentRestaurantCart(restaurantId: number, menuItemId: number): boolean {
    return (
      this.cartService.restaurant()?.id === restaurantId &&
      this.cartService.getItemQuantity(menuItemId) > 0
    );
  }
}
