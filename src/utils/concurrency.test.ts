import { describe, expect, it } from 'vitest';
import { runWithConcurrency } from './concurrency';

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe('runWithConcurrency', () => {
  it('limits in-flight tasks', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const tasks = Array.from({ length: 10 }, () => async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await wait(5);
      inFlight -= 1;
      return true;
    });

    await runWithConcurrency(tasks, 3);
    expect(maxInFlight).toBeLessThanOrEqual(3);
  });

  it('keeps result order even when completion order is different', async () => {
    const tasks = [30, 10, 20].map((delay, index) => async () => {
      await wait(delay);
      return index;
    });

    const results = await runWithConcurrency(tasks, 3);
    expect(results.map((result) => result.value)).toEqual([0, 1, 2]);
  });

  it('isolates failed tasks', async () => {
    const tasks = [
      async () => 'a',
      async () => {
        throw new Error('failed');
      },
      async () => 'c',
    ];

    const results = await runWithConcurrency(tasks, 2);
    expect(results[0].status).toBe('fulfilled');
    expect(results[1].status).toBe('rejected');
    expect(results[2].status).toBe('fulfilled');
  });

  it('returns empty results for empty task list', async () => {
    await expect(runWithConcurrency([], 3)).resolves.toEqual([]);
  });
});
