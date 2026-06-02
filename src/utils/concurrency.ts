import type { TaskResult } from '../types/sync';

export async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
  onProgress?: (index: number, state: 'running' | 'done' | 'error') => void,
): Promise<TaskResult<T>[]> {
  if (tasks.length === 0) return [];

  const results: TaskResult<T>[] = new Array(tasks.length);
  let cursor = 0;

  async function worker() {
    while (cursor < tasks.length) {
      const index = cursor;
      cursor += 1;
      onProgress?.(index, 'running');

      try {
        const value = await tasks[index]();
        results[index] = { status: 'fulfilled', value };
        onProgress?.(index, 'done');
      } catch (reason) {
        results[index] = { status: 'rejected', reason };
        onProgress?.(index, 'error');
      }
    }
  }

  const workerCount = Math.min(Math.max(limit, 1), tasks.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
