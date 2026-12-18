export interface User {
  id: number;
  name: string;
  email: string;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  desc: string;
  price: number;
  category: 'clay' | 'crochet';
  image: string;
  inStock: boolean;
  customizable: boolean;
  tags: string[];
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  qty: number;
  name: string;
  price: number;
  image: string;
  category: 'clay' | 'crochet';
  desc: string;
  inStock: boolean;
  customColor?: string | null;
  customNotes?: string | null;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  productPrice: number;
  quantity: number;
  totalPrice: number;
  category: 'clay' | 'crochet';
  customColor?: string | null;
  customNotes?: string | null;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: number;
  userId: number | null;
  orderRef: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  baranggay: string;
  zipCode: string;
  notes?: string;
  shippingMethod: 'standard' | 'express' | 'pickup';
  paymentMethod: 'gcash' | 'maya' | 'cod' | 'bank';
  proofOfPayment?: string | null;
  orderStatus: OrderStatus;
  subtotal: number;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt?: string;
}
