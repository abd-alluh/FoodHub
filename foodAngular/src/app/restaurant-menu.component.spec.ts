import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { MenuItem } from './menu-item';
import { Restaurant } from './restaurant';
import { RestaurantMenuComponent } from './restaurant-menu.component';
import { RestaurantsService } from './restaurants.service';

const OPEN_RESTAURANT: Restaurant = {
  id: 1,
  name: 'Napoli Brick Oven',
  cuisine: 'Pizza',
  open: true,
  deliveryFee: 25,
};

const CLOSED_RESTAURANT: Restaurant = {
  id: 3,
  name: 'Saffron Table',
  cuisine: 'Egyptian',
  open: false,
  deliveryFee: 18,
};

const SAMPLE_MENU: MenuItem[] = [
  {
    id: 10,
    name: 'Margherita Pizza',
    category: 'Pizza',
    price: 180,
    available: true,
    ingredients: ['Tomato', 'Mozzarella'],
    outOfStockIngredients: [],
  },
  {
    id: 11,
    name: 'Truffle Mushroom Pizza',
    category: 'Pizza',
    price: 240,
    available: false,
    ingredients: ['Mushrooms', 'Truffle oil'],
    outOfStockIngredients: ['Truffle oil'],
  },
];

describe('RestaurantMenuComponent', () => {
  it('shows availability and out-of-stock notes for an open restaurant and reacts to route changes', async () => {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ id: '1' }));
    const serviceStub = {
      getById: (id: number) => of(id === 1 ? OPEN_RESTAURANT : CLOSED_RESTAURANT),
      getMenu: () => of(SAMPLE_MENU),
    };

    await TestBed.configureTestingModule({
      imports: [RestaurantMenuComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
        { provide: RestaurantsService, useValue: serviceStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RestaurantMenuComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Napoli Brick Oven');
    expect(el.textContent).toContain('Available');
    expect(el.textContent).toContain('Unavailable');
    expect(el.textContent).toContain('Out of stock: Truffle oil');

    paramMap$.next(convertToParamMap({ id: '3' }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.textContent).toContain('Saffron Table');
    expect(el.textContent).toContain('Waiting for restaurant to open');
    expect(el.textContent).not.toContain('Out of stock:');
  });

  it('shows not-found view on HTTP 404', async () => {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ id: '999999' }));
    const notFound = new HttpErrorResponse({ status: 404, statusText: 'Not Found' });
    const serviceStub = {
      getById: () => throwError(() => notFound),
      getMenu: () => throwError(() => notFound),
    };

    await TestBed.configureTestingModule({
      imports: [RestaurantMenuComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
        { provide: RestaurantsService, useValue: serviceStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RestaurantMenuComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Restaurant not found');
  });
});
