import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { MenuItem } from '../../menu-item';
import { Restaurant } from '../../restaurant';
import { ORDER_STATUS_LABELS, OrderStatus } from '../orders/orders.models';
import {
  OWNER_STATUS_ACTIONS,
  OWNER_STATUS_FILTERS,
  OwnerOrderRecord,
} from './owner.models';
import { OwnerService } from './owner.service';

type OwnerTab = 'orders' | 'menu';

@Component({
  selector: 'app-owner-portal',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink],
  template: `
    <div class="owner-shell">
      <aside class="owner-sidebar" aria-label="Owner navigation">
        <a class="owner-brand" routerLink="/restaurants">
          <span class="brand-mark" aria-hidden="true">F</span>
          <span>FoodHub Owner</span>
        </a>

        @if (restaurant(); as owned) {
          <div class="owner-restaurant-pill">
            <div class="owner-pill-top">
              <p class="owner-pill-label">Assigned kitchen</p>
              <span class="owner-open-dot" [class.is-open]="owned.open"></span>
            </div>
            <strong>{{ owned.name }}</strong>
            <span class="owner-pill-sub">{{ owned.open ? 'Open now' : 'Closed' }} · {{ owned.cuisine }}</span>
            <button
              class="owner-kitchen-toggle"
              type="button"
              [disabled]="togglingOpen()"
              (click)="toggleKitchenOpen()"
            >
              {{ togglingOpen() ? 'Updating...' : owned.open ? 'Close kitchen' : 'Open kitchen' }}
            </button>
          </div>
        }

        <nav class="owner-nav" aria-label="Portal sections">
          <button
            class="owner-nav-link"
            type="button"
            [class.is-active]="activeTab() === 'orders'"
            (click)="activeTab.set('orders')"
          >
            <span>Incoming orders</span>
            @if (activeOrderCount() > 0) {
              <span class="owner-nav-badge tabular">{{ activeOrderCount() }}</span>
            }
          </button>

          <button
            class="owner-nav-link"
            type="button"
            [class.is-active]="activeTab() === 'menu'"
            (click)="activeTab.set('menu')"
          >
            <span>Menu management</span>
            <span class="owner-nav-count tabular">{{ menuItems().length }}</span>
          </button>

          @if (restaurant(); as owned) {
            <a class="owner-nav-link" [routerLink]="['/restaurants', owned.id, 'menu']">
              Public menu
            </a>
          }
          <a class="owner-nav-link" routerLink="/restaurants">Storefront</a>
        </nav>

        <div class="owner-sidebar-footer">
          <p class="owner-user-label">{{ authService.user()?.fullName }}</p>
          <button class="owner-signout" type="button" (click)="signOut()">
            Sign out
          </button>
        </div>
      </aside>

      <main class="owner-main">
        @if (loading()) {
          <section class="owner-card" aria-busy="true">
            <p>Loading your restaurant portal...</p>
          </section>
        } @else if (loadError()) {
          <section class="owner-card" role="alert">
            <h2>Could not load your restaurant</h2>
            <p>{{ loadError() }}</p>
            <button class="button button-primary" type="button" (click)="loadPortalData()">
              Try again
            </button>
          </section>
        } @else if (restaurant(); as owned) {
          <header class="owner-header">
            <div>
              <p class="eyebrow">{{ owned.name }} · Owner Portal</p>
              <h1>{{ activeTab() === 'orders' ? 'Incoming orders' : 'Menu management' }}</h1>
            </div>

            <div class="owner-header-actions">
              <span class="status-badge" [class.is-open]="owned.open" [class.is-closed]="!owned.open">
                <span class="status-dot" aria-hidden="true"></span>
                {{ owned.open ? 'Open for orders' : 'Kitchen closed' }}
              </span>

              @if (activeTab() === 'orders') {
                <button
                  class="button button-secondary"
                  type="button"
                  [disabled]="refreshingOrders()"
                  (click)="refreshOrders()"
                >
                  {{ refreshingOrders() ? 'Refreshing...' : 'Refresh orders' }}
                </button>
              } @else {
                <button
                  class="button button-primary"
                  type="button"
                  (click)="openCreateMealForm()"
                >
                  {{ showMealForm() && editingMealId() === null ? 'Close form' : '+ Add meal' }}
                </button>
              }
            </div>
          </header>

          @if (actionError()) {
            <div class="auth-alert" role="alert">
              {{ actionError() }}
            </div>
          }

          @if (activeTab() === 'orders') {
            <section class="owner-filter-row" aria-label="Filter orders by status">
              @for (filter of statusFilters; track filter.value) {
                <button
                  class="filter-chip"
                  type="button"
                  [class.is-active]="selectedStatusFilter() === filter.value"
                  (click)="selectedStatusFilter.set(filter.value)"
                >
                  {{ filter.label }}
                  <span class="tabular">({{ countByStatus(filter.value) }})</span>
                </button>
              }
            </section>

            @if (filteredOrders().length === 0) {
              <section class="owner-card owner-empty-state">
                <h2>
                  {{ selectedStatusFilter() === 'ALL' ? 'No orders yet' : 'No orders in this status' }}
                </h2>
                <p>
                  {{ selectedStatusFilter() === 'ALL'
                    ? 'When customers place cash-on-delivery orders for ' + owned.name + ', they will appear here.'
                    : 'Choose another filter or refresh to check for new orders.' }}
                </p>
              </section>
            } @else {
              <div class="owner-orders-grid">
                @for (order of filteredOrders(); track order.id) {
                  <article class="owner-card owner-order-card">
                    <div class="owner-order-top">
                      <div>
                        <p class="order-id-label tabular">Order #{{ order.id }}</p>
                        <h2>{{ order.customerName }}</h2>
                        <p class="muted-meta">
                          Placed {{ order.createdAt | date: 'medium' }} · Phone
                          <strong class="tabular">{{ order.phone }}</strong>
                        </p>
                      </div>
                      <span class="order-status-badge" [attr.data-status]="order.status">
                        {{ statusLabels[order.status] }}
                      </span>
                    </div>

                    <p class="owner-order-address">
                      <strong>Delivery:</strong> {{ order.deliveryAddress }}
                      @if (order.deliveryNotes) {
                        <span class="muted-meta"> — Notes: {{ order.deliveryNotes }}</span>
                      }
                    </p>

                    <ul class="owner-order-items">
                      @for (item of order.items; track item.id) {
                        <li>
                          <span>
                            <strong class="tabular">{{ item.quantity }}×</strong> {{ item.mealName }}
                          </span>
                          <span class="tabular">{{ item.lineTotal | currency: 'EGP' }}</span>
                        </li>
                      }
                    </ul>

                    <div class="owner-order-footer">
                      <div class="owner-order-totals">
                        <span class="muted-meta">Cash total (incl. {{ order.deliveryFee | currency: 'EGP' }} delivery)</span>
                        <strong class="owner-order-total-value tabular">{{ order.total | currency: 'EGP' }}</strong>
                      </div>

                      <div class="owner-order-actions">
                        @for (action of statusActions[order.status]; track action.target) {
                          <button
                            class="button"
                            type="button"
                            [class.button-primary]="action.variant === 'primary'"
                            [class.button-danger]="action.variant === 'danger'"
                            [class.button-success]="action.variant === 'success'"
                            [disabled]="updatingOrderId() === order.id"
                            (click)="transitionOrder(order, action.target)"
                          >
                            {{ updatingOrderId() === order.id ? 'Updating...' : action.label }}
                          </button>
                        } @empty {
                          <span class="owner-terminal-note">
                            {{ order.status === 'READY' ? 'Ready for cash delivery' : 'Order closed (rejected)' }}
                          </span>
                        }
                      </div>
                    </div>
                  </article>
                }
              </div>
            }
          } @else {
            @if (showMealForm()) {
              <section class="owner-card meal-editor-card" aria-labelledby="meal-form-heading">
                <div class="owner-card-head">
                  <h2 id="meal-form-heading">
                    {{ editingMealId() === null ? 'Add new meal' : 'Edit meal' }}
                  </h2>
                  <button class="button button-secondary" type="button" (click)="closeMealForm()">
                    Cancel
                  </button>
                </div>

                <form class="owner-meal-form" [formGroup]="mealForm" (ngSubmit)="saveMeal()" novalidate>
                  <div class="owner-form-grid">
                    <div class="form-field">
                      <label for="meal-name">Meal name</label>
                      <input id="meal-name" type="text" formControlName="name" placeholder="e.g. Smoked Brisket Wrap" />
                      @if (mealForm.controls.name.touched && mealForm.controls.name.invalid) {
                        <p class="field-error">Name must be between 2 and 120 characters.</p>
                      }
                    </div>

                    <div class="form-field">
                      <label for="meal-category">Category</label>
                      <input id="meal-category" type="text" formControlName="category" placeholder="e.g. Mains, Pizza, Drinks" />
                      @if (mealForm.controls.category.touched && mealForm.controls.category.invalid) {
                        <p class="field-error">Category is required (2–60 chars).</p>
                      }
                    </div>

                    <div class="form-field">
                      <label for="meal-price">Price (EGP)</label>
                      <input id="meal-price" type="number" step="0.50" min="0.01" formControlName="price" />
                      @if (mealForm.controls.price.touched && mealForm.controls.price.invalid) {
                        <p class="field-error">Enter a price greater than 0.</p>
                      }
                    </div>
                  </div>

                  <div class="form-field">
                    <label for="meal-ingredients">Ingredients (comma-separated)</label>
                    <input
                      id="meal-ingredients"
                      type="text"
                      formControlName="ingredientsText"
                      placeholder="Tomato sauce, Fresh mozzarella, Basil"
                    />
                    @if (mealForm.controls.ingredientsText.touched && mealForm.controls.ingredientsText.invalid) {
                      <p class="field-error">Enter at least one ingredient.</p>
                    }
                  </div>

                  <label class="owner-checkbox-row">
                    <input type="checkbox" formControlName="available" />
                    <span>Available for customers to order now</span>
                  </label>

                  @if (!mealForm.controls.available.value) {
                    <div class="form-field">
                      <label for="meal-oos">Out-of-stock ingredients (optional, comma-separated)</label>
                      <input
                        id="meal-oos"
                        type="text"
                        formControlName="outOfStockText"
                        placeholder="e.g. Truffle oil, Burrata"
                      />
                    </div>
                  }

                  <div class="owner-form-submit-row">
                    <button class="button button-primary" type="submit" [disabled]="savingMeal()">
                      {{ savingMeal() ? 'Saving...' : editingMealId() === null ? 'Create meal' : 'Save changes' }}
                    </button>
                  </div>
                </form>
              </section>
            }

            <div class="owner-menu-list">
              @for (item of menuItems(); track item.id) {
                <article class="owner-card owner-menu-row">
                  <div class="owner-menu-info">
                    <div class="owner-menu-title-row">
                      <span class="meal-category">{{ item.category }}</span>
                      <span
                        class="meal-availability"
                        [class.is-available]="item.available"
                        [class.is-unavailable]="!item.available"
                      >
                        <span class="status-dot" aria-hidden="true"></span>
                        {{ item.available ? 'Available' : 'Unavailable' }}
                      </span>
                    </div>
                    <h3>{{ item.name }}</h3>
                    <p class="muted-meta">{{ item.ingredients.join(' · ') }}</p>
                    @if (!item.available && item.outOfStockIngredients.length) {
                      <p class="out-of-stock-note">
                        Out of stock: {{ item.outOfStockIngredients.join(', ') }}
                      </p>
                    }
                  </div>

                  <div class="owner-menu-controls">
                    <strong class="meal-price tabular">{{ item.price | currency: 'EGP' }}</strong>
                    <div class="owner-menu-buttons">
                      <button
                        class="button button-secondary"
                        type="button"
                        (click)="openEditMealForm(item)"
                      >
                        Edit
                      </button>

                      @if (item.available) {
                        <button
                          class="button button-danger-outline"
                          type="button"
                          [disabled]="updatingMealId() === item.id"
                          (click)="startUnavailablePrompt(item.id)"
                        >
                          Mark unavailable
                        </button>
                      } @else {
                        <button
                          class="button button-success"
                          type="button"
                          [disabled]="updatingMealId() === item.id"
                          (click)="markMealAvailable(item)"
                        >
                          {{ updatingMealId() === item.id ? 'Updating...' : 'Mark available' }}
                        </button>
                      }
                    </div>
                  </div>

                  @if (unavailablePromptMealId() === item.id) {
                    <div class="oos-inline-prompt">
                      <label [for]="'oos-input-' + item.id">
                        Optional out-of-stock ingredients (comma-separated):
                      </label>
                      <div class="oos-inline-row">
                        <input
                          #oosInput
                          [id]="'oos-input-' + item.id"
                          type="text"
                          placeholder="e.g. Mozzarella, Fresh basil"
                          [value]="oosDraft()"
                          (input)="oosDraft.set(oosInput.value)"
                        />
                        <button
                          class="button button-danger"
                          type="button"
                          [disabled]="updatingMealId() === item.id"
                          (click)="confirmMarkUnavailable(item)"
                        >
                          Confirm unavailable
                        </button>
                        <button
                          class="button button-secondary"
                          type="button"
                          (click)="unavailablePromptMealId.set(null)"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  }
                </article>
              } @empty {
                <section class="owner-card owner-empty-state">
                  <h2>No menu items yet</h2>
                  <p>Add your first dish so customers can start ordering from {{ owned.name }}.</p>
                </section>
              }
            </div>
          }
        }
      </main>
    </div>
  `,
})
export class OwnerPortalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ownerService = inject(OwnerService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly statusLabels = ORDER_STATUS_LABELS;
  readonly statusActions = OWNER_STATUS_ACTIONS;
  readonly statusFilters = OWNER_STATUS_FILTERS;

  readonly activeTab = signal<OwnerTab>('orders');
  readonly restaurant = signal<Restaurant | null>(null);
  readonly orders = signal<OwnerOrderRecord[]>([]);
  readonly menuItems = signal<MenuItem[]>([]);
  readonly selectedStatusFilter = signal<OrderStatus | 'ALL'>('ALL');

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly refreshingOrders = signal(false);
  readonly togglingOpen = signal(false);
  readonly updatingOrderId = signal<number | null>(null);
  readonly updatingMealId = signal<number | null>(null);

  readonly showMealForm = signal(false);
  readonly editingMealId = signal<number | null>(null);
  readonly savingMeal = signal(false);
  readonly unavailablePromptMealId = signal<number | null>(null);
  readonly oosDraft = signal('');

  readonly activeOrderCount = computed(
    () =>
      this.orders().filter(
        (order) =>
          order.status === 'PLACED' ||
          order.status === 'ACCEPTED' ||
          order.status === 'PREPARING',
      ).length,
  );

  readonly filteredOrders = computed(() => {
    const filter = this.selectedStatusFilter();
    if (filter === 'ALL') {
      return this.orders();
    }
    return this.orders().filter((order) => order.status === filter);
  });

  readonly mealForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    category: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    price: [100, [Validators.required, Validators.min(0.01)]],
    ingredientsText: ['', [Validators.required]],
    available: [true],
    outOfStockText: [''],
  });

  ngOnInit(): void {
    this.loadPortalData();
  }

  loadPortalData(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.actionError.set(null);

    forkJoin({
      restaurant: this.ownerService.getOwnedRestaurant(),
      orders: this.ownerService.getOrders(),
      menu: this.ownerService.getMenu(),
    }).subscribe({
      next: ({ restaurant, orders, menu }) => {
        this.restaurant.set(restaurant);
        this.orders.set(orders);
        this.menuItems.set(menu);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('No restaurant data could be loaded for this owner account.');
        this.loading.set(false);
      },
    });
  }

  refreshOrders(): void {
    this.refreshingOrders.set(true);
    this.actionError.set(null);

    this.ownerService.getOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.refreshingOrders.set(false);
      },
      error: (err: unknown) => {
        this.refreshingOrders.set(false);
        this.actionError.set(this.extractError(err, 'Could not refresh incoming orders.'));
      },
    });
  }

  toggleKitchenOpen(): void {
    const current = this.restaurant();
    if (!current) {
      return;
    }

    this.togglingOpen.set(true);
    this.actionError.set(null);

    this.ownerService.updateRestaurantOpen(!current.open).subscribe({
      next: (updated) => {
        this.restaurant.set(updated);
        this.togglingOpen.set(false);
      },
      error: (err: unknown) => {
        this.togglingOpen.set(false);
        this.actionError.set(this.extractError(err, 'Could not update kitchen open status.'));
      },
    });
  }

  transitionOrder(order: OwnerOrderRecord, targetStatus: OrderStatus): void {
    this.updatingOrderId.set(order.id);
    this.actionError.set(null);

    this.ownerService.updateOrderStatus(order.id, targetStatus).subscribe({
      next: (updated) => {
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.updatingOrderId.set(null);
      },
      error: (err: unknown) => {
        this.updatingOrderId.set(null);
        this.actionError.set(
          this.extractError(err, 'Could not update order status. Try refreshing orders.'),
        );
      },
    });
  }

  countByStatus(filter: OrderStatus | 'ALL'): number {
    if (filter === 'ALL') {
      return this.orders().length;
    }
    return this.orders().filter((order) => order.status === filter).length;
  }

  openCreateMealForm(): void {
    if (this.showMealForm() && this.editingMealId() === null) {
      this.closeMealForm();
      return;
    }
    this.editingMealId.set(null);
    this.actionError.set(null);
    this.mealForm.reset({
      name: '',
      category: '',
      price: 100,
      ingredientsText: '',
      available: true,
      outOfStockText: '',
    });
    this.showMealForm.set(true);
  }

  openEditMealForm(item: MenuItem): void {
    this.editingMealId.set(item.id);
    this.actionError.set(null);
    this.unavailablePromptMealId.set(null);
    this.mealForm.reset({
      name: item.name,
      category: item.category,
      price: item.price,
      ingredientsText: item.ingredients.join(', '),
      available: item.available,
      outOfStockText: item.outOfStockIngredients.join(', '),
    });
    this.showMealForm.set(true);
  }

  closeMealForm(): void {
    this.showMealForm.set(false);
    this.editingMealId.set(null);
  }

  saveMeal(): void {
    if (this.mealForm.invalid) {
      this.mealForm.markAllAsTouched();
      return;
    }

    const raw = this.mealForm.getRawValue();
    const ingredients = this.parseCsv(raw.ingredientsText);
    if (ingredients.length === 0) {
      this.actionError.set('Please enter at least one ingredient.');
      return;
    }

    const payload = {
      name: raw.name.trim(),
      category: raw.category.trim(),
      price: Number(raw.price),
      ingredients,
      available: raw.available,
      outOfStockIngredients: raw.available ? [] : this.parseCsv(raw.outOfStockText),
    };

    this.savingMeal.set(true);
    this.actionError.set(null);

    const editingId = this.editingMealId();
    const request$ =
      editingId === null
        ? this.ownerService.createMenuItem(payload)
        : this.ownerService.updateMenuItem(editingId, payload);

    request$.subscribe({
      next: (saved) => {
        this.savingMeal.set(false);
        if (editingId === null) {
          this.menuItems.update((list) => [...list, saved]);
        } else {
          this.menuItems.update((list) => list.map((item) => (item.id === saved.id ? saved : item)));
        }
        this.closeMealForm();
      },
      error: (err: unknown) => {
        this.savingMeal.set(false);
        this.actionError.set(this.extractError(err, 'Could not save meal. Please verify the inputs.'));
      },
    });
  }

  startUnavailablePrompt(itemId: number): void {
    this.unavailablePromptMealId.set(itemId);
    this.oosDraft.set('');
    this.actionError.set(null);
  }

  confirmMarkUnavailable(item: MenuItem): void {
    this.updatingMealId.set(item.id);
    this.actionError.set(null);

    this.ownerService
      .updateMenuItemAvailability(item.id, {
        available: false,
        outOfStockIngredients: this.parseCsv(this.oosDraft()),
      })
      .subscribe({
        next: (updated) => {
          this.menuItems.update((list) => list.map((m) => (m.id === updated.id ? updated : m)));
          this.updatingMealId.set(null);
          this.unavailablePromptMealId.set(null);
          this.oosDraft.set('');
        },
        error: (err: unknown) => {
          this.updatingMealId.set(null);
          this.actionError.set(this.extractError(err, 'Could not mark meal unavailable.'));
        },
      });
  }

  markMealAvailable(item: MenuItem): void {
    this.updatingMealId.set(item.id);
    this.actionError.set(null);

    this.ownerService
      .updateMenuItemAvailability(item.id, { available: true, outOfStockIngredients: [] })
      .subscribe({
        next: (updated) => {
          this.menuItems.update((list) => list.map((m) => (m.id === updated.id ? updated : m)));
          this.updatingMealId.set(null);
        },
        error: (err: unknown) => {
          this.updatingMealId.set(null);
          this.actionError.set(this.extractError(err, 'Could not mark meal available.'));
        },
      });
  }

  signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/restaurants']);
  }

  private parseCsv(raw: string): string[] {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.detail) {
      return String(err.error.detail);
    }
    return fallback;
  }
}
