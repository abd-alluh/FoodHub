import { TestBed } from '@angular/core/testing';
import { MenuItem } from '../../menu-item';
import { Restaurant } from '../../restaurant';
import { CART_MAX_ITEM_QUANTITY } from './cart.models';
import { CartService } from './cart.service';

const RESTAURANT_A: Restaurant = {
  id: 1,
  name: 'Napoli Brick Oven',
  cuisine: 'Pizza',
  open: true,
  deliveryFee: 25,
};

const RESTAURANT_B: Restaurant = {
  id: 2,
  name: 'Cedar & Smoke',
  cuisine: 'Grill',
  open: true,
  deliveryFee: 30,
};

const CLOSED_RESTAURANT: Restaurant = {
  id: 3,
  name: 'Saffron Table',
  cuisine: 'Egyptian',
  open: false,
  deliveryFee: 18,
};

const PIZZA: MenuItem = {
  id: 101,
  name: 'Margherita Pizza',
  category: 'Pizza',
  price: 180,
  available: true,
  ingredients: ['Tomato', 'Mozzarella'],
  outOfStockIngredients: [],
};

const UNAVAILABLE_PIZZA: MenuItem = {
  id: 102,
  name: 'Truffle Pizza',
  category: 'Pizza',
  price: 240,
  available: false,
  ingredients: ['Truffle oil'],
  outOfStockIngredients: ['Truffle oil'],
};

const KEBAB: MenuItem = {
  id: 201,
  name: 'Charcoal Shish Tawook',
  category: 'Grill',
  price: 210,
  available: true,
  ingredients: ['Chicken'],
  outOfStockIngredients: [],
};

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('adds available items, clamps quantity to 1..20, and calculates totals', () => {
    expect(service.addItem(RESTAURANT_A, PIZZA)).toBe('added');
    expect(service.addItem(RESTAURANT_A, PIZZA)).toBe('added');

    expect(service.itemCount()).toBe(2);
    expect(service.subtotal()).toBe(360);
    expect(service.deliveryFee()).toBe(25);
    expect(service.total()).toBe(385);

    service.updateQuantity(PIZZA.id, 99);
    expect(service.getItemQuantity(PIZZA.id)).toBe(CART_MAX_ITEM_QUANTITY);

    service.updateQuantity(PIZZA.id, 0);
    expect(service.isEmpty()).toBe(true);
    expect(service.restaurant()).toBeNull();
    expect(service.total()).toBe(0);
  });

  it('blocks closed restaurants and unavailable items', () => {
    expect(service.addItem(CLOSED_RESTAURANT, PIZZA)).toBe('blocked');
    expect(service.addItem(RESTAURANT_A, UNAVAILABLE_PIZZA)).toBe('blocked');
    expect(service.isEmpty()).toBe(true);
  });

  it('prompts before switching restaurants (BR-01) and supports cancel or confirm', () => {
    service.addItem(RESTAURANT_A, PIZZA);

    const status = service.addItem(RESTAURANT_B, KEBAB);
    expect(status).toBe('confirm-switch');
    expect(service.pendingSwitch()?.newRestaurant.id).toBe(RESTAURANT_B.id);
    expect(service.restaurant()?.id).toBe(RESTAURANT_A.id);

    service.cancelRestaurantSwitch();
    expect(service.pendingSwitch()).toBeNull();
    expect(service.items().map((i) => i.menuItemId)).toEqual([PIZZA.id]);

    service.addItem(RESTAURANT_B, KEBAB);
    service.confirmRestaurantSwitch();
    expect(service.pendingSwitch()).toBeNull();
    expect(service.restaurant()?.id).toBe(RESTAURANT_B.id);
    expect(service.items().map((i) => i.menuItemId)).toEqual([KEBAB.id]);
    expect(service.total()).toBe(240);
  });
});
