import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { CartItem } from '../../models/anykoyari.models';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { ApiService } from '../../services/api.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/cart"></ion-back-button>
        </ion-buttons>
        <ion-title class="ak-heading" style="color: #e07c54;">Checkout</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 720px; margin: 0 auto; padding-bottom: 32px;">
        <!-- Confirmation -->
        <ion-card *ngIf="confirmedRef" class="confirm-card ion-text-center">
          <ion-card-content>
            <ion-icon name="checkmark-circle-outline" color="success" style="font-size: 64px;"></ion-icon>
            <h2 style="font-weight: 800; color: #1c0533;">Order Placed!</h2>
            <p>Thank you for supporting handmade crafts! Your order reference is:</p>
            <div class="ref-pill">{{ confirmedRef }}</div>
            <div style="display: flex; gap: 10px; justify-content: center; margin-top: 18px;">
              <ion-button routerLink="/tabs/account" shape="round" color="primary">View My Orders</ion-button>
              <ion-button routerLink="/tabs/shop" shape="round" fill="outline" color="primary">Continue Shopping</ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <ng-container *ngIf="!confirmedRef">
          <h3 class="sec-title">1. Contact Information</h3>
          <ion-grid class="ion-no-padding">
            <ion-row>
              <ion-col size="6" style="padding-right: 4px;">
                <ion-item fill="outline" class="field">
                  <ion-label position="stacked">First Name *</ion-label>
                  <ion-input [(ngModel)]="firstName"></ion-input>
                </ion-item>
              </ion-col>
              <ion-col size="6" style="padding-left: 4px;">
                <ion-item fill="outline" class="field">
                  <ion-label position="stacked">Last Name *</ion-label>
                  <ion-input [(ngModel)]="lastName"></ion-input>
                </ion-item>
              </ion-col>
            </ion-row>
          </ion-grid>
          <ion-item fill="outline" class="field">
            <ion-label position="stacked">Email *</ion-label>
            <ion-input type="email" [(ngModel)]="email"></ion-input>
          </ion-item>
          <ion-item fill="outline" class="field">
            <ion-label position="stacked">Phone *</ion-label>
            <ion-input type="tel" [(ngModel)]="phone" placeholder="09XX XXX XXXX"></ion-input>
          </ion-item>

          <h3 class="sec-title">2. Shipping Address</h3>
          <ion-item fill="outline" class="field">
            <ion-label position="stacked">Street / House No. *</ion-label>
            <ion-input [(ngModel)]="address"></ion-input>
          </ion-item>
          <ion-grid class="ion-no-padding">
            <ion-row>
              <ion-col size="6" style="padding-right: 4px;">
                <ion-item fill="outline" class="field">
                  <ion-label position="stacked">Barangay *</ion-label>
                  <ion-input [(ngModel)]="baranggay"></ion-input>
                </ion-item>
              </ion-col>
              <ion-col size="6" style="padding-left: 4px;">
                <ion-item fill="outline" class="field">
                  <ion-label position="stacked">City *</ion-label>
                  <ion-input [(ngModel)]="city"></ion-input>
                </ion-item>
              </ion-col>
            </ion-row>
          </ion-grid>
          <ion-item fill="outline" class="field">
            <ion-label position="stacked">ZIP Code *</ion-label>
            <ion-input [(ngModel)]="zip"></ion-input>
          </ion-item>
          <ion-item fill="outline" class="field">
            <ion-label position="stacked">Order / Delivery Notes</ion-label>
            <ion-textarea [(ngModel)]="notes" rows="2"></ion-textarea>
          </ion-item>

          <h3 class="sec-title">3. Shipping Method</h3>
          <ion-radio-group [(ngModel)]="shippingMethod">
            <ion-item>
              <ion-label>Standard Delivery (₱80)</ion-label>
              <ion-radio slot="start" value="standard"></ion-radio>
            </ion-item>
            <ion-item>
              <ion-label>Express Delivery (₱150)</ion-label>
              <ion-radio slot="start" value="express"></ion-radio>
            </ion-item>
            <ion-item>
              <ion-label>Studio Pickup (Free)</ion-label>
              <ion-radio slot="start" value="pickup"></ion-radio>
            </ion-item>
          </ion-radio-group>

          <h3 class="sec-title">4. Payment Method</h3>
          <ion-radio-group [(ngModel)]="paymentMethod">
            <ion-item><ion-label>GCash</ion-label><ion-radio slot="start" value="gcash"></ion-radio></ion-item>
            <ion-item><ion-label>Maya</ion-label><ion-radio slot="start" value="maya"></ion-radio></ion-item>
            <ion-item><ion-label>Bank Transfer</ion-label><ion-radio slot="start" value="bank"></ion-radio></ion-item>
            <ion-item><ion-label>Cash on Delivery (COD)</ion-label><ion-radio slot="start" value="cod"></ion-radio></ion-item>
          </ion-radio-group>

          <div *ngIf="paymentMethod !== 'cod'" class="upload-box">
            <label style="font-weight: 700; display: block; margin-bottom: 8px;">
              Proof of Payment (Optional)
            </label>
            <input type="file" accept="image/*" (change)="onFileSelected($event)" />
            <p *ngIf="proofFileName" style="font-size: 0.85rem; color: #2e7d32; margin: 6px 0 0;">
              Attached: {{ proofFileName }}
            </p>
          </div>

          <!-- Order Summary -->
          <ion-card class="sum-card">
            <ion-card-content>
              <div class="sum-line"><span>Items ({{ items.length }})</span><span>{{ api.formatPrice(subtotal) }}</span></div>
              <div class="sum-line"><span>Shipping</span><span>{{ api.formatPrice(shippingCost) }}</span></div>
              <div class="sum-line total"><span>Total</span><span>{{ api.formatPrice(subtotal + shippingCost) }}</span></div>
            </ion-card-content>
          </ion-card>

          <ion-button
            expand="block"
            shape="round"
            color="primary"
            [disabled]="submitting || items.length === 0"
            (click)="placeOrder()"
            style="height: 48px; font-weight: 700;"
          >
            {{ submitting ? 'Placing Order...' : 'Place Order' }}
          </ion-button>
        </ng-container>
      </div>
    </ion-content>
  `,
  styles: [`
    .sec-title { font-weight: 800; color: #1c0533; margin: 18px 0 10px; font-size: 1.05rem; }
    .field { margin-bottom: 10px; --border-radius: 12px; }
    .upload-box {
      margin: 12px 0;
      padding: 14px;
      background: #fdf3f4;
      border: 1px dashed #c2a4dd;
      border-radius: 14px;
    }
    .sum-card {
      margin: 18px 0;
      border-radius: 16px;
      background: #fdf3f4;
      box-shadow: none;
      border: 1px solid rgba(194, 164, 221, 0.35);
    }
    .sum-line { display: flex; justify-content: space-between; margin-bottom: 6px; }
    .sum-line.total { font-size: 1.2rem; font-weight: 800; color: #e07c54; border-top: 1px solid #e5d8eb; padding-top: 8px; margin-top: 8px; }
    .confirm-card { border-radius: 20px; padding: 16px; margin-top: 20px; }
    .ref-pill {
      display: inline-block;
      margin-top: 8px;
      padding: 8px 18px;
      border-radius: 999px;
      background: #fdf3f4;
      border: 1px solid #e07c54;
      color: #e07c54;
      font-weight: 800;
      font-size: 1.1rem;
    }
  `],
})
export class CheckoutPage implements OnInit {
  items: CartItem[] = [];
  firstName = '';
  lastName = '';
  email = '';
  phone = '';
  address = '';
  baranggay = '';
  city = '';
  zip = '';
  notes = '';
  shippingMethod: 'standard' | 'express' | 'pickup' = 'standard';
  paymentMethod: 'gcash' | 'maya' | 'cod' | 'bank' = 'gcash';
  proofFile: string | null = null;
  proofFileName: string | null = null;
  submitting = false;
  confirmedRef = '';

  constructor(
    private cart: CartService,
    private auth: AuthService,
    private orderService: OrderService,
    public api: ApiService,
    private ui: UiService
  ) {}

  ngOnInit(): void {
    this.items = this.cart.snapshot;
    const u = this.auth.currentUser;
    if (u) {
      this.email = u.email;
      const parts = u.name.split(' ');
      this.firstName = parts[0] || '';
      this.lastName = parts.slice(1).join(' ');
    }
  }

  get subtotal(): number {
    return this.items.reduce((s, i) => s + i.price * i.qty, 0);
  }

  get shippingCost(): number {
    if (this.shippingMethod === 'express') return 150;
    if (this.shippingMethod === 'pickup') return 0;
    return 80;
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.proofFileName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      this.proofFile = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async placeOrder(): Promise<void> {
    if (!this.firstName.trim() || !this.email.trim() || !this.address.trim() || !this.city.trim()) {
      await this.ui.showToast('Please fill in all required contact and shipping fields.', 'warning');
      return;
    }

    this.submitting = true;
    try {
      const res = await this.orderService.createOrder({
        userId: this.auth.currentUser?.id || null,
        contact: {
          firstName: this.firstName.trim(),
          lastName: this.lastName.trim(),
          email: this.email.trim(),
          phone: this.phone.trim(),
        },
        shipping: {
          address: this.address.trim(),
          baranggay: this.baranggay.trim(),
          city: this.city.trim(),
          zip: this.zip.trim(),
          notes: this.notes.trim(),
          method: this.shippingMethod,
        },
        payment: {
          method: this.paymentMethod,
          proofFile: this.proofFile,
          proofFileName: this.proofFileName,
        },
        totals: {
          subtotal: this.subtotal,
          shipping: this.shippingCost,
          tax: 0,
          total: this.subtotal + this.shippingCost,
        },
        items: this.items.map((i) => ({
          id: i.productId,
          name: i.name,
          price: i.price,
          qty: i.qty,
          category: i.category,
          customColor: i.customColor,
          customNotes: i.customNotes,
        })),
      });

      this.confirmedRef = res.orderRef;
      await this.cart.clearCart();
      await this.ui.showToast('Order placed successfully!', 'success');
    } catch (err: any) {
      await this.ui.showToast(err?.error?.error || 'Failed to place order.', 'danger');
    } finally {
      this.submitting = false;
    }
  }
}
