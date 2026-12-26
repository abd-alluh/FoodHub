import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api.config';
import { MenuItem } from './menu-item';
import { Restaurant } from './restaurant';

@Injectable({ providedIn: 'root' })
export class RestaurantsService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getAll(): Observable<Restaurant[]> {
    return this.http.get<Restaurant[]>(`${this.apiBaseUrl}/restaurants`);
  }

  getById(restaurantId: number): Observable<Restaurant> {
    return this.http.get<Restaurant>(`${this.apiBaseUrl}/restaurants/${restaurantId}`);
  }

  getMenu(restaurantId: number): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>(`${this.apiBaseUrl}/restaurants/${restaurantId}/menu`);
  }
}
