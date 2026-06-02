import type { Channel, Product, Sku, SyncState } from './product';

export interface ApiResp<T> {
  code: number;
  data: T;
  message: string;
}

export interface ProductQuery {
  page: number;
  pageSize: number;
  keyword?: string;
  channel?: Channel;
  syncState?: SyncState;
  sortBy?: 'updatedAt' | 'skuCount' | 'name';
  order?: 'asc' | 'desc';
}

export interface ProductListResp {
  list: Product[];
  total: number;
}

export interface ProductPayload {
  name: string;
  description?: string;
  category?: string;
  skus: Array<Omit<Sku, 'id'> & { id?: string }>;
}

export interface SyncProductPayload {
  channel: Channel;
}
