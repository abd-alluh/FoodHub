export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'REJECTED';

export type PaymentMethod = 'CASH';

export interface DeliveryAddress {
  id: number;
  label: string;
  street: string;
  city: string;
  phone: string;
  notes: string | null;
}

export interface CreateAddressPayload {
  label: string;
  street: string;
  city: string;
  phone: string;
  notes?: string;
}

export interface OrderItemPayload {
  menuItemId: number;
  quantity: number;
}

export interface CreateOrderPayload {
  restaurantId: number;
  addressId: number;
  paymentMethod: PaymentMethod;
  items: OrderItemPayload[];
}

export interface OrderLineItem {
  id: number;
  menuItemId: number | null;
  mealName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: number;
  restaurantId: number;
  restaurantName: string;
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

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  READY: 'Ready',
  REJECTED: 'Rejected',
};

export const ORDER_PROGRESS_STEPS: { status: OrderStatus; label: string; hint: string }[] = [
  { status: 'PLACED', label: 'Placed', hint: 'Order sent to the kitchen' },
  { status: 'ACCEPTED', label: 'Accepted', hint: 'Restaurant confirmed your order' },
  { status: 'PREPARING', label: 'Preparing', hint: 'Chefs are cooking your meal' },
  { status: 'READY', label: 'Ready', hint: 'Packed and ready for cash delivery' },
];
