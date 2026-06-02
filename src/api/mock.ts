import { nanoid } from 'nanoid';
import type {
  ProductListResp,
  ProductPayload,
  ProductQuery,
  SyncProductPayload,
} from '../types/api';
import { channels, type Channel, type Product, type SyncRecord } from '../types/product';
import { channelLabels } from '../utils/format';
import { MockApiError, withLatency } from './request';

const now = () => new Date().toISOString();

function defaultSyncStatus() {
  return {
    amazon: 'not_synced',
    shopify: 'not_synced',
    tiktok: 'not_synced',
    shopee: 'not_synced',
  } satisfies Product['syncStatus'];
}

function productSeed(index: number, status?: Partial<Product['syncStatus']>): Product {
  const createdAt = new Date(Date.now() - index * 86400000).toISOString();
  const updatedAt = new Date(Date.now() - index * 3600000).toISOString();

  return {
    id: `P${String(index).padStart(4, '0')}`,
    name: `跨境商品 ${index}`,
    description: `适合多渠道销售的商品 ${index}`,
    category: ['服饰', '家居', '数码', '运动'][index % 4],
    skus: Array.from({ length: (index % 3) + 1 }, (_, skuIndex) => ({
      id: nanoid(),
      skuCode: `SKU-${index}-${skuIndex + 1}`,
      attributes: ['红色 / L', '黑色 / M', '白色 / S'][skuIndex % 3],
      price: 49 + index * 3 + skuIndex,
      stock: 20 + index + skuIndex * 5,
    })),
    syncStatus: { ...defaultSyncStatus(), ...status },
    createdAt,
    updatedAt,
  };
}

let products: Product[] = Array.from({ length: 18 }, (_, index) =>
  productSeed(index + 1, index % 5 === 0 ? { amazon: 'synced' } : undefined),
);

let syncRecords: SyncRecord[] = [];

function cloneProduct(product: Product): Product {
  return {
    ...product,
    skus: product.skus.map((sku) => ({ ...sku })),
    syncStatus: { ...product.syncStatus },
  };
}

function findProduct(id: string) {
  const product = products.find((item) => item.id === id);
  if (!product) throw new MockApiError('商品不存在', 404);
  return product;
}

function isProductSyncing(product: Product) {
  return channels.some((channel) => product.syncStatus[channel] === 'syncing');
}

export function resetMockData() {
  products = Array.from({ length: 18 }, (_, index) =>
    productSeed(index + 1, index % 5 === 0 ? { amazon: 'synced' } : undefined),
  );
  syncRecords = [];
}

export async function mockListProducts(query: ProductQuery) {
  return withLatency<ProductListResp>(() => {
    const keyword = query.keyword?.trim().toLowerCase();
    let list = products.map(cloneProduct);

    if (keyword) {
      list = list.filter(
        (product) =>
          product.id.toLowerCase().includes(keyword) ||
          product.name.toLowerCase().includes(keyword),
      );
    }

    if (query.channel && query.syncState) {
      list = list.filter((product) => product.syncStatus[query.channel!] === query.syncState);
    }

    const sortBy = query.sortBy ?? 'updatedAt';
    const order = query.order ?? 'desc';
    list.sort((a, b) => {
      let result = 0;
      if (sortBy === 'updatedAt') {
        result = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      } else if (sortBy === 'skuCount') {
        result = a.skus.length - b.skus.length;
      } else {
        result = a.name.localeCompare(b.name, 'zh-CN');
      }
      return order === 'asc' ? result : -result;
    });

    const total = list.length;
    const start = (query.page - 1) * query.pageSize;
    const end = start + query.pageSize;
    return { list: list.slice(start, end), total };
  });
}

export async function mockGetProduct(id: string) {
  return withLatency<Product>(() => cloneProduct(findProduct(id)));
}

export async function mockCreateProduct(payload: ProductPayload) {
  return withLatency<Product>(() => {
    const createdAt = now();
    const product: Product = {
      id: `P${nanoid(6).toUpperCase()}`,
      name: payload.name,
      description: payload.description,
      category: payload.category,
      skus: payload.skus.map((sku) => ({
        id: sku.id ?? nanoid(),
        skuCode: sku.skuCode,
        attributes: sku.attributes,
        price: sku.price,
        stock: sku.stock,
      })),
      syncStatus: defaultSyncStatus(),
      createdAt,
      updatedAt: createdAt,
    };
    products.unshift(product);
    return cloneProduct(product);
  });
}

export async function mockUpdateProduct(id: string, payload: ProductPayload) {
  return withLatency<Product>(() => {
    const current = findProduct(id);
    current.name = payload.name;
    current.description = payload.description;
    current.category = payload.category;
    current.skus = payload.skus.map((sku) => ({
      id: sku.id ?? nanoid(),
      skuCode: sku.skuCode,
      attributes: sku.attributes,
      price: sku.price,
      stock: sku.stock,
    }));
    current.updatedAt = now();
    return cloneProduct(current);
  });
}

export async function mockDeleteProduct(id: string) {
  return withLatency<null>(() => {
    const current = findProduct(id);
    if (isProductSyncing(current)) {
      throw new MockApiError('商品正在同步，暂不能删除', 409);
    }
    products = products.filter((product) => product.id !== id);
    syncRecords = syncRecords.filter((record) => record.productId !== id);
    return null;
  });
}

export async function mockGetSyncRecords(productId: string) {
  return withLatency<SyncRecord[]>(() => {
    findProduct(productId);
    return syncRecords
      .filter((record) => record.productId === productId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((record) => ({ ...record }));
  });
}

export function markProductSyncing(productId: string, channel: Channel) {
  const current = findProduct(productId);
  current.syncStatus[channel] = 'syncing';
  current.updatedAt = now();
}

export async function mockSyncProduct(productId: string, payload: SyncProductPayload) {
  const startedAt = Date.now();
  return withLatency<SyncRecord>(
    () => {
      const current = findProduct(productId);
      const failed = Math.random() < 0.2;
      const durationMs = Date.now() - startedAt;
      const record: SyncRecord = {
        id: nanoid(),
        productId,
        channel: payload.channel,
        state: failed ? 'failed' : 'success',
        message: failed
          ? `${channelLabels[payload.channel]} 接口限流或网络波动`
          : `已成功同步到 ${channelLabels[payload.channel]}`,
        durationMs,
        createdAt: now(),
      };

      syncRecords.unshift(record);
      current.syncStatus[payload.channel] = failed ? 'failed' : 'synced';
      current.updatedAt = now();

      if (failed) {
        throw new MockApiError(record.message);
      }

      return { ...record };
    },
    { minMs: 5000, maxMs: 10000 },
  );
}
