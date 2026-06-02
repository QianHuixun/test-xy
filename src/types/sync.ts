import type { Channel } from './product';

export interface TaskResult<T> {
  status: 'fulfilled' | 'rejected';
  value?: T;
  reason?: unknown;
}

export type SyncTaskState = 'pending' | 'running' | 'success' | 'failed';

export interface SyncTaskVM {
  id: string;
  productId: string;
  productName: string;
  channel: Channel;
  state: SyncTaskState;
  message?: string;
  durationMs?: number;
}

export interface BatchSyncSummary {
  total: number;
  pending: number;
  running: number;
  success: number;
  failed: number;
  completed: number;
}
