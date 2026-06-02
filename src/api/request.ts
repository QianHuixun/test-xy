import axios from 'axios';
import type { ApiResp } from '../types/api';

export const request = axios.create({
  baseURL: '/',
  timeout: 12000,
});

export function ok<T>(data: T, message = 'success'): ApiResp<T> {
  return { code: 0, data, message };
}

export class MockApiError extends Error {
  code: number;

  constructor(message: string, code = 500) {
    super(message);
    this.name = 'MockApiError';
    this.code = code;
  }
}

export function randomDelay(minMs: number, maxMs: number) {
  const duration = Math.floor(minMs + Math.random() * (maxMs - minMs));
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, duration);
  });
}

export async function withLatency<T>(
  handler: () => T | Promise<T>,
  options: { minMs?: number; maxMs?: number } = {},
) {
  const { minMs = 200, maxMs = 1000 } = options;
  await randomDelay(minMs, maxMs);
  return ok(await handler());
}
