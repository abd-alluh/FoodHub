import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TopbarComponent } from '../../shared/components/topbar.component';
import { CartService } from '../cart/cart.service';
import { DeliveryAddress } from '../orders/orders.models';
import { OrdersService } from '../orders/orders.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-topbar />

      <main class="page checkout-page">
        <a class="menu-back-link" routerLink="/cart">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 18-6-6 6-6"></path>
            <path d="M9 12h11"></path>
          </svg>
          Back to cart
        </a>

        <header class="section-page-head">
          <div>
            <p class="eyebrow">Cash on delivery</p>
            <h1>Checkout</h1>
          </div>
        </header>

        @if (authService.isOwner()) {
          <section class="state-panel">
            <span class="state-icon" aria-hidden="true">i</span>
            <h2>Customer account required</h2>
            <p>
              Restaurant owner accounts manage incoming orders and menus. Sign in with a customer account to place a delivery order.
            </p>
            <div class="state-actions">
              <a class="button button-primary" routerLink="/owner">Open Owner Portal</a>
              <a class="button button-secondary" routerLink="/restaurants">Browse restaurants</a>
            </div>
          </section>
        } @else if (cartService.isEmpty()) {
          <section class="state-panel">
            <span class="state-icon" aria-hidden="true">·</span>
            <h2>Your cart is empty</h2>
            <p>Add meals from a restaurant before checking out.</p>
            <div class="state-actions">
              <a class="button button-primary" routerLink="/restaurants">Browse restaurants</a>
              <a class="button button-secondary" routerLink="/orders">View my orders</a>
            </div>
          </section>
        } @else {
          @if (cartService.restaurant(); as restaurant) {
            <div class="two-col-layout">
              <div class="checkout-stack">
                <section class="surface-card" aria-labelledby="address-heading">
                  <div class="card-section-head">
                    <div>
                      <h2 id="address-heading">1. Delivery address</h2>
                      <p class="muted-meta">Choose a saved address or add a new one.</p>
                    </div>
                    @if (addresses().length > 0) {
                      <button
                        class="button button-secondary"
                        type="button"
                        (click)="toggleAddressForm()"
                      >
                        {{ showAddressForm() ? 'Cancel' : '+ Add address' }}
                      </button>
                    }
                  </div>

                  @if (addressError()) {
                    <div class="auth-alert" role="alert">{{ addressError() }}</div>
                  }

                  @if (loadingAddresses()) {
                    <p class="muted-meta">Loading saved addresses...</p>
                  } @else if (addresses().length > 0) {
                    <div class="address-list" role="radiogroup" aria-label="Saved delivery addresses">
                      @for (addr of addresses(); track addr.id) {
                        <div
                          class="address-option"
                          [class.is-selected]="selectedAddressId() === addr.id"
                          (click)="selectedAddressId.set(addr.id)"
                        >
                          <label class="address-radio-label">
                            <input
                              type="radio"
                              name="deliveryAddress"
                              [value]="addr.id"
                              [checked]="selectedAddressId() === addr.id"
                              (change)="selectedAddressId.set(addr.id)"
                            />
                            <div class="address-copy">
                              <strong>{{ addr.label }}</strong>
                              <p>{{ addr.street }}, {{ addr.city }}</p>
                              <p class="muted-meta tabular">Phone: {{ addr.phone }}</p>
                              @if (addr.notes) {
                                <p class="muted-meta">Notes: {{ addr.notes }}</p>
                              }
                            </div>
                          </label>
                          <button
                            class="text-danger-btn"
                            type="button"
                            [disabled]="deletingAddressId() === addr.id"
                            (click)="deleteAddress($event, addr.id)"
                          >
                            Delete
                          </button>
                        </div>
                      }
                    </div>
                  }

                  @if (showAddressForm() || (!loadingAddresses() && addresses().length === 0)) {
                    <form
                      class="address-form"
                      [formGroup]="addressForm"
                      (ngSubmit)="saveAddress()"
                      novalidate
                    >
                      <h3>Add delivery address</h3>

                      <div class="address-form-grid">
                        <div class="form-field">
                          <label for="addr-label">Label</label>
                          <input
                            id="addr-label"
                            type="text"
                            formControlName="label"
                            placeholder="Home, Work..."
                          />
                          @if (addressForm.controls.label.touched && addressForm.controls.label.invalid) {
                            <p class="field-error">Label is required (max 60 chars).</p>
                          }
                        </div>

                        <div class="form-field">
                          <label for="addr-phone">Phone number</label>
                          <input
                            id="addr-phone"
                            type="tel"
                            formControlName="phone"
                            placeholder="+20 100 123 4567"
                          />
                          @if (addressForm.controls.phone.touched && addressForm.controls.phone.invalid) {
                            <p class="field-error">Enter a valid phone number (7–30 chars).</p>
                          }
                        </div>
                      </div>

                      <div class="form-field">
                        <label for="addr-street">Street address & apartment</label>
                        <input
                          id="addr-street"
                          type="text"
                          formControlName="street"
                          placeholder="Building, street name, floor, apartment"
                        />
                        @if (addressForm.controls.street.touched && addressForm.controls.street.invalid) {
                          <p class="field-error">Street address must be at least 4 characters.</p>
                        }
                      </div>

                      <div class="address-form-grid">
                        <div class="form-field">
                          <label for="addr-city">City / District</label>
                          <input
                            id="addr-city"
                            type="text"
                            formControlName="city"
                            placeholder="Cairo"
                          />
                          @if (addressForm.controls.city.touched && addressForm.controls.city.invalid) {
                            <p class="field-error">City is required.</p>
                          }
                        </div>

                        <div class="form-field">
                          <label for="addr-notes">Delivery notes (optional)</label>
                          <input
                            id="addr-notes"
                            type="text"
                            formControlName="notes"
                            placeholder="Ring bell, call at gate..."
                          />
                        </div>
                      </div>

                      <button
                        class="button button-secondary"
                        type="submit"
                        [disabled]="savingAddress()"
                      >
                        {{ savingAddress() ? 'Saving address...' : 'Save address' }}
                      </button>
                    </form>
                  }
                </section>

                <section class="surface-card" aria-labelledby="payment-heading">
                  <h2 id="payment-heading">2. Payment method</h2>
                  <div class="payment-locked-card">
                    <span class="payment-badge">CASH</span>
                    <div>
                      <strong>Cash on Delivery</strong>
                      <p class="muted-meta">
                        Pay the exact order total in cash when your food arrives. Online card payments are not enabled in this release.
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              <aside class="summary-card sticky-panel" aria-label="Final order review">
                <div class="summary-head">
                  <div>
                    <p class="eyebrow">Order review</p>
                    <h2>{{ restaurant.name }}</h2>
                  </div>
                  <a class="inline-edit-link" routerLink="/cart">Edit cart</a>
                </div>

                <ul class="checkout-items-list">
                  @for (item of cartService.items(); track item.menuItemId) {
                    <li>
                      <span>
                        <strong class="tabular">{{ item.quantity }}×</strong> {{ item.name }}
                      </span>
                      <span class="tabular">{{ item.price * item.quantity | currency: 'EGP' }}</span>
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
                    <dt>Total due on delivery</dt>
                    <dd class="tabular">{{ cartService.total() | currency: 'EGP' }}</dd>
                  </div>
                </dl>

                @if (orderError()) {
                  <div class="auth-alert" role="alert">
                    {{ orderError() }}
                  </div>
                }

                <button
                  class="button button-primary full-width-btn"
                  type="button"
                  [disabled]="placingOrder() || !selectedAddressId()"
                  (click)="placeOrder()"
                >
                  {{ placingOrder() ? 'Placing order...' : 'Place Cash Order' }}
                </button>

                @if (!selectedAddressId() && !loadingAddresses()) {
                  <p class="summary-footnote">
                    Save and select a delivery address above to enable ordering.
                  </p>
                }
              </aside>
            </div>
          }
        }
      </main>
    </div>
  `,
})
export class CheckoutComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ordersService = inject(OrdersService);
  private readonly router = inject(Router);

  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  readonly addresses = signal<DeliveryAddress[]>([]);
  readonly loadingAddresses = signal(false);
  readonly selectedAddressId = signal<number | null>(null);
  readonly showAddressForm = signal(false);
  readonly savingAddress = signal(false);
  readonly deletingAddressId = signal<number | null>(null);
  readonly placingOrder = signal(false);
  readonly addressError = signal<string | null>(null);
  readonly orderError = signal<string | null>(null);

  readonly addressForm = this.fb.nonNullable.group({
    label: ['Home', [Validators.required, Validators.maxLength(60)]],
    street: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(255)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(30)]],
    notes: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    if (this.authService.isCustomer() && !this.cartService.isEmpty()) {
      this.loadAddresses();
    }
  }

  toggleAddressForm(): void {
    this.showAddressForm.update((open) => !open);
    this.addressError.set(null);
  }

  loadAddresses(): void {
    this.loadingAddresses.set(true);
    this.addressError.set(null);

    this.ordersService.getAddresses().subscribe({
      next: (list) => {
        this.addresses.set(list);
        this.loadingAddresses.set(false);
        if (list.length > 0 && !this.selectedAddressId()) {
          this.selectedAddressId.set(list[0].id);
        }
      },
      error: () => {
        this.loadingAddresses.set(false);
        this.addressError.set('Could not load saved addresses. You can try refreshing or adding a new address.');
      },
    });
  }

  saveAddress(): void {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }

    this.savingAddress.set(true);
    this.addressError.set(null);

    const raw = this.addressForm.getRawValue();
    this.ordersService
      .createAddress({
        label: raw.label.trim(),
        street: raw.street.trim(),
        city: raw.city.trim(),
        phone: raw.phone.trim(),
        notes: raw.notes.trim() || undefined,
      })
      .subscribe({
        next: (created) => {
          this.savingAddress.set(false);
          this.addresses.update((prev) => [created, ...prev]);
          this.selectedAddressId.set(created.id);
          this.showAddressForm.set(false);
          this.addressForm.reset({ label: 'Home', street: '', city: '', phone: '', notes: '' });
        },
        error: (err: unknown) => {
          this.savingAddress.set(false);
          this.addressError.set(this.extractErrorMessage(err, 'Could not save address. Please check the fields.'));
        },
      });
  }

  deleteAddress(event: Event, addressId: number): void {
    event.stopPropagation();
    this.deletingAddressId.set(addressId);
    this.addressError.set(null);

    this.ordersService.deleteAddress(addressId).subscribe({
      next: () => {
        this.deletingAddressId.set(null);
        const remaining = this.addresses().filter((addr) => addr.id !== addressId);
        this.addresses.set(remaining);
        if (this.selectedAddressId() === addressId) {
          this.selectedAddressId.set(remaining[0]?.id ?? null);
        }
      },
      error: (err: unknown) => {
        this.deletingAddressId.set(null);
        this.addressError.set(this.extractErrorMessage(err, 'Could not delete address.'));
      },
    });
  }

  placeOrder(): void {
    const restaurant = this.cartService.restaurant();
    const addressId = this.selectedAddressId();
    const items = this.cartService.items();

    if (!restaurant || !addressId || items.length === 0) {
      return;
    }

    this.placingOrder.set(true);
    this.orderError.set(null);

    this.ordersService
      .createOrder({
        restaurantId: restaurant.id,
        addressId,
        paymentMethod: 'CASH',
        items: items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
        })),
      })
      .subscribe({
        next: (createdOrder) => {
          this.placingOrder.set(false);
          this.cartService.clear();
          void this.router.navigate(['/orders', createdOrder.id]);
        },
        error: (err: unknown) => {
          this.placingOrder.set(false);
          this.orderError.set(
            this.extractErrorMessage(err, 'Could not place your order right now. Please try again.'),
          );
        },
      });
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.detail) {
      return String(err.error.detail);
    }
    return fallback;
  }
}
