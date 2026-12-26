import { MenuItem } from '../../menu-item';

export const CART_MAX_ITEM_QUANTITY = 20;

export interface CartRestaurant {
  id: number;
  name: string;
  cuisine: string;
  deliveryFee: number;
}

export interface CartItem {
  menuItemId: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
}

export interface CartSnapshot {
  restaurant: CartRestaurant | null;
  items: CartItem[];
}

export interface PendingRestaurantSwitch {
  newRestaurant: CartRestaurant;
  item: MenuItem;
}
