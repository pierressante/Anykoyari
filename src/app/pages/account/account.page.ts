import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Order, User } from '../../models/anykoyari.models';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { ApiService } from '../../services/api.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-title class="ak-heading" style="color: #e07c54;">Account</ion-title>
        <ion-buttons slot="end" *ngIf="user">
          <ion-button color="danger" (click)="logout()">
            <ion-icon slot="icon-only" name="log-out-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 720px; margin: 0 auto;">
        <!-- Logged In Profile -->
        <ion-card *ngIf="user; else signInCard" class="ak-card">
          <ion-card-header>
            <ion-card-subtitle>{{ user.email }}</ion-card-subtitle>
            <ion-card-title>{{ user.name }}</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div style="display: flex; gap: 8px; align-items: center;">
              <ion-input
                fill="outline"
                [(ngModel)]="editName"
                placeholder="Update display name"
                style="--border-radius: 12px;"
              ></ion-input>
              <ion-button shape="round" color="primary" (click)="saveProfile()" [disabled]="savingProfile">
                Save
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <ng-template #signInCard>
          <ion-card class="ak-card ion-text-center">
            <ion-card-content>
              <ion-icon name="person-outline" style="font-size: 44px; color: #c2a4dd;"></ion-icon>
              <h2 style="margin: 8px 0 4px; font-weight: 800;">Welcome to Anykoyari</h2>
              <p style="color: #666; margin-bottom: 14px;">Sign in to manage your cart and view your orders.</p>
              <ion-button shape="round" color="primary" (click)="ui.promptLogin()">Sign In / Join</ion-button>
            </ion-card-content>
          </ion-card>
        </ng-template>

        <!-- My Orders -->
        <div *ngIf="user" style="margin-top: 20px;">
          <h3 class="section-label">My Orders</h3>
          <div *ngIf="loadingOrders" class="ion-text-center ion-padding">
            <ion-spinner color="primary"></ion-spinner>
          </div>
          <p *ngIf="!loadingOrders && orders.length === 0" style="color: #666;">
            You haven't placed any orders yet.
          </p>
          <ion-card *ngFor="let o of orders" class="ak-card">
            <ion-card-header>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <ion-card-title style="font-size: 1rem;">{{ o.orderRef }}</ion-card-title>
                <ion-badge [color]="statusColor(o.orderStatus)">{{ o.orderStatus | uppercase }}</ion-badge>
              </div>
              <ion-card-subtitle>{{ o.createdAt | date:'medium' }}</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <div *ngFor="let item of o.items" style="display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 4px;">
                <span>{{ item.quantity }}× {{ item.productName }}</span>
                <span>{{ api.formatPrice(item.totalPrice) }}</span>
              </div>
              <div style="border-top: 1px solid #eee; margin-top: 8px; padding-top: 8px; display: flex; justify-content: space-between; font-weight: 800;">
                <span>Total ({{ o.paymentMethod | uppercase }})</span>
                <span style="color: #e07c54;">{{ api.formatPrice(o.totalAmount) }}</span>
              </div>
            </ion-card-content>
          </ion-card>
        </div>

        <!-- Guest Order Tracker -->
        <div style="margin-top: 20px;">
          <h3 class="section-label">Track an Order</h3>
          <ion-card class="ak-card">
            <ion-card-content>
              <ion-item fill="outline" style="margin-bottom: 10px; --border-radius: 12px;">
                <ion-label position="stacked">Order Reference</ion-label>
                <ion-input [(ngModel)]="trackRef" placeholder="AKJ-2026..."></ion-input>
              </ion-item>
              <ion-item fill="outline" style="margin-bottom: 12px; --border-radius: 12px;">
                <ion-label position="stacked">Order Email</ion-label>
                <ion-input type="email" [(ngModel)]="trackEmail" placeholder="you@example.com"></ion-input>
              </ion-item>
              <ion-button expand="block" shape="round" fill="outline" color="primary" (click)="trackOrder()">
                <ion-icon slot="start" name="search-outline"></ion-icon>
                Track Order
              </ion-button>

              <div *ngIf="trackedOrder" style="margin-top: 14px; padding: 12px; background: #fdf3f4; border-radius: 12px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <strong>{{ trackedOrder.orderRef }}</strong>
                  <ion-badge [color]="statusColor(trackedOrder.orderStatus)">{{ trackedOrder.orderStatus | uppercase }}</ion-badge>
                </div>
                <p style="margin: 6px 0 0; font-size: 0.88rem;">
                  Total: {{ api.formatPrice(trackedOrder.totalAmount) }} · {{ trackedOrder.shippingMethod }}
                </p>
              </div>
            </ion-card-content>
          </ion-card>
        </div>

        <!-- Quick Links -->
        <ion-list inset="true" style="margin-top: 20px; border-radius: 16px;">
          <ion-item button routerLink="/our-story">
            <ion-icon slot="start" name="book-outline" color="primary"></ion-icon>
            <ion-label>Our Story</ion-label>
          </ion-item>
          <ion-item button routerLink="/faq">
            <ion-icon slot="start" name="help-circle-outline" color="secondary"></ion-icon>
            <ion-label>FAQ</ion-label>
          </ion-item>
          <ion-item button routerLink="/contact">
            <ion-icon slot="start" name="mail-outline" color="tertiary"></ion-icon>
            <ion-label>Contact Us</ion-label>
          </ion-item>
          <ion-item button routerLink="/admin">
            <ion-icon slot="start" name="shield-checkmark-outline" color="medium"></ion-icon>
            <ion-label>Admin Dashboard</ion-label>
          </ion-item>
        </ion-list>
      </div>
    </ion-content>
  `,
  styles: [`
    .ak-card { border-radius: 16px; margin: 0 0 12px; box-shadow: 0 4px 16px rgba(28, 5, 51, 0.06); }
    .section-label { font-weight: 800; color: #1c0533; margin: 0 4px 10px; font-size: 1.05rem; }
  `],
})
export class AccountPage implements OnInit {
  user: User | null = null;
  editName = '';
  savingProfile = false;
  orders: Order[] = [];
  loadingOrders = false;

  trackRef = '';
  trackEmail = '';
  trackedOrder: Order | null = null;

  constructor(
    private auth: AuthService,
    private orderService: OrderService,
    public api: ApiService,
    public ui: UiService
  ) {}

  ngOnInit(): void {
    this.auth.user$.subscribe((u) => {
      this.user = u;
      this.editName = u?.name || '';
      if (u) {
        this.loadOrders(u);
      } else {
        this.orders = [];
      }
    });
  }

  async loadOrders(user: User): Promise<void> {
    this.loadingOrders = true;
    try {
      const byId = await this.orderService.getOrders({ userId: user.id });
      this.orders = byId.length > 0 ? byId : await this.orderService.getOrders({ email: user.email });
    } catch {
      this.orders = [];
    } finally {
      this.loadingOrders = false;
    }
  }

  async saveProfile(): Promise<void> {
    if (!this.user || !this.editName.trim()) return;
    this.savingProfile = true;
    try {
      await this.auth.updateProfile(this.user.id, this.editName.trim());
      await this.ui.showToast('Profile updated!', 'success');
    } catch {
      await this.ui.showToast('Failed to update profile.', 'danger');
    } finally {
      this.savingProfile = false;
    }
  }

  async trackOrder(): Promise<void> {
    if (!this.trackRef.trim() || !this.trackEmail.trim()) {
      await this.ui.showToast('Enter both Order Reference and Email.', 'warning');
      return;
    }
    try {
      const res = await this.orderService.getOrders({
        email: this.trackEmail.trim(),
        orderRef: this.trackRef.trim(),
      });
      this.trackedOrder = res[0] || null;
      if (!this.trackedOrder) {
        await this.ui.showToast('No matching order found.', 'warning');
      }
    } catch {
      await this.ui.showToast('Could not look up order.', 'danger');
    }
  }

  logout(): void {
    this.auth.logout();
    this.ui.showToast('Signed out.');
  }

  statusColor(status: string): string {
    switch (status) {
      case 'confirmed': return 'primary';
      case 'shipped': return 'secondary';
      case 'delivered': return 'success';
      case 'cancelled': return 'danger';
      default: return 'warning';
    }
  }
}
