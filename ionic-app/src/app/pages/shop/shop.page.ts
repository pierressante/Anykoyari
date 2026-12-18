import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Product } from '../../models/anykoyari.models';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { UiService } from '../../services/ui.service';
import { ProductCardComponent } from '../../components/product-card/product-card.component';

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, ProductCardComponent],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-title class="ak-heading" style="color: #e07c54;">Shop</ion-title>
      </ion-toolbar>
      <ion-toolbar class="ak-toolbar">
        <ion-searchbar
          [(ngModel)]="searchQuery"
          (ionInput)="applyFilters()"
          placeholder="Search clay, crochet, gifts..."
          animated="true"
        ></ion-searchbar>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div class="filter-bar">
        <div class="chips">
          <ion-chip
            [color]="selectedCategory === 'all' ? 'primary' : 'medium'"
            [outline]="selectedCategory !== 'all'"
            (click)="setCategory('all')"
          >
            All
          </ion-chip>
          <ion-chip
            [color]="selectedCategory === 'clay' ? 'secondary' : 'medium'"
            [outline]="selectedCategory !== 'clay'"
            (click)="setCategory('clay')"
          >
            Air Dry Clay
          </ion-chip>
          <ion-chip
            [color]="selectedCategory === 'crochet' ? 'tertiary' : 'medium'"
            [outline]="selectedCategory !== 'crochet'"
            (click)="setCategory('crochet')"
          >
            Crochet
          </ion-chip>
        </div>

        <ion-select
          [(ngModel)]="sortBy"
          (ionChange)="applyFilters()"
          interface="popover"
          aria-label="Sort products"
          style="max-width: 150px; font-size: 0.85rem;"
        >
          <ion-select-option value="newest">Newest</ion-select-option>
          <ion-select-option value="price-asc">Price: Low–High</ion-select-option>
          <ion-select-option value="price-desc">Price: High–Low</ion-select-option>
        </ion-select>
      </div>

      <div *ngIf="loading" class="ion-text-center ion-padding">
        <ion-spinner color="primary"></ion-spinner>
      </div>

      <div *ngIf="!loading && filtered.length === 0" class="empty-state">
        <ion-icon name="storefront-outline" style="font-size: 48px; color: #c2a4dd;"></ion-icon>
        <h3>No products found</h3>
        <p>Try clearing your search or choosing another category.</p>
      </div>

      <ion-grid *ngIf="!loading && filtered.length > 0" style="max-width: 1100px; margin: 0 auto;">
        <ion-row>
          <ion-col size="6" sizeMd="4" sizeLg="3" *ngFor="let p of filtered" style="padding: 6px;">
            <app-product-card
              [product]="p"
              [qty]="cart.getQty(p.id)"
              (add)="handleAdd($event)"
              (delta)="handleDelta(p.id, $event)"
            ></app-product-card>
          </ion-col>
        </ion-row>
      </ion-grid>
    </ion-content>
  `,
  styles: [`
    .filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px 4px;
      gap: 8px;
      flex-wrap: wrap;
      max-width: 1100px;
      margin: 0 auto;
    }
    .chips {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
    .empty-state {
      text-align: center;
      padding: 48px 24px;
      color: #666;
    }
  `],
})
export class ShopPage implements OnInit {
  allProducts: Product[] = [];
  filtered: Product[] = [];
  selectedCategory: 'all' | 'clay' | 'crochet' = 'all';
  searchQuery = '';
  sortBy: 'newest' | 'price-asc' | 'price-desc' = 'newest';
  loading = true;

  constructor(
    private productService: ProductService,
    public cart: CartService,
    private auth: AuthService,
    private ui: UiService,
    private route: ActivatedRoute
  ) {}

  async ngOnInit(): Promise<void> {
    this.route.queryParams.subscribe((params) => {
      if (params['category'] === 'clay' || params['category'] === 'crochet') {
        this.selectedCategory = params['category'];
        this.applyFilters();
      }
    });
    await this.loadProducts();
  }

  async loadProducts(): Promise<void> {
    this.loading = true;
    try {
      this.allProducts = await this.productService.loadProducts();
      this.applyFilters();
    } catch {
      this.ui.showToast('Failed to load products.', 'warning');
    } finally {
      this.loading = false;
    }
  }

  async refresh(event: any): Promise<void> {
    await this.loadProducts();
    event.target.complete();
  }

  setCategory(cat: 'all' | 'clay' | 'crochet'): void {
    this.selectedCategory = cat;
    this.applyFilters();
  }

  applyFilters(): void {
    const q = this.searchQuery.trim().toLowerCase();
    let list = this.allProducts.filter((p) => {
      if (this.selectedCategory !== 'all' && p.category !== this.selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });

    if (this.sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (this.sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    this.filtered = list;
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
