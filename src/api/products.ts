import type { ProductPayload, ProductQuery, SyncProductPayload } from '../types/api';
import {
  markProductSyncing,
  mockCreateProduct,
  mockDeleteProduct,
  mockGetProduct,
  mockGetSyncRecords,
  mockListProducts,
  mockSyncProduct,
  mockUpdateProduct,
} from './mock';

export const productApi = {
  list: (query: ProductQuery) => mockListProducts(query),
  detail: (id: string) => mockGetProduct(id),
  create: (payload: ProductPayload) => mockCreateProduct(payload),
  update: (id: string, payload: ProductPayload) => mockUpdateProduct(id, payload),
  remove: (id: string) => mockDeleteProduct(id),
  syncRecords: (id: string) => mockGetSyncRecords(id),
  markSyncing: (productId: string, channel: SyncProductPayload['channel']) =>
    markProductSyncing(productId, channel),
  sync: (id: string, payload: SyncProductPayload) => mockSyncProduct(id, payload),
};
