/// <reference types="vite/client" />

interface TikTokQueue {
  (...args: unknown[]): void;
  methods?: string[];
  setAndDefer?: (target: unknown, method: string) => void;
  instance?: (id: string) => unknown;
  load?: (id: string, config?: Record<string, unknown>) => void;
  page?: () => void;
  track?: (event: string, params?: Record<string, unknown>) => void;
  _i?: Record<string, unknown[] & { _u?: string }>;
  _t?: Record<string, number>;
  _o?: Record<string, Record<string, unknown>>;
  push: (...args: unknown[]) => number;
}

interface MetaFbq {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: (...args: unknown[]) => void;
}

declare global {
  interface Window {
    TiktokAnalyticsObject?: string;
    ttq?: TikTokQueue;
    fbq?: MetaFbq;
    _fbq?: MetaFbq;
    __lianaPixelsInitialized?: {
      tiktok?: string;
      meta?: string;
    };
  }
}

export {};
