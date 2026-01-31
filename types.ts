
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface StallInfo {
  name: string;
  isActive: boolean;
  paymentMethod: string;
  phoneNumber: string;
  description?: string;
  logoUrl?: string;
  specialties?: string[];
}

export enum ViewMode {
  BUYER = 'buyer',
  SELLER = 'seller',
  AI = 'ai'
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
}
