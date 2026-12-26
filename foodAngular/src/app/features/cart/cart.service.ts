import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { MenuItem } from '../../menu-item';
import { Restaurant } from '../../restaurant';
import {
  CART_MAX_ITEM_QUANTITY,
  CartItem,
  CartRestaurant,
  CartSnapshot,
  PendingRestaurantSwitch,
} from './cart.models';

const CART_STORAGE_KEY = 'foodhub.cart.v1';

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toCartRestaurant(restaurant: Restaurant): CartRestaurant {
  return {
    id: restaurant.id,
    name: restaurant.name,
    cuisine: restaurant.cuisine,
    deliveryFee: restaurant.deliveryFee,
  };
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly platformId = inject(PLATFORM_ID);

  private readonly state = signal<CartSnapshot>(this.readStoredCart());
  readonly pendingSwitch = signal<PendingRestaurantSwitch | null>(null);

  readonly restaurant = computed(() => this.state().restaurant);
  readonly items = computed(() => this.state().items);
  readonly isEmpty = computed(() => this.state().items.length === 0);
  readonly itemCount = computed(() =>
    this.state().items.reduce((total, item) => total + item.quantity, 0),
  );
  readonly subtotal = computed(() =>
    roundMoney(
      this.state().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    ),
  );
  readonly deliveryFee = computed(() => {
    const current = this.state();
    return current.items.length > 0 && current.restaurant ? current.restaurant.deliveryFee : 0;
  });
  readonly total = computed(() => roundMoney(this.subtotal() + this.deliveryFee()));

  getItemQuantity(menuItemId: number): number {
    return this.state().items.find((item) => item.menuItemId === menuItemId)?.quantity ?? 0;
  }

  addItem(restaurant: Restaurant, item: MenuItem): 'added' | 'confirm-switch' | 'blocked' {
    if (!restaurant.open || !item.available) {
      return 'blocked';
    }

    const current = this.state();
    if (
      current.items.length > 0 &&
      current.restaurant !== null &&
      current.restaurant.id !== restaurant.id
    ) {
      this.pendingSwitch.set({
        newRestaurant: toCartRestaurant(restaurant),
        item,
      });
      return 'confirm-switch';
    }

    const nextRestaurant = toCartRestaurant(restaurant);
    const existing = current.items.find((line) => line.menuItemId === item.id);
    const nextItems: CartItem[] = existing
      ? current.items.map((line) =>
          line.menuItemId === item.id
            ? { ...line, price: item.price, name: item.name, quantity: Math.min(CART_MAX_ITEM_QUANTITY, line.quantity + 1) }
            : line,
        )
      : [
          ...current.items,
          {
            menuItemId: item.id,
            name: item.name,
            category: item.category,
            price: item.price,
            quantity: 1,
          },
        ];

    this.commit({ restaurant: nextRestaurant, items: nextItems });
    return 'added';
  }

  confirmRestaurantSwitch(): void {
    const pending = this.pendingSwitch();
    if (!pending) {
      return;
    }

    this.pendingSwitch.set(null);
    this.commit({
      restaurant: pending.newRestaurant,
      items: [
        {
          menuItemId: pending.item.id,
          name: pending.item.name,
          category: pending.item.category,
          price: pending.item.price,
          quantity: 1,
        },
      ],
    });
  }

  cancelRestaurantSwitch(): void {
    this.pendingSwitch.set(null);
  }

  increment(menuItemId: number): void {
    const currentQty = this.getItemQuantity(menuItemId);
    if (currentQty <= 0) {
      return;
    }
    this.updateQuantity(menuItemId, currentQty + 1);
  }

  decrement(menuItemId: number): void {
    const currentQty = this.getItemQuantity(menuItemId);
    if (currentQty <= 0) {
      return;
    }
    this.updateQuantity(menuItemId, currentQty - 1);
  }

  updateQuantity(menuItemId: number, quantity: number): void {
    const normalized = Math.floor(quantity);
    if (normalized <= 0) {
      this.removeItem(menuItemId);
      return;
    }

    const clamped = Math.min(CART_MAX_ITEM_QUANTITY, Math.max(1, normalized));
    const current = this.state();
    const nextItems = current.items.map((item) =>
      item.menuItemId === menuItemId ? { ...item, quantity: clamped } : item,
    );

    this.commit({
      restaurant: nextItems.length > 0 ? current.restaurant : null,
      items: nextItems,
    });
  }

  removeItem(menuItemId: number): void {
    const current = this.state();
    const nextItems = current.items.filter((item) => item.menuItemId !== menuItemId);
    this.commit({
      restaurant: nextItems.length > 0 ? current.restaurant : null,
      items: nextItems,
    });
  }

  clear(): void {
    this.pendingSwitch.set(null);
    this.state.set({ restaurant: null, items: [] });
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  }

  private commit(snapshot: CartSnapshot): void {
    this.state.set(snapshot);
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (snapshot.items.length === 0) {
      localStorage.removeItem(CART_STORAGE_KEY);
    } else {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(snapshot));
    }
  }

  private readStoredCart(): CartSnapshot {
    if (!isPlatformBrowser(this.platformId)) {
      return { restaurant: null, items: [] };
    }

    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return { restaurant: null, items: [] };
    }

    try {
      const parsed = JSON.parse(raw) as Partial<CartSnapshot>;
      if (
        !parsed ||
        !parsed.restaurant ||
        typeof parsed.restaurant.id !== 'number' ||
        typeof parsed.restaurant.name !== 'string' ||
        typeof parsed.restaurant.deliveryFee !== 'number' ||
        !Array.isArray(parsed.items)
      ) {
        return { restaurant: null, items: [] };
      }

      const sanitizedItems = parsed.items
        .filter(
          (item): item is CartItem =>
            Boolean(item) &&
            typeof item.menuItemId === 'number' &&
            typeof item.name === 'string' &&
            typeof item.price === 'number' &&
            typeof item.quantity === 'number' &&
            item.quantity >= 1,
        )
        .map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          category: typeof item.category === 'string' ? item.category : '',
          price: item.price,
          quantity: Math.min(CART_MAX_ITEM_QUANTITY, Math.max(1, Math.floor(item.quantity))),
        }));

      if (sanitizedItems.length === 0) {
        return { restaurant: null, items: [] };
      }

      return {
        restaurant: {
          id: parsed.restaurant.id,
          name: parsed.restaurant.name,
          cuisine: typeof parsed.restaurant.cuisine === 'string' ? parsed.restaurant.cuisine : '',
          deliveryFee: parsed.restaurant.deliveryFee,
        },
        items: sanitizedItems,
      };
    } catch {
      return { restaurant: null, items: [] };
    }
  }
}
