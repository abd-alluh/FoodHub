import { OrderLineItem, OrderStatus, PaymentMethod } from '../orders/orders.models';

export interface OwnerOrderRecord {
  id: number;
  restaurantId: number;
  restaurantName: string;
  customerName: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  deliveryAddress: string;
  phone: string;
  deliveryNotes: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  items: OrderLineItem[];
}

export interface SaveMenuItemPayload {
  name: string;
  category: string;
  price: number;
  ingredients: string[];
  available: boolean;
  outOfStockIngredients?: string[];
}

export interface UpdateAvailabilityPayload {
  available: boolean;
  outOfStockIngredients?: string[];
}

export interface OwnerStatusAction {
  target: OrderStatus;
  label: string;
  variant: 'primary' | 'danger' | 'success';
}

export const OWNER_STATUS_ACTIONS: Record<OrderStatus, OwnerStatusAction[]> = {
  PLACED: [
    { target: 'ACCEPTED', label: 'Accept order', variant: 'primary' },
    { target: 'REJECTED', label: 'Reject', variant: 'danger' },
  ],
  ACCEPTED: [{ target: 'PREPARING', label: 'Start preparing', variant: 'primary' }],
  PREPARING: [{ target: 'READY', label: 'Mark ready', variant: 'success' }],
  READY: [],
  REJECTED: [],
};

export const OWNER_STATUS_FILTERS: { value: OrderStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'PLACED', label: 'Placed' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'PREPARING', label: 'Preparing' },
  { value: 'READY', label: 'Ready' },
  { value: 'REJECTED', label: 'Rejected' },
];
