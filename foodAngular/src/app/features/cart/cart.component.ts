import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TopbarComponent } from '../../shared/components/topbar.component';
import { CART_MAX_ITEM_QUANTITY } from './cart.models';
import { CartService } from './cart.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main class="page cart-page">
        <a class="menu-back-link" routerLink="/restaurants">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 18-6-6 6-6"></path>
            <path d="M9 12h11"></path>
          </svg>
          Back to restaurants
        </a>

        <header class="section-page-head">
          <div>
            <p class="eyebrow">Your order</p>
            <h1>Shopping cart</h1>
          </div>
          @if (!cartService.isEmpty()) {
            <button class="button button-secondary" type="button" (click)="cartService.clear()">
              Clear cart
            </button>
          }
        </header>

        @if (cartService.isEmpty()) {
          <section class="state-panel cart-empty-state">
            <span class="state-icon" aria-hidden="true">·</span>
            <h2>Your cart is empty</h2>
            <p>Pick a restaurant and add meals to start a cash-on-delivery order.</p>
            <a class="button button-primary" routerLink="/restaurants">Browse restaurants</a>
          </section>
        } @else {
          @if (cartService.restaurant(); as restaurant) {
            <div class="two-col-layout">
              <section class="surface-card" aria-label="Cart items">
                <div class="cart-restaurant-bar">
                  <div>
                    <p class="eyebrow">Ordering from</p>
                    <h2>{{ restaurant.name }}</h2>
                    <p class="muted-meta">{{ restaurant.cuisine }} · Single-restaurant order</p>
                  </div>
                  <a
                    class="button button-secondary"
                    [routerLink]="['/restaurants', restaurant.id, 'menu']"
                  >
                    Add more meals
                  </a>
                </div>

                <div class="cart-line-list">
                  @for (item of cartService.items(); track item.menuItemId) {
                    <article class="cart-line">
                      <div class="cart-line-info">
                        <p class="meal-category">{{ item.category }}</p>
                        <h3>{{ item.name }}</h3>
                        <p class="muted-meta tabular">
                          {{ item.price | currency: 'EGP' }} each
                        </p>
                      </div>

                      <div class="cart-line-controls">
                        <div class="qty-stepper" aria-label="Item quantity">
                          <button
                            class="qty-btn"
                            type="button"
                            [attr.aria-label]="'Decrease quantity of ' + item.name"
                            (click)="cartService.decrement(item.menuItemId)"
                          >
                            −
                          </button>
                          <span class="qty-value tabular">{{ item.quantity }}</span>
                          <button
                            class="qty-btn"
                            type="button"
                            [disabled]="item.quantity >= maxQuantity"
                            [attr.aria-label]="'Increase quantity of ' + item.name"
                            (click)="cartService.increment(item.menuItemId)"
                          >
                            +
                          </button>
                        </div>

                        <span class="cart-line-total tabular">
                          {{ item.price * item.quantity | currency: 'EGP' }}
                        </span>

                        <button
                          class="text-danger-btn"
                          type="button"
                          (click)="cartService.removeItem(item.menuItemId)"
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  }
                </div>
              </section>

              <aside class="summary-card sticky-panel" aria-label="Order summary">
                <h2>Order summary</h2>

                <dl class="summary-rows">
                  <div>
                    <dt>Subtotal ({{ cartService.itemCount() }} {{ cartService.itemCount() === 1 ? 'item' : 'items' }})</dt>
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

                <div class="cod-pill">
                  <span class="delivery-dot" aria-hidden="true"></span>
                  <span>Cash on delivery (pay when order arrives)</span>
                </div>

                @if (authService.isOwner()) {
                  <p class="checkout-hint">
                    You are signed in as a restaurant owner. Sign in with a customer account to place orders.
                  </p>
                } @else {
                  <a class="button button-primary full-width-btn" routerLink="/checkout">
                    {{ authService.isAuthenticated() ? 'Proceed to checkout' : 'Sign in to checkout' }}
                  </a>
                }

                <p class="summary-footnote">
                  Final meal prices and kitchen availability are verified on the server when you place your order.
                </p>
              </aside>
            </div>
          }
        }
      </main>
    </div>
  `,
})
export class CartComponent {
  readonly cartService = inject(CartService);
  readonly authService = inject(AuthService);
  readonly maxQuantity = CART_MAX_ITEM_QUANTITY;
}
