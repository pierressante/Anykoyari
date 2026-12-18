import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-title class="ak-heading" style="color: #e07c54;">Your Cart</ion-title>
        <ion-buttons slot="end" *ngIf="(items$ | async)?.length">
          <ion-button color="danger" (click)="clear()">Clear</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- Not logged in -->
      <div *ngIf="!(user$ | async)" class="center-box">
        <ion-icon name="bag-handle-outline" style="font-size: 56px; color: #c2a4dd;"></ion-icon>
        <h2>Sign in to view your cart</h2>
        <p>Your handmade picks are saved to your Anykoyari account.</p>
        <ion-button shape="round" color="primary" (click)="ui.promptLogin()">
          Sign In / Join
        </ion-button>
      </div>

      <!-- Empty cart -->
      <ng-container *ngIf="(user$ | async)">
        <ng-container *ngIf="(items$ | async) as items">
          <div *ngIf="items.length === 0" class="center-box">
            <ion-icon name="bag-handle-outline" style="font-size: 56px; color: #fda9b6;"></ion-icon>
            <h2>Your cart is empty</h2>
            <p>Explore our handcrafted clay figurines and cozy crochet creations!</p>
            <ion-button routerLink="/tabs/shop" shape="round" color="primary">
              Browse Shop
            </ion-button>
          </div>

          <div *ngIf="items.length > 0" style="max-width: 720px; margin: 0 auto;">
            <ion-card *ngFor="let item of items" class="cart-card">
              <div class="cart-row">
                <img [src]="api.resolveImageUrl(item.image)" [alt]="item.name" class="cart-img" />
                <div class="cart-info">
                  <h3>{{ item.name }}</h3>
                  <div class="cart-price">{{ api.formatPrice(item.price) }}</div>
                  <div *ngIf="item.customColor || item.customNotes" class="custom-meta">
                    <span *ngIf="item.customColor">Color: {{ item.customColor }}</span>
                    <span *ngIf="item.customNotes">Notes: {{ item.customNotes }}</span>
                  </div>
                  <div class="cart-controls">
                    <div class="stepper">
                      <ion-button fill="clear" size="small" (click)="cart.updateQty(item.productId, item.qty - 1)">
                        <ion-icon slot="icon-only" name="remove-outline"></ion-icon>
                      </ion-button>
                      <span>{{ item.qty }}</span>
                      <ion-button fill="clear" size="small" (click)="cart.updateQty(item.productId, item.qty + 1)">
                        <ion-icon slot="icon-only" name="add-outline"></ion-icon>
                      </ion-button>
                    </div>
                    <ion-button fill="clear" color="danger" size="small" (click)="cart.removeItem(item.productId)">
                      <ion-icon slot="icon-only" name="trash-outline"></ion-icon>
                    </ion-button>
                  </div>
                </div>
              </div>
            </ion-card>

            <ion-card class="summary-card">
              <ion-card-content>
                <div class="sum-row">
                  <span>Subtotal</span>
                  <strong>{{ api.formatPrice((subtotal$ | async) || 0) }}</strong>
                </div>
                <p class="sum-note">Shipping and payment options are selected at checkout.</p>
                <ion-button routerLink="/checkout" expand="block" shape="round" color="primary" style="margin-top: 12px; font-weight: 700;">
                  Proceed to Checkout
                  <ion-icon slot="end" name="arrow-forward-outline"></ion-icon>
                </ion-button>
              </ion-card-content>
            </ion-card>
          </div>
        </ng-container>
      </ng-container>
    </ion-content>
  `,
  styles: [`
    .center-box {
      text-align: center;
      padding: 56px 20px;
      color: #666;
    }
    .center-box h2 { color: #1c0533; font-weight: 800; margin: 12px 0 6px; }
    .cart-card {
      margin: 0 0 12px;
      border-radius: 16px;
      box-shadow: 0 4px 14px rgba(28, 5, 51, 0.06);
    }
    .cart-row {
      display: flex;
      gap: 14px;
      padding: 12px;
      align-items: center;
    }
    .cart-img {
      width: 84px;
      height: 84px;
      border-radius: 12px;
      object-fit: cover;
      flex-shrink: 0;
      background: #fdf3f4;
    }
    .cart-info { flex: 1; min-width: 0; }
    .cart-info h3 { margin: 0 0 4px; font-size: 1rem; font-weight: 700; color: #1c0533; }
    .cart-price { color: #e07c54; font-weight: 800; font-size: 0.95rem; }
    .custom-meta {
      display: flex;
      flex-direction: column;
      font-size: 0.78rem;
      color: #666;
      margin-top: 4px;
    }
    .cart-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 8px;
    }
    .stepper {
      display: inline-flex;
      align-items: center;
      background: #fdf3f4;
      border-radius: 999px;
      border: 1px solid rgba(224, 124, 84, 0.3);
    }
    .stepper span { font-weight: 700; min-width: 20px; text-align: center; }
    .summary-card {
      margin: 16px 0 24px;
      border-radius: 18px;
      background: #fdf3f4;
      border: 1px solid rgba(194, 164, 221, 0.35);
      box-shadow: none;
    }
    .sum-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 1.15rem;
      color: #1c0533;
    }
    .sum-note { font-size: 0.82rem; color: #666; margin: 6px 0 0; }
  `],
})
export class CartPage {
  user$ = this.auth.user$;
  items$ = this.cart.items$;
  subtotal$ = this.cart.subtotal$;

  constructor(
    public cart: CartService,
    private auth: AuthService,
    public api: ApiService,
    public ui: UiService
  ) {}

  async clear(): Promise<void> {
    await this.cart.clearCart();
    await this.ui.showToast('Cart cleared.');
  }
}
