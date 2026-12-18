import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Order, OrderStatus } from '../models/anykoyari.models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private api: ApiService) {}

  async createOrder(payload: Record<string, unknown>): Promise<{ success: boolean; orderId: number; orderRef: string; message: string }> {
    return firstValueFrom(this.api.post('/orders', payload));
  }

  async getOrders(filters?: { userId?: number; email?: string; orderRef?: string }): Promise<Order[]> {
    const params: Record<string, string | number> = {};
    if (filters?.userId) params['userId'] = filters.userId;
    if (filters?.email) params['email'] = filters.email;
    if (filters?.orderRef) params['orderRef'] = filters.orderRef;
    return firstValueFrom(this.api.get<Order[]>('/orders', params));
  }

  async getOrder(id: number): Promise<Order> {
    return firstValueFrom(this.api.get<Order>(`/orders/${id}`));
  }

  async updateOrderStatus(id: number, orderStatus: OrderStatus): Promise<Order> {
    return firstValueFrom(this.api.put<Order>(`/orders/${id}`, { orderStatus }));
  }
}
