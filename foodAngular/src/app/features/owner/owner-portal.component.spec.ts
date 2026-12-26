import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { MenuItem } from '../../menu-item';
import { Restaurant } from '../../restaurant';
import { OwnerOrderRecord } from './owner.models';
import { OwnerPortalComponent } from './owner-portal.component';
import { OwnerService } from './owner.service';

const OWNED_RESTAURANT: Restaurant = {
  id: 1,
  name: 'Napoli Brick Oven',
  cuisine: 'Pizza',
  open: true,
  deliveryFee: 25,
};

const PLACED_ORDER: OwnerOrderRecord = {
  id: 101,
  restaurantId: 1,
  restaurantName: 'Napoli Brick Oven',
  customerName: 'Nour Hassan',
  status: 'PLACED',
  paymentMethod: 'CASH',
  deliveryAddress: 'Home — 14 Nile St, Cairo',
  phone: '+201001234567',
  deliveryNotes: null,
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

const SAMPLE_MENU_ITEM: MenuItem = {
  id: 10,
  name: 'Margherita Pizza',
  category: 'Pizza',
  price: 180,
  available: true,
  ingredients: ['Tomato', 'Mozzarella'],
  outOfStockIngredients: [],
};

describe('OwnerPortalComponent', () => {
  it('renders valid status actions and transitions an incoming order', async () => {
    const ownerStub = {
      getOwnedRestaurant: () => of(OWNED_RESTAURANT),
      getOrders: () => of([PLACED_ORDER]),
      getMenu: () => of([SAMPLE_MENU_ITEM]),
      updateOrderStatus: (_id: number, status: 'ACCEPTED') =>
        of({ ...PLACED_ORDER, status }),
    };

    await TestBed.configureTestingModule({
      imports: [OwnerPortalComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: OwnerService, useValue: ownerStub },
      ],
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.user.set({
      id: 2,
      fullName: 'Napoli Owner',
      email: 'owner.napoli@foodhub.local',
      role: 'OWNER',
      restaurantId: 1,
    });

    const fixture = TestBed.createComponent(OwnerPortalComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Nour Hassan');
    expect(el.textContent).toContain('Accept order');
    expect(el.textContent).toContain('Reject');
    expect(el.textContent).not.toContain('Mark ready');

    fixture.componentInstance.transitionOrder(PLACED_ORDER, 'ACCEPTED');
    fixture.detectChanges();

    expect(fixture.componentInstance.orders()[0].status).toBe('ACCEPTED');
    expect(el.textContent).toContain('Start preparing');
  });

  it('shows server 409 detail on invalid status transition and toggles meal availability', async () => {
    const conflict = new HttpErrorResponse({
      status: 409,
      error: {
        code: 'INVALID_STATUS_TRANSITION',
        detail: 'Cannot transition order #101 from PLACED to READY.',
      },
    });
    let availabilityPayload: unknown = null;

    const ownerStub = {
      getOwnedRestaurant: () => of(OWNED_RESTAURANT),
      getOrders: () => of([PLACED_ORDER]),
      getMenu: () => of([SAMPLE_MENU_ITEM]),
      updateOrderStatus: () => throwError(() => conflict),
      updateMenuItemAvailability: (_id: number, payload: unknown) => {
        availabilityPayload = payload;
        return of({
          ...SAMPLE_MENU_ITEM,
          available: false,
          outOfStockIngredients: ['Mozzarella'],
        });
      },
    };

    await TestBed.configureTestingModule({
      imports: [OwnerPortalComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: OwnerService, useValue: ownerStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(OwnerPortalComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.transitionOrder(PLACED_ORDER, 'READY');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Cannot transition order #101 from PLACED to READY.',
    );

    fixture.componentInstance.activeTab.set('menu');
    fixture.componentInstance.startUnavailablePrompt(SAMPLE_MENU_ITEM.id);
    fixture.componentInstance.oosDraft.set('Mozzarella');
    fixture.componentInstance.confirmMarkUnavailable(SAMPLE_MENU_ITEM);
    fixture.detectChanges();

    expect(availabilityPayload).toEqual({
      available: false,
      outOfStockIngredients: ['Mozzarella'],
    });
    expect(fixture.componentInstance.menuItems()[0].available).toBe(false);
  });
});
