import { Routes } from '@angular/router';
import { HealthComponent } from './health.component';
import { NotFoundComponent } from './not-found.component';
import { RestaurantMenuComponent } from './restaurant-menu.component';
import { RestaurantsComponent } from './restaurants.component';

export const routes: Routes = [
  { path: 'health', component: HealthComponent },
  { path: 'restaurants/:id/menu', component: RestaurantMenuComponent },
  { path: 'restaurants', component: RestaurantsComponent },
  { path: '', redirectTo: 'restaurants', pathMatch: 'full' },
  { path: '**', component: NotFoundComponent },
];
