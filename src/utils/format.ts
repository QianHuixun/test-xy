import type { Channel, SyncState } from '../types/product';

export const channelLabels: Record<Channel, string> = {
  amazon: 'Amazon',
  shopify: 'Shopify',
  tiktok: 'TikTok Shop',
  shopee: 'Shopee',
};

export const syncStateLabels: Record<SyncState, string> = {
  not_synced: '未同步',
  syncing: '同步中',
  synced: '已同步',
  failed: '失败',
};

export function formatDuration(ms?: number) {
  if (!ms) return '-';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}
