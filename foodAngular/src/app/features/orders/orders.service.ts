import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../api.config';
import {
  CreateAddressPayload,
  CreateOrderPayload,
  DeliveryAddress,
  OrderRecord,
} from './orders.models';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getAddresses(): Observable<DeliveryAddress[]> {
    return this.http.get<DeliveryAddress[]>(`${this.apiBaseUrl}/addresses`);
  }

  createAddress(payload: CreateAddressPayload): Observable<DeliveryAddress> {
    return this.http.post<DeliveryAddress>(`${this.apiBaseUrl}/addresses`, payload);
  }

  deleteAddress(addressId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/addresses/${addressId}`);
  }

  createOrder(payload: CreateOrderPayload): Observable<OrderRecord> {
    return this.http.post<OrderRecord>(`${this.apiBaseUrl}/orders`, payload);
  }

  getMyOrders(): Observable<OrderRecord[]> {
    return this.http.get<OrderRecord[]>(`${this.apiBaseUrl}/orders`);
  }

  getOrderById(orderId: number): Observable<OrderRecord> {
    return this.http.get<OrderRecord>(`${this.apiBaseUrl}/orders/${orderId}`);
  }
}
