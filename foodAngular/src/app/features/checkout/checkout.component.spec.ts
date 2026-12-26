import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CartService } from '../cart/cart.service';
import { DeliveryAddress, OrderRecord } from '../orders/orders.models';
import { OrdersService } from '../orders/orders.service';
import { CheckoutComponent } from './checkout.component';

const MOCK_ADDRESS: DeliveryAddress = {
  id: 55,
  label: 'Home',
  street: '14 Nile Corniche',
  city: 'Cairo',
  phone: '+201001234567',
  notes: 'Call at gate',
};

const MOCK_ORDER: OrderRecord = {
  id: 1001,
  restaurantId: 1,
  restaurantName: 'Napoli Brick Oven',
  status: 'PLACED',
  paymentMethod: 'CASH',
  deliveryAddress: 'Home — 14 Nile Corniche, Cairo',
  phone: '+201001234567',
  deliveryNotes: 'Call at gate',
  subtotal: 180,
  deliveryFee: 25,
  total: 205,
  createdAt: '2026-12-26T12:00:00Z',
  updatedAt: '2026-12-26T12:00:00Z',
  items: [
    {
      id: 1,
      menuItemId: 10,
      mealName: 'Margherita Pizza',
      unitPrice: 180,
      quantity: 1,
      lineTotal: 180,
    },
  ],
};

describe('CheckoutComponent', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('places a CASH order without sending client total, clears cart, and navigates to order detail', async () => {
    let capturedPayload: unknown = null;
    const ordersStub = {
      getAddresses: () => of([MOCK_ADDRESS]),
      createAddress: () => of(MOCK_ADDRESS),
      deleteAddress: () => of(undefined),
      createOrder: (payload: unknown) => {
        capturedPayload = payload;
        return of(MOCK_ORDER);
      },
    };

    await TestBed.configureTestingModule({
      imports: [CheckoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: OrdersService, useValue: ordersStub },
      ],
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.user.set({
      id: 7,
      fullName: 'Nour Hassan',
      email: 'nour@example.com',
      role: 'CUSTOMER',
      restaurantId: null,
    });
    authService.token.set('test-jwt');

    const cartService = TestBed.inject(CartService);
    cartService.addItem(
      { id: 1, name: 'Napoli Brick Oven', cuisine: 'Pizza', open: true, deliveryFee: 25 },
      {
        id: 10,
        name: 'Margherita Pizza',
        category: 'Pizza',
        price: 180,
        available: true,
        ingredients: ['Tomato'],
        outOfStockIngredients: [],
      },
    );

    const router = TestBed.inject(Router);
    let navigatedTo: unknown = null;
    router.navigate = (async (commands: unknown[]) => {
      navigatedTo = commands;
      return true;
    }) as Router['navigate'];

    const fixture = TestBed.createComponent(CheckoutComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance.placeOrder();
    await fixture.whenStable();

    expect(capturedPayload).toEqual({
      restaurantId: 1,
      addressId: 55,
      paymentMethod: 'CASH',
      items: [{ menuItemId: 10, quantity: 1 }],
    });
    expect(cartService.isEmpty()).toBe(true);
    expect(navigatedTo).toEqual(['/orders', 1001]);
  });

  it('shows server 409 conflict detail when restaurant is closed or item is unavailable', async () => {
    const conflict = new HttpErrorResponse({
      status: 409,
      error: {
        code: 'ITEM_UNAVAILABLE',
        detail: "Meal 'Margherita Pizza' is currently unavailable.",
      },
    });
    const ordersStub = {
      getAddresses: () => of([MOCK_ADDRESS]),
      createAddress: () => of(MOCK_ADDRESS),
      deleteAddress: () => of(undefined),
      createOrder: () => throwError(() => conflict),
    };

    await TestBed.configureTestingModule({
      imports: [CheckoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: OrdersService, useValue: ordersStub },
      ],
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.user.set({
      id: 7,
      fullName: 'Nour Hassan',
      email: 'nour@example.com',
      role: 'CUSTOMER',
      restaurantId: null,
    });
    authService.token.set('test-jwt');

    const cartService = TestBed.inject(CartService);
    cartService.addItem(
      { id: 1, name: 'Napoli Brick Oven', cuisine: 'Pizza', open: true, deliveryFee: 25 },
      {
        id: 10,
        name: 'Margherita Pizza',
        category: 'Pizza',
        price: 180,
        available: true,
        ingredients: ['Tomato'],
        outOfStockIngredients: [],
      },
    );

    const fixture = TestBed.createComponent(CheckoutComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.placeOrder();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain("Meal 'Margherita Pizza' is currently unavailable.");
    expect(cartService.isEmpty()).toBe(false);
  });
});
