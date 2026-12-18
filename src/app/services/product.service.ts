import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { Product } from '../models/anykoyari.models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private productsSubject = new BehaviorSubject<Product[]>([]);
  readonly products$ = this.productsSubject.asObservable();

  constructor(private api: ApiService) {}

  get snapshot(): Product[] {
    return this.productsSubject.value;
  }

  async loadProducts(): Promise<Product[]> {
    const products = await firstValueFrom(this.api.get<Product[]>('/products'));
    this.productsSubject.next(products);
    return products;
  }

  async getProduct(id: string): Promise<Product> {
    return firstValueFrom(this.api.get<Product>(`/products/${id}`));
  }

  async createProduct(payload: Partial<Product>): Promise<Product> {
    const created = await firstValueFrom(this.api.post<Product>('/products', payload));
    await this.loadProducts();
    return created;
  }

  async updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
    const updated = await firstValueFrom(this.api.put<Product>(`/products/${id}`, payload));
    await this.loadProducts();
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await firstValueFrom(this.api.delete(`/products/${id}`));
    await this.loadProducts();
  }
}
