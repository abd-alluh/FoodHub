import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../api.config';
import { MenuItem } from '../../menu-item';
import { Restaurant } from '../../restaurant';
import { OrderStatus } from '../orders/orders.models';
import {
  OwnerOrderRecord,
  SaveMenuItemPayload,
  UpdateAvailabilityPayload,
} from './owner.models';

@Injectable({ providedIn: 'root' })
export class OwnerService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getOwnedRestaurant(): Observable<Restaurant> {
    return this.http.get<Restaurant>(`${this.apiBaseUrl}/owner/restaurant`);
  }

  updateRestaurantOpen(open: boolean): Observable<Restaurant> {
    return this.http.patch<Restaurant>(`${this.apiBaseUrl}/owner/restaurant/open`, { open });
  }

  getOrders(status?: OrderStatus): Observable<OwnerOrderRecord[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<OwnerOrderRecord[]>(`${this.apiBaseUrl}/owner/orders`, { params });
  }

  updateOrderStatus(orderId: number, status: OrderStatus): Observable<OwnerOrderRecord> {
    return this.http.patch<OwnerOrderRecord>(
      `${this.apiBaseUrl}/owner/orders/${orderId}/status`,
      { status },
    );
  }

  getMenu(): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>(`${this.apiBaseUrl}/owner/menu`);
  }

  createMenuItem(payload: SaveMenuItemPayload): Observable<MenuItem> {
    return this.http.post<MenuItem>(`${this.apiBaseUrl}/owner/menu`, payload);
  }

  updateMenuItem(itemId: number, payload: SaveMenuItemPayload): Observable<MenuItem> {
    return this.http.put<MenuItem>(`${this.apiBaseUrl}/owner/menu/${itemId}`, payload);
  }

  updateMenuItemAvailability(
    itemId: number,
    payload: UpdateAvailabilityPayload,
  ): Observable<MenuItem> {
    return this.http.patch<MenuItem>(
      `${this.apiBaseUrl}/owner/menu/${itemId}/availability`,
      payload,
    );
  }
}
