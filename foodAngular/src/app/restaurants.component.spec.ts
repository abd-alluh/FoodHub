import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Restaurant } from './restaurant';
import { RestaurantsComponent } from './restaurants.component';
import { RestaurantsService } from './restaurants.service';

const MOCK_RESTAURANTS: Restaurant[] = [
  { id: 1, name: 'Napoli Brick Oven', cuisine: 'Pizza', open: true, deliveryFee: 25 },
  { id: 2, name: 'Saffron Table', cuisine: 'Egyptian', open: false, deliveryFee: 18 },
];

describe('RestaurantsComponent', () => {
  it('renders loaded restaurants and derives cuisine filters dynamically', async () => {
    const serviceStub = {
      getAll: () => of(MOCK_RESTAURANTS),
    };

    await TestBed.configureTestingModule({
      imports: [RestaurantsComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: RestaurantsService, useValue: serviceStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RestaurantsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Napoli Brick Oven');
    expect(el.textContent).toContain('Saffron Table');
    expect(fixture.componentInstance.cuisines()).toEqual(['All', 'Pizza', 'Egyptian']);

    fixture.componentInstance.selectedCuisine.set('Pizza');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredRestaurants().map((r) => r.name)).toEqual([
      'Napoli Brick Oven',
    ]);
  });

  it('shows error state when loading fails', async () => {
    const serviceStub = {
      getAll: () => throwError(() => new Error('Network down')),
    };

    await TestBed.configureTestingModule({
      imports: [RestaurantsComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: RestaurantsService, useValue: serviceStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RestaurantsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain("We couldn't load restaurants");
  });
});
