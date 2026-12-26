import { Routes } from '@angular/router';
import { authGuard, guestOnlyGuard, ownerGuard } from './core/auth/auth.guards';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { CartComponent } from './features/cart/cart.component';
import { CheckoutComponent } from './features/checkout/checkout.component';
import { MyOrdersComponent } from './features/orders/my-orders.component';
import { OrderDetailComponent } from './features/orders/order-detail.component';
import { OwnerPortalComponent } from './features/owner/owner-portal.component';
import { HealthComponent } from './health.component';
import { NotFoundComponent } from './not-found.component';
import { RestaurantMenuComponent } from './restaurant-menu.component';
import { RestaurantsComponent } from './restaurants.component';

export const routes: Routes = [
  { path: 'health', component: HealthComponent },
  { path: 'login', component: LoginComponent, canActivate: [guestOnlyGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestOnlyGuard] },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent, canActivate: [authGuard] },
  { path: 'orders/:id', component: OrderDetailComponent, canActivate: [authGuard] },
  { path: 'orders', component: MyOrdersComponent, canActivate: [authGuard] },
  { path: 'owner', component: OwnerPortalComponent, canActivate: [ownerGuard] },
  { path: 'restaurants/:id/menu', component: RestaurantMenuComponent },
  { path: 'restaurants', component: RestaurantsComponent },
  { path: '', redirectTo: 'restaurants', pathMatch: 'full' },
  { path: '**', component: NotFoundComponent },
];
