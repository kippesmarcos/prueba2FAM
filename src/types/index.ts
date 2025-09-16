export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Sale {
  id: string;
  items: CartItem[];
  totalAmount: number;
  amountPaid: number;
  change: number;
  timestamp: string;
}

export interface DailySummary {
  date: string;
  totalSales: number;
  totalRevenue: number;
  salesCount: number;
  itemsSold: number;
  averageSale: number;
}