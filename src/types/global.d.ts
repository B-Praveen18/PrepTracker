import type { PreptrackApi } from '../shared/ipc';

declare global {
  interface Window {
    preptrack: PreptrackApi;
  }
}

export {};
