import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Product } from '../../models/anykoyari.models';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <ion-card class="ak-product-card" (click)="openDetail()">
      <div class="img-wrap">
        <img [src]="api.resolveImageUrl(product.image)" [alt]="product.name" />
        <span class="cat-badge" [class.crochet]="product.category === 'crochet'">
          {{ product.category }}
        </span>
        <span *ngIf="!product.inStock" class="oos-badge">Out of Stock</span>
      </div>

      <ion-card-content>
        <h3 class="prod-name">{{ product.name }}</h3>
        <p class="prod-desc">{{ product.desc }}</p>

        <div class="prod-footer" (click)="$event.stopPropagation()">
          <span class="prod-price">{{ api.formatPrice(product.price) }}</span>

          <ng-container *ngIf="product.inStock; else oosBtn">
            <div *ngIf="qty > 0; else addBtn" class="qty-stepper">
              <ion-button fill="clear" size="small" (click)="delta.emit(-1)">
                <ion-icon slot="icon-only" name="remove-outline"></ion-icon>
              </ion-button>
              <span class="qty-val">{{ qty }}</span>
              <ion-button fill="clear" size="small" (click)="delta.emit(1)">
                <ion-icon slot="icon-only" name="add-outline"></ion-icon>
              </ion-button>
            </div>
            <ng-template #addBtn>
              <ion-button size="small" shape="round" color="primary" (click)="add.emit(product)">
                <ion-icon slot="start" name="bag-handle-outline"></ion-icon>
                Add
              </ion-button>
            </ng-template>
          </ng-container>
          <ng-template #oosBtn>
            <ion-button size="small" shape="round" fill="outline" disabled>Sold Out</ion-button>
          </ng-template>
        </div>
      </ion-card-content>
    </ion-card>
  `,
  styles: [`
    .ak-product-card {
      margin: 0;
      border-radius: 18px;
      box-shadow: 0 6px 20px rgba(28, 5, 51, 0.07);
      border: 1px solid rgba(194, 164, 221, 0.25);
      background: #ffffff;
      overflow: hidden;
      cursor: pointer;
    }
    .img-wrap {
      position: relative;
      height: 170px;
      background: #fdf3f4;
      overflow: hidden;
    }
    .img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cat-badge {
      position: absolute;
      top: 10px;
      left: 10px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      background: rgba(194, 164, 221, 0.92);
      color: #1c0533;
    }
    .cat-badge.crochet {
      background: rgba(253, 169, 182, 0.92);
    }
    .oos-badge {
      position: absolute;
      bottom: 10px;
      right: 10px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      background: rgba(28, 5, 51, 0.78);
      color: #fff;
    }
    .prod-name {
      font-size: 1rem;
      font-weight: 700;
      color: #1c0533;
      margin: 0 0 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .prod-desc {
      font-size: 0.82rem;
      color: #666;
      margin: 0 0 12px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      min-height: 2.4em;
    }
    .prod-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .prod-price {
      font-size: 1.05rem;
      font-weight: 800;
      color: #e07c54;
    }
    .qty-stepper {
      display: inline-flex;
      align-items: center;
      background: #fdf3f4;
      border-radius: 999px;
      border: 1px solid rgba(224, 124, 84, 0.35);
    }
    .qty-val {
      font-weight: 700;
      font-size: 0.9rem;
      min-width: 20px;
      text-align: center;
      color: #1c0533;
    }
  `],
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Input() qty = 0;
  @Output() add = new EventEmitter<Product>();
  @Output() delta = new EventEmitter<number>();

  constructor(public api: ApiService, private router: Router) {}

  openDetail(): void {
    this.router.navigate(['/product', this.product.id]);
  }
}
