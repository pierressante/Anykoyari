import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom, map } from 'rxjs';
import { CartItem } from '../models/anykoyari.models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CartService {
  private itemsSubject = new BehaviorSubject<CartItem[]>([]);
  readonly items$ = this.itemsSubject.asObservable();

  readonly totalItems$ = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.qty, 0))
  );

  readonly subtotal$ = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.price * item.qty, 0))
  );

  constructor(private api: ApiService, private auth: AuthService) {
    this.auth.user$.subscribe((user) => {
      if (user) {
        this.loadCart();
      } else {
        this.itemsSubject.next([]);
      }
    });
  }

  get snapshot(): CartItem[] {
    return this.itemsSubject.value;
  }

  getQty(productId: string): number {
    return this.itemsSubject.value.find((i) => i.productId === String(productId))?.qty ?? 0;
  }

  async loadCart(): Promise<CartItem[]> {
    const user = this.auth.currentUser;
    if (!user) {
      this.itemsSubject.next([]);
      return [];
    }
    try {
      const items = await firstValueFrom(
        this.api.get<CartItem[]>(`/cart/${encodeURIComponent(user.email)}`)
      );
      this.itemsSubject.next(items);
      return items;
    } catch {
      return this.itemsSubject.value;
    }
  }

  async addToCart(
    productId: string,
    qty = 1,
    customColor?: string | null,
    customNotes?: string | null
  ): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new Error('AUTH_REQUIRED');

    await firstValueFrom(
      this.api.post(`/cart/${encodeURIComponent(user.email)}/add`, {
        productId: Number(productId),
        qty,
        customColor: customColor || undefined,
        customNotes: customNotes || undefined,
      })
    );
    await this.loadCart();
  }

  async updateQty(productId: string, qty: number): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) return;
    if (qty <= 0) {
      await this.removeItem(productId);
      return;
    }
    await firstValueFrom(
      this.api.put(`/cart/${encodeURIComponent(user.email)}/item/${productId}`, { qty })
    );
    await this.loadCart();
  }

  async removeItem(productId: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) return;
    await firstValueFrom(
      this.api.delete(`/cart/${encodeURIComponent(user.email)}/item/${productId}`)
    );
    await this.loadCart();
  }

  async clearCart(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) return;
    await firstValueFrom(this.api.delete(`/cart/${encodeURIComponent(user.email)}`));
    this.itemsSubject.next([]);
  }
}
