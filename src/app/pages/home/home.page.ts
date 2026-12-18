import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Product } from '../../models/anykoyari.models';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { UiService } from '../../services/ui.service';
import { ProductCardComponent } from '../../components/product-card/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, IonicModule, ProductCardComponent],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-title>
          <img src="assets/images/logo.png" alt="Anykoyari" style="height: 32px; vertical-align: middle;" />
        </ion-title>
        <ion-buttons slot="end">
          <ion-button routerLink="/our-story" size="small">Story</ion-button>
          <ion-button routerLink="/faq" size="small">FAQ</ion-button>
          <ion-button routerLink="/contact" size="small">Contact</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <!-- Hero Section -->
      <section class="hero">
        <span class="ak-pill-badge">
          <ion-icon name="sparkles-outline" color="primary"></ion-icon>
          Small-batch &amp; made to order
        </span>
        <h1 class="ak-heading hero-title">
          Handcrafted Treasures<br /><em>Made with Love</em>
        </h1>
        <p class="hero-subtitle">
          Discover unique air dry clay figurines and crocheted creations that add warmth and personality to your space.
        </p>
        <div class="hero-actions">
          <ion-button routerLink="/tabs/shop" shape="round" color="primary">
            Shop Now
            <ion-icon slot="end" name="arrow-forward-outline"></ion-icon>
          </ion-button>
          <ion-button routerLink="/contact" shape="round" fill="outline" color="primary">
            Contact Us
          </ion-button>
        </div>
      </section>

      <!-- Featured Products -->
      <section class="section">
        <div class="section-head">
          <h2>Featured Products</h2>
          <a routerLink="/tabs/shop">View All →</a>
        </div>

        <div *ngIf="loading" class="ion-text-center ion-padding">
          <ion-spinner color="primary"></ion-spinner>
        </div>

        <ion-grid class="ion-no-padding" *ngIf="!loading">
          <ion-row>
            <ion-col size="6" sizeMd="4" sizeLg="3" *ngFor="let p of featured" class="ion-padding-bottom" style="padding: 6px;">
              <app-product-card
                [product]="p"
                [qty]="cart.getQty(p.id)"
                (add)="handleAdd($event)"
                (delta)="handleDelta(p.id, $event)"
              ></app-product-card>
            </ion-col>
          </ion-row>
        </ion-grid>
      </section>

      <!-- Categories -->
      <section class="section">
        <div class="section-head">
          <h2>Shop by Category</h2>
        </div>
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="12" sizeMd="6" style="padding: 6px;">
              <div class="cat-card purple" [routerLink]="['/tabs/shop']" [queryParams]="{ category: 'clay' }">
                <img src="assets/images/airdryclay.jpg" alt="Air Dry Clay Figurines" />
                <div class="cat-overlay">
                  <h3>Air Dry Clay Figurines</h3>
                  <p>Adorable sculptures and decorative pieces</p>
                  <span>Explore Collection →</span>
                </div>
              </div>
            </ion-col>
            <ion-col size="12" sizeMd="6" style="padding: 6px;">
              <div class="cat-card pink" [routerLink]="['/tabs/shop']" [queryParams]="{ category: 'crochet' }">
                <img src="assets/images/crochetcreations.jpg" alt="Crochet Creations" />
                <div class="cat-overlay">
                  <h3>Crochet Creations</h3>
                  <p>Cozy blankets, plushies, and accessories</p>
                  <span>Explore Collection →</span>
                </div>
              </div>
            </ion-col>
          </ion-row>
        </ion-grid>
      </section>

      <!-- Testimonials -->
      <section class="section" style="padding-bottom: 32px;">
        <div class="section-head">
          <h2>What Customers Say</h2>
        </div>
        <ion-card class="testimonial-card">
          <ion-card-content>
            <div class="stars">
              <ion-icon name="star" *ngFor="let s of [1,2,3,4,5]"></ion-icon>
            </div>
            <p>"The clay figurines are absolutely adorable! The quality is outstanding and they make perfect gifts. I've already ordered more!"</p>
            <strong>NJ Rodrigo — Verified Buyer</strong>
          </ion-card-content>
        </ion-card>
      </section>
    </ion-content>
  `,
  styles: [`
    .hero {
      padding: 28px 20px 24px;
      background: linear-gradient(135deg, #fdf3f4 0%, #fffbf7 60%, #f6f08933 100%);
      text-align: center;
      border-bottom: 1px solid rgba(194, 164, 221, 0.25);
    }
    .hero-title {
      font-size: 2rem;
      line-height: 1.15;
      color: #fda9b6;
      text-shadow: 2px 2px 0 #1c0533;
      margin: 14px 0 10px;
    }
    .hero-title em {
      color: #e07c54;
      font-style: normal;
    }
    .hero-subtitle {
      color: #555;
      max-width: 520px;
      margin: 0 auto 18px;
      font-size: 0.95rem;
    }
    .hero-actions {
      display: flex;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .section {
      padding: 20px 14px 8px;
      max-width: 1100px;
      margin: 0 auto;
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      padding: 0 4px;
    }
    .section-head h2 {
      font-size: 1.25rem;
      font-weight: 800;
      color: #1c0533;
      margin: 0;
    }
    .section-head a {
      color: #e07c54;
      font-weight: 700;
      text-decoration: none;
      font-size: 0.9rem;
    }
    .cat-card {
      position: relative;
      height: 170px;
      border-radius: 18px;
      overflow: hidden;
      cursor: pointer;
    }
    .cat-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cat-overlay {
      position: absolute;
      inset: 0;
      padding: 18px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      background: linear-gradient(to top, rgba(28, 5, 51, 0.78), rgba(28, 5, 51, 0.15));
      color: #fff;
    }
    .cat-overlay h3 { margin: 0 0 4px; font-weight: 800; font-size: 1.15rem; color: #fff; }
    .cat-overlay p { margin: 0 0 6px; font-size: 0.85rem; opacity: 0.9; }
    .cat-overlay span { font-size: 0.82rem; font-weight: 700; color: #f6f089; }
    .testimonial-card {
      border-radius: 18px;
      background: #fdf3f4;
      border: 1px solid rgba(194, 164, 221, 0.35);
      box-shadow: none;
      margin: 4px;
    }
    .stars { color: #f5b400; margin-bottom: 8px; display: flex; gap: 4px; }
  `],
})
export class HomePage implements OnInit {
  featured: Product[] = [];
  loading = true;

  constructor(
    private productService: ProductService,
    public cart: CartService,
    private auth: AuthService,
    private ui: UiService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading = true;
    try {
      const all = await this.productService.loadProducts();
      this.featured = all.slice(0, 6);
    } catch {
      this.ui.showToast('Could not connect to SQL backend.', 'warning');
    } finally {
      this.loading = false;
    }
  }

  async refresh(event: any): Promise<void> {
    await this.loadData();
    event.target.complete();
  }

  async handleAdd(product: Product): Promise<void> {
    if (!this.auth.isLoggedIn) {
      const ok = await this.ui.promptLogin();
      if (!ok) return;
    }
    await this.cart.addToCart(product.id, 1);
    await this.ui.showToast(`${product.name} added to cart!`, 'success');
  }

  async handleDelta(productId: string, delta: number): Promise<void> {
    const nextQty = this.cart.getQty(productId) + delta;
    await this.cart.updateQty(productId, nextQty);
  }
}
