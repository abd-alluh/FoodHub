import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { TopbarComponent } from '../../shared/components/topbar.component';
import {
  ORDER_PROGRESS_STEPS,
  ORDER_STATUS_LABELS,
  OrderRecord,
  OrderStatus,
} from './orders.models';
import { OrdersService } from './orders.service';

type OrderLoadResult =
  | { kind: 'ok'; order: OrderRecord }
  | { kind: 'not-found' }
  | { kind: 'forbidden' }
  | { kind: 'error' };

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main class="page orders-page">
        <a class="menu-back-link" routerLink="/orders">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 18-6-6 6-6"></path>
            <path d="M9 12h11"></path>
          </svg>
          Back to my orders
        </a>

        @if (loading() && !order()) {
          <section class="menu-loading" aria-label="Loading order details" aria-busy="true">
            <span></span>
            <span></span>
          </section>
        } @else if (statusKind() === 'not-found') {
          <section class="state-panel">
            <span class="state-icon" aria-hidden="true">?</span>
            <h2>Order not found</h2>
            <p>This order does not exist or the link is incorrect.</p>
            <a class="button button-secondary" routerLink="/orders">Back to my orders</a>
          </section>
        } @else if (statusKind() === 'forbidden') {
          <section class="state-panel" role="alert">
            <span class="state-icon" aria-hidden="true">!</span>
            <h2>Access denied</h2>
            <p>You can only view orders placed with your own customer account.</p>
            <a class="button button-secondary" routerLink="/orders">Back to my orders</a>
          </section>
        } @else if (statusKind() === 'error') {
          <section class="state-panel" role="alert">
            <span class="state-icon" aria-hidden="true">!</span>
            <h2>We couldn't load this order</h2>
            <p>Check your connection and try again.</p>
            <button class="button button-primary" type="button" (click)="refresh()">Try again</button>
          </section>
        } @else if (order(); as currentOrder) {
          <header class="order-detail-header surface-card">
            <div>
              <p class="order-id-label tabular">Order #{{ currentOrder.id }}</p>
              <h1>{{ currentOrder.restaurantName }}</h1>
              <p class="muted-meta">
                Placed {{ currentOrder.createdAt | date: 'medium' }}
                · Last updated {{ currentOrder.updatedAt | date: 'shortTime' }}
              </p>
            </div>
            <div class="order-detail-actions">
              <span class="order-status-badge" [attr.data-status]="currentOrder.status">
                {{ statusLabels[currentOrder.status] }}
              </span>
              <button
                class="button button-secondary"
                type="button"
                [disabled]="loading()"
                (click)="refresh()"
              >
                {{ loading() ? 'Refreshing...' : 'Refresh status' }}
              </button>
            </div>
          </header>

          @if (currentOrder.status === 'REJECTED') {
            <section class="rejected-banner" role="status">
              <div>
                <h2>Order rejected by restaurant</h2>
                <p>
                  The kitchen could not accept this order. No cash will be collected. You can browse other open restaurants nearby.
                </p>
              </div>
              <a class="button button-secondary" routerLink="/restaurants">Browse restaurants</a>
            </section>
          } @else {
            <section class="surface-card stepper-card" aria-label="Order progress">
              <h2>Order progress</h2>
              <ol class="order-stepper">
                @for (step of progressSteps; track step.status; let i = $index) {
                  <li
                    class="stepper-step"
                    [class.is-done]="isStepComplete(currentOrder.status, i)"
                    [class.is-current]="currentOrder.status === step.status"
                  >
                    <span class="stepper-node" aria-hidden="true">
                      {{ isStepComplete(currentOrder.status, i) ? '✓' : i + 1 }}
                    </span>
                    <div class="stepper-copy">
                      <strong>{{ step.label }}</strong>
                      <span>{{ step.hint }}</span>
                    </div>
                  </li>
                }
              </ol>
            </section>
          }

          <div class="two-col-layout">
            <section class="surface-card" aria-label="Order receipt">
              <h2>Receipt snapshot</h2>
              <ul class="receipt-list">
                @for (item of currentOrder.items; track item.id) {
                  <li class="receipt-item">
                    <div>
                      <strong class="receipt-item-name">
                        <span class="tabular">{{ item.quantity }}×</span> {{ item.mealName }}
                      </strong>
                      <p class="muted-meta tabular">
                        {{ item.unitPrice | currency: 'EGP' }} unit price
                      </p>
                    </div>
                    <span class="receipt-line-total tabular">
                      {{ item.lineTotal | currency: 'EGP' }}
                    </span>
                  </li>
                }
              </ul>

              <dl class="summary-rows">
                <div>
                  <dt>Subtotal</dt>
                  <dd class="tabular">{{ currentOrder.subtotal | currency: 'EGP' }}</dd>
                </div>
                <div>
                  <dt>Delivery fee</dt>
                  <dd class="tabular">{{ currentOrder.deliveryFee | currency: 'EGP' }}</dd>
                </div>
                <div class="summary-total-row">
                  <dt>Total (Cash on delivery)</dt>
                  <dd class="tabular">{{ currentOrder.total | currency: 'EGP' }}</dd>
                </div>
              </dl>
            </section>

            <aside class="surface-card delivery-snapshot-card" aria-label="Delivery details">
              <h2>Delivery details</h2>

              <dl class="detail-meta-list">
                <div>
                  <dt>Payment</dt>
                  <dd>Cash on Delivery ({{ currentOrder.paymentMethod }})</dd>
                </div>
                <div>
                  <dt>Address</dt>
                  <dd>{{ currentOrder.deliveryAddress }}</dd>
                </div>
                <div>
                  <dt>Contact phone</dt>
                  <dd class="tabular">{{ currentOrder.phone }}</dd>
                </div>
                @if (currentOrder.deliveryNotes) {
                  <div>
                    <dt>Delivery notes</dt>
                    <dd>{{ currentOrder.deliveryNotes }}</dd>
                  </div>
                }
              </dl>

              <a
                class="button button-secondary full-width-btn"
                [routerLink]="['/restaurants', currentOrder.restaurantId, 'menu']"
              >
                View restaurant menu
              </a>
            </aside>
          </div>
        }
      </main>
    </div>
  `,
})
export class OrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly ordersService = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<void>();

  readonly statusLabels = ORDER_STATUS_LABELS;
  readonly progressSteps = ORDER_PROGRESS_STEPS;

  readonly order = signal<OrderRecord | null>(null);
  readonly loading = signal(true);
  readonly statusKind = signal<'ok' | 'not-found' | 'forbidden' | 'error'>('ok');

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.reload$.pipe(startWith(undefined))])
      .pipe(
        switchMap(([params]) => {
          const orderId = Number(params.get('id'));
          this.loading.set(true);

          if (!Number.isInteger(orderId) || orderId < 1) {
            return of<OrderLoadResult>({ kind: 'not-found' });
          }

          return this.ordersService.getOrderById(orderId).pipe(
            map<OrderRecord, OrderLoadResult>((order) => ({ kind: 'ok', order })),
            catchError((err: unknown) => {
              if (err instanceof HttpErrorResponse) {
                if (err.status === 404) {
                  return of<OrderLoadResult>({ kind: 'not-found' });
                }
                if (err.status === 403) {
                  return of<OrderLoadResult>({ kind: 'forbidden' });
                }
              }
              return of<OrderLoadResult>({ kind: 'error' });
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.kind === 'ok') {
          this.order.set(result.order);
          this.statusKind.set('ok');
        } else {
          this.order.set(null);
          this.statusKind.set(result.kind);
        }
        this.loading.set(false);
      });
  }

  refresh(): void {
    this.reload$.next();
  }

  isStepComplete(currentStatus: OrderStatus, stepIndex: number): boolean {
    const currentIndex = this.progressSteps.findIndex((step) => step.status === currentStatus);
    return currentIndex >= 0 && stepIndex < currentIndex;
  }
}
