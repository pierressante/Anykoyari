import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Product } from '../../models/anykoyari.models';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/shop"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ product?.name || 'Product Details' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div *ngIf="loading" class="ion-text-center ion-padding">
        <ion-spinner color="primary"></ion-spinner>
      </div>

      <div *ngIf="!loading && product" class="detail-wrap">
        <div class="hero-img">
          <img [src]="api.resolveImageUrl(product.image)" [alt]="product.name" />
        </div>

        <div class="detail-body">
          <div class="badges">
            <ion-chip color="secondary">{{ product.category | uppercase }}</ion-chip>
            <ion-chip *ngIf="product.customizable" color="tertiary">Customizable</ion-chip>
            <ion-chip [color]="product.inStock ? 'success' : 'danger'">
              {{ product.inStock ? 'In Stock' : 'Out of Stock' }}
            </ion-chip>
          </div>

          <h1 class="prod-title">{{ product.name }}</h1>
          <div class="prod-price">{{ api.formatPrice(product.price) }}</div>
          <p class="prod-desc">{{ product.desc }}</p>

          <div *ngIf="product.tags?.length" class="tags-row">
            <ion-badge *ngFor="let t of product.tags" color="light" style="color: #1c0533; margin-right: 6px;">
              #{{ t }}
            </ion-badge>
          </div>

          <!-- Customization -->
          <div *ngIf="product.customizable" class="custom-box">
            <h3><ion-icon name="color-palette-outline"></ion-icon> Customize Your Piece</h3>
            <div class="color-swatches">
              <button
                *ngFor="let c of palette"
                type="button"
                class="swatch"
                [style.background]="c.hex"
                [class.active]="customColor === c.name"
                (click)="customColor = c.name"
                [title]="c.name"
              ></button>
            </div>
            <p *ngIf="customColor" style="font-size: 0.85rem; margin: 4px 0 10px;">
              Selected color: <strong>{{ customColor }}</strong>
            </p>
            <ion-item fill="outline" style="--border-radius: 12px;">
              <ion-label position="stacked">Custom Notes / Requests</ion-label>
              <ion-textarea
                [(ngModel)]="customNotes"
                rows="3"
                placeholder="Name, ribbon color, special pose, etc."
              ></ion-textarea>
            </ion-item>
          </div>

          <!-- Quantity + Add -->
          <div class="action-bar" *ngIf="product.inStock">
            <div class="qty-box">
              <ion-button fill="clear" (click)="qty = qty > 1 ? qty - 1 : 1">
                <ion-icon slot="icon-only" name="remove-outline"></ion-icon>
              </ion-button>
              <span>{{ qty }}</span>
              <ion-button fill="clear" (click)="qty = qty + 1">
                <ion-icon slot="icon-only" name="add-outline"></ion-icon>
              </ion-button>
            </div>

            <ion-button
              expand="block"
              shape="round"
              color="primary"
              style="flex: 1; height: 46px; font-weight: 700;"
              (click)="addToCart()"
            >
              <ion-icon slot="start" name="bag-handle-outline"></ion-icon>
              Add to Cart · {{ api.formatPrice(product.price * qty) }}
            </ion-button>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .detail-wrap { max-width: 760px; margin: 0 auto; padding-bottom: 32px; }
    .hero-img { height: 320px; background: #fdf3f4; overflow: hidden; }
    .hero-img img { width: 100%; height: 100%; object-fit: cover; }
    .detail-body { padding: 18px; }
    .badges { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 8px; }
    .prod-title { margin: 0 0 6px; font-size: 1.6rem; font-weight: 800; color: #1c0533; }
    .prod-price { font-size: 1.4rem; font-weight: 800; color: #e07c54; margin-bottom: 12px; }
    .prod-desc { color: #444; line-height: 1.6; margin-bottom: 16px; }
    .tags-row { margin-bottom: 18px; }
    .custom-box {
      background: #fdf3f4;
      border: 1px solid rgba(194, 164, 221, 0.35);
      border-radius: 16px;
      padding: 14px;
      margin-bottom: 18px;
    }
    .custom-box h3 {
      margin: 0 0 10px;
      font-size: 1rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .color-swatches { display: flex; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
    .swatch {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 2px solid #fff;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.2);
      cursor: pointer;
    }
    .swatch.active { box-shadow: 0 0 0 3px #e07c54; }
    .action-bar { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
    .qty-box {
      display: flex;
      align-items: center;
      background: #fdf3f4;
      border-radius: 999px;
      border: 1px solid rgba(224, 124, 84, 0.35);
    }
    .qty-box span { font-weight: 700; min-width: 24px; text-align: center; }
  `],
})
export class ProductPage implements OnInit {
  product: Product | null = null;
  loading = true;
  qty = 1;
  customColor = '';
  customNotes = '';

  palette = [
    { name: 'Blush Pink', hex: '#FDA9B6' },
    { name: 'Lavender', hex: '#C2A4DD' },
    { name: 'Butter Yellow', hex: '#F6F089' },
    { name: 'Terracotta', hex: '#E07C54' },
    { name: 'Cream White', hex: '#FFFBF7' },
    { name: 'Sage Green', hex: '#A8C69F' },
  ];

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cart: CartService,
    private auth: AuthService,
    public api: ApiService,
    private ui: UiService
  ) {}

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading = false;
      return;
    }
    try {
      this.product = await this.productService.getProduct(id);
    } catch {
      this.ui.showToast('Product not found.', 'warning');
    } finally {
      this.loading = false;
    }
  }

  async addToCart(): Promise<void> {
    if (!this.product) return;
    if (!this.auth.isLoggedIn) {
      const ok = await this.ui.promptLogin();
      if (!ok) return;
    }
    await this.cart.addToCart(
      this.product.id,
      this.qty,
      this.customColor || null,
      this.customNotes.trim() || null
    );
    await this.ui.showToast(`${this.product.name} added to cart!`, 'success');
  }
}
