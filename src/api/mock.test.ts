import { describe, expect, it, beforeEach, vi } from 'vitest';
import { channels } from '../types/product';
import {
  markProductSyncing,
  mockCreateProduct,
  mockDeleteProduct,
  mockListProducts,
  mockSyncProduct,
  resetMockData,
} from './mock';

describe('mock api', () => {
  beforeEach(() => {
    resetMockData();
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
  });

  it('creates product with not_synced status', async () => {
    const response = await mockCreateProduct({
      name: '测试商品',
      skus: [{ skuCode: 'A', attributes: '红色', price: 1, stock: 1 }],
    });

    expect(channels.every((channel) => response.data.syncStatus[channel] === 'not_synced')).toBe(true);
  });

  it('supports keyword search and pagination', async () => {
    const response = await mockListProducts({
      page: 1,
      pageSize: 5,
      keyword: '跨境商品',
      sortBy: 'updatedAt',
      order: 'desc',
    });

    expect(response.data.list.length).toBeLessThanOrEqual(5);
    expect(response.data.total).toBeGreaterThan(5);
  });

  it('prevents deleting syncing product', async () => {
    const list = await mockListProducts({ page: 1, pageSize: 1 });
    const product = list.data.list[0];
    markProductSyncing(product.id, 'amazon');

    await expect(mockDeleteProduct(product.id)).rejects.toThrow('商品正在同步');
  });

  it('writes sync record and updates status', async () => {
    const list = await mockListProducts({ page: 1, pageSize: 1 });
    const product = list.data.list[0];
    const record = await mockSyncProduct(product.id, { channel: 'amazon' });
    const updated = await mockListProducts({
      page: 1,
      pageSize: 1,
      channel: 'amazon',
      syncState: 'synced',
    });

    expect(record.data.state).toBe('success');
    expect(updated.data.list.some((item) => item.id === product.id)).toBe(true);
  }, 12000);
});
