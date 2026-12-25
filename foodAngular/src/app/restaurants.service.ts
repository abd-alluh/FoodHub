import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MenuItem } from './menu-item';
import { Restaurant } from './restaurant';

@Injectable({ providedIn: 'root' })
export class RestaurantsService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Restaurant[]> {
    return this.http.get<Restaurant[]>('http://localhost:8080/api/restaurants');
  }

  getMenu(restaurantId: number): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>(`http://localhost:8080/api/restaurants/${restaurantId}/menu`);
  }
}
