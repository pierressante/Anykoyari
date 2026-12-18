import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { Order, OrderStatus, Product } from '../../models/anykoyari.models';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { ApiService } from '../../services/api.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/account"></ion-back-button>
        </ion-buttons>
        <ion-title class="ak-heading" style="color: #e07c54;">Admin</ion-title>
      </ion-toolbar>
      <ion-toolbar class="ak-toolbar">
        <ion-segment [(ngModel)]="tab">
          <ion-segment-button value="orders"><ion-label>Orders ({{ orders.length }})</ion-label></ion-segment-button>
          <ion-segment-button value="products"><ion-label>Products ({{ products.length }})</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 820px; margin: 0 auto;">
        <!-- Orders Tab -->
        <ng-container *ngIf="tab === 'orders'">
          <ion-card *ngFor="let o of orders" style="border-radius: 16px; margin-bottom: 12px;">
            <ion-card-header>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <ion-card-title style="font-size: 1rem;">{{ o.orderRef }}</ion-card-title>
                <ion-select
                  [value]="o.orderStatus"
                  (ionChange)="changeStatus(o, $any($event.detail.value))"
                  interface="popover"
                >
                  <ion-select-option value="pending">Pending</ion-select-option>
                  <ion-select-option value="confirmed">Confirmed</ion-select-option>
                  <ion-select-option value="shipped">Shipped</ion-select-option>
                  <ion-select-option value="delivered">Delivered</ion-select-option>
                  <ion-select-option value="cancelled">Cancelled</ion-select-option>
                </ion-select>
              </div>
              <ion-card-subtitle>{{ o.firstName }} {{ o.lastName }} · {{ o.email }}</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <strong>Total: {{ api.formatPrice(o.totalAmount) }}</strong> · {{ o.paymentMethod | uppercase }}
            </ion-card-content>
          </ion-card>
        </ng-container>

        <!-- Products Tab -->
        <ng-container *ngIf="tab === 'products'">
          <ion-card style="border-radius: 16px; margin-bottom: 16px; background: #fdf3f4;">
            <ion-card-header>
              <ion-card-title style="font-size: 1rem;">Add Product</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <ion-item fill="outline" style="margin-bottom: 8px; --border-radius: 12px;">
                <ion-label position="stacked">Name</ion-label>
                <ion-input [(ngModel)]="newProd.name"></ion-input>
              </ion-item>
              <ion-item fill="outline" style="margin-bottom: 8px; --border-radius: 12px;">
                <ion-label position="stacked">Description</ion-label>
                <ion-input [(ngModel)]="newProd.desc"></ion-input>
              </ion-item>
              <ion-item fill="outline" style="margin-bottom: 8px; --border-radius: 12px;">
                <ion-label position="stacked">Price (₱)</ion-label>
                <ion-input type="number" [(ngModel)]="newProd.price"></ion-input>
              </ion-item>
              <ion-item fill="outline" style="margin-bottom: 8px; --border-radius: 12px;">
                <ion-label position="stacked">Image filename or URL</ion-label>
                <ion-input [(ngModel)]="newProd.image" placeholder="images/airdryclay.jpg"></ion-input>
              </ion-item>
              <ion-item fill="outline" style="margin-bottom: 12px; --border-radius: 12px;">
                <ion-label>Category</ion-label>
                <ion-select [(ngModel)]="newProd.category">
                  <ion-select-option value="clay">Clay</ion-select-option>
                  <ion-select-option value="crochet">Crochet</ion-select-option>
                </ion-select>
              </ion-item>
              <ion-button expand="block" shape="round" color="primary" (click)="addProduct()">
                Create Product
              </ion-button>
            </ion-card-content>
          </ion-card>

          <ion-list inset="true" style="border-radius: 16px;">
            <ion-item *ngFor="let p of products">
              <ion-thumbnail slot="start">
                <img [src]="api.resolveImageUrl(p.image)" [alt]="p.name" />
              </ion-thumbnail>
              <ion-label>
                <h3>{{ p.name }}</h3>
                <p>{{ api.formatPrice(p.price) }} · {{ p.category }}</p>
              </ion-label>
              <ion-button slot="end" fill="clear" color="danger" (click)="deleteProduct(p.id)">
                <ion-icon slot="icon-only" name="trash-outline"></ion-icon>
              </ion-button>
            </ion-item>
          </ion-list>
        </ng-container>
      </div>
    </ion-content>
  `,
})
export class AdminPage implements OnInit {
  tab: 'orders' | 'products' = 'orders';
  orders: Order[] = [];
  products: Product[] = [];

  newProd = {
    name: '',
    desc: '',
    price: 0,
    category: 'clay' as 'clay' | 'crochet',
    image: 'images/airdryclay.jpg',
  };

  constructor(
    private productService: ProductService,
    private orderService: OrderService,
    public api: ApiService,
    private ui: UiService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadAll();
  }

  async loadAll(): Promise<void> {
    try {
      this.orders = await this.orderService.getOrders();
      this.products = await this.productService.loadProducts();
    } catch {
      this.ui.showToast('Could not load admin data.', 'warning');
    }
  }

  async changeStatus(order: Order, status: OrderStatus): Promise<void> {
    try {
      const updated = await this.orderService.updateOrderStatus(order.id, status);
      order.orderStatus = updated.orderStatus;
      await this.ui.showToast(`Order ${order.orderRef} → ${status}`, 'success');
    } catch {
      await this.ui.showToast('Failed to update status.', 'danger');
    }
  }

  async addProduct(): Promise<void> {
    if (!this.newProd.name || !this.newProd.desc || !this.newProd.price) {
      await this.ui.showToast('Name, description, and price are required.', 'warning');
      return;
    }
    await this.productService.createProduct({ ...this.newProd, inStock: true });
    this.products = this.productService.snapshot;
    this.newProd = { name: '', desc: '', price: 0, category: 'clay', image: 'images/airdryclay.jpg' };
    await this.ui.showToast('Product created!', 'success');
  }

  async deleteProduct(id: string): Promise<void> {
    await this.productService.deleteProduct(id);
    this.products = this.productService.snapshot;
    await this.ui.showToast('Product deleted.');
  }
}
