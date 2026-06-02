import { message } from 'antd';
import { useMemo, useState } from 'react';
import { productApi } from '../api/products';
import { channels, type Channel, type Product, type SyncRecord } from '../types/product';
import type { BatchSyncSummary, SyncTaskVM } from '../types/sync';
import { runWithConcurrency } from '../utils/concurrency';
import { channelLabels } from '../utils/format';

const CONCURRENCY_LIMIT = 3;

function buildTaskId(productId: string, channel: Channel) {
  return `${productId}:${channel}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : '同步失败';
}

export function useBatchSync(onProductsChanged?: () => void) {
  const [visible, setVisible] = useState(false);
  const [batchState, setBatchState] = useState<'idle' | 'running' | 'finished'>('idle');
  const [tasks, setTasks] = useState<SyncTaskVM[]>([]);

  const summary = useMemo<BatchSyncSummary>(() => {
    const result = tasks.reduce(
      (acc, task) => {
        acc[task.state] += 1;
        return acc;
      },
      { pending: 0, running: 0, success: 0, failed: 0 },
    );

    return {
      total: tasks.length,
      ...result,
      completed: result.success + result.failed,
    };
  }, [tasks]);

  const patchTask = (taskId: string, patch: Partial<SyncTaskVM>) => {
    setTasks((current) =>
      current.map((task) => (task.id === taskId ? { ...task, ...patch } : task)),
    );
  };

  const openPanel = (products: Product[], targetChannels: Channel[] = channels) => {
    const nextTasks = products.flatMap((product) =>
      targetChannels
        .filter((channel) => product.syncStatus[channel] !== 'syncing')
        .map((channel) => ({
          id: buildTaskId(product.id, channel),
          productId: product.id,
          productName: product.name,
          channel,
          state: 'pending' as const,
        })),
    );

    setTasks(nextTasks);
    setBatchState('idle');
    setVisible(true);
  };

  const closePanel = () => {
    if (batchState === 'running') return;
    setVisible(false);
  };

  const runTasks = async (targetTasks: SyncTaskVM[]) => {
    if (targetTasks.length === 0) {
      message.warning('没有可同步的任务');
      return;
    }

    setBatchState('running');

    const taskFns = targetTasks.map((task) => async () => {
      const start = Date.now();
      productApi.markSyncing(task.productId, task.channel);
      onProductsChanged?.();
      patchTask(task.id, { state: 'running', message: undefined, durationMs: undefined });
      const response = await productApi.sync(task.productId, { channel: task.channel });
      return { record: response.data, durationMs: Date.now() - start };
    });

    const results = await runWithConcurrency<{ record: SyncRecord; durationMs: number }>(
      taskFns,
      CONCURRENCY_LIMIT,
    );

    setTasks((current) =>
      current.map((task) => {
        const targetIndex = targetTasks.findIndex((target) => target.id === task.id);
        if (targetIndex < 0) return task;

        const result = results[targetIndex];
        if (result.status === 'fulfilled') {
          return {
            ...task,
            state: 'success',
            message: result.value?.record.message ?? `已同步到 ${channelLabels[task.channel]}`,
            durationMs: result.value?.record.durationMs,
          };
        }

        return {
          ...task,
          state: 'failed',
          message: errorMessage(result.reason),
        };
      }),
    );

    setBatchState('finished');
    onProductsChanged?.();
  };

  const startSync = async () => {
    await runTasks(tasks.filter((task) => task.state === 'pending'));
  };

  const retryTask = async (taskId: string) => {
    const target = tasks.find((task) => task.id === taskId);
    if (!target || batchState === 'running') return;
    patchTask(taskId, { state: 'pending', message: undefined, durationMs: undefined });
    await runTasks([{ ...target, state: 'pending', message: undefined, durationMs: undefined }]);
  };

  const retryFailedTasks = async () => {
    if (batchState === 'running') return;
    const failedTasks = tasks
      .filter((task) => task.state === 'failed')
      .map((task) => ({ ...task, state: 'pending' as const, message: undefined }));

    setTasks((current) =>
      current.map((task) =>
        task.state === 'failed' ? { ...task, state: 'pending', message: undefined } : task,
      ),
    );

    await runTasks(failedTasks);
  };

  return {
    visible,
    batchState,
    tasks,
    summary,
    openPanel,
    closePanel,
    startSync,
    retryTask,
    retryFailedTasks,
  };
}
