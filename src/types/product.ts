export type Channel = 'amazon' | 'shopify' | 'tiktok' | 'shopee';

export type SyncState = 'not_synced' | 'syncing' | 'synced' | 'failed';

export interface Sku {
  id: string;
  skuCode: string;
  attributes: string;
  price: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  category?: string;
  skus: Sku[];
  syncStatus: Record<Channel, SyncState>;
  createdAt: string;
  updatedAt: string;
}

export interface SyncRecord {
  id: string;
  productId: string;
  channel: Channel;
  state: 'success' | 'failed';
  message: string;
  durationMs: number;
  createdAt: string;
}

export const channels: Channel[] = ['amazon', 'shopify', 'tiktok', 'shopee'];
