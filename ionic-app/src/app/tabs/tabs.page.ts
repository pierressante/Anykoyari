import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom" class="ak-tabbar">
        <ion-tab-button tab="home">
          <ion-icon name="home-outline"></ion-icon>
          <ion-label>Home</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="shop">
          <ion-icon name="storefront-outline"></ion-icon>
          <ion-label>Shop</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="cart">
          <ion-icon name="bag-handle-outline"></ion-icon>
          <ion-label>Cart</ion-label>
          <ion-badge *ngIf="(totalItems$ | async) as count" color="primary">
            {{ count }}
          </ion-badge>
        </ion-tab-button>

        <ion-tab-button tab="account">
          <ion-icon name="person-outline"></ion-icon>
          <ion-label>Account</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
})
export class TabsPage {
  totalItems$ = this.cart.totalItems$;
  constructor(private cart: CartService) {}
}
