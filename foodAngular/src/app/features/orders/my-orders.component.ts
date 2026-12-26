import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TopbarComponent } from '../../shared/components/topbar.component';
import { ORDER_STATUS_LABELS, OrderRecord } from './orders.models';
import { OrdersService } from './orders.service';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main class="page orders-page">
        <header class="section-page-head">
          <div>
            <p class="eyebrow">Order history</p>
            <h1>My orders</h1>
          </div>
          @if (authService.isCustomer()) {
            <div class="head-actions">
              <button
                class="button button-secondary"
                type="button"
                [disabled]="loading()"
                (click)="loadOrders()"
              >
                {{ loading() ? 'Refreshing...' : 'Refresh' }}
              </button>
              <a class="button button-primary" routerLink="/restaurants">Order food</a>
            </div>
          }
        </header>

        @if (authService.isOwner()) {
          <section class="state-panel">
            <span class="state-icon" aria-hidden="true">i</span>
            <h2>Customer order history</h2>
            <p>You are signed in as a restaurant owner. View incoming restaurant orders from your Owner Portal.</p>
            <a class="button button-primary" routerLink="/owner">Open Owner Portal</a>
          </section>
        } @else if (loading() && orders().length === 0) {
          <section class="menu-loading" aria-label="Loading orders" aria-busy="true">
            <span></span>
            <span></span>
            <span></span>
          </section>
        } @else if (error()) {
          <section class="state-panel" role="alert">
            <span class="state-icon" aria-hidden="true">!</span>
            <h2>We couldn't load your orders</h2>
            <p>Check your connection and try again.</p>
            <button class="button button-primary" type="button" (click)="loadOrders()">Try again</button>
          </section>
        } @else if (orders().length === 0) {
          <section class="state-panel">
            <span class="state-icon" aria-hidden="true">·</span>
            <h2>No orders yet</h2>
            <p>Once you place a cash-on-delivery order, you can track its status and receipt here.</p>
            <a class="button button-primary" routerLink="/restaurants">Browse restaurants</a>
          </section>
        } @else {
          <div class="orders-list">
            @for (order of orders(); track order.id) {
              <a class="order-card-link" [routerLink]="['/orders', order.id]">
                <article class="order-summary-card">
                  <div class="order-card-top">
                    <div>
                      <p class="order-id-label tabular">Order #{{ order.id }}</p>
                      <h2>{{ order.restaurantName }}</h2>
                      <p class="muted-meta">{{ order.createdAt | date: 'medium' }}</p>
                    </div>
                    <span class="order-status-badge" [attr.data-status]="order.status">
                      {{ statusLabels[order.status] }}
                    </span>
                  </div>

                  <div class="order-card-bottom">
                    <span class="muted-meta">
                      {{ countItems(order) }} {{ countItems(order) === 1 ? 'item' : 'items' }} · Cash on delivery
                    </span>
                    <div class="order-card-total-group">
                      <span class="order-total-value tabular">{{ order.total | currency: 'EGP' }}</span>
                      <span class="order-view-cta">View details →</span>
                    </div>
                  </div>
                </article>
              </a>
            }
          </div>
        }
      </main>
    </div>
  `,
})
export class MyOrdersComponent implements OnInit {
  private readonly ordersService = inject(OrdersService);
  readonly authService = inject(AuthService);

  readonly statusLabels = ORDER_STATUS_LABELS;
  readonly orders = signal<OrderRecord[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);

  ngOnInit(): void {
    if (this.authService.isCustomer()) {
      this.loadOrders();
    }
  }

  loadOrders(): void {
    this.loading.set(true);
    this.error.set(false);

    this.ordersService.getMyOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  countItems(order: OrderRecord): number {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }
}
