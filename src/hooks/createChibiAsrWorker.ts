export type ChibiAsrResponse =
  | { type: 'progress' }
  | { type: 'ready' }
  | { type: 'result'; text: string }
  | { type: 'error'; error: string }

export const createChibiAsrWorker = () =>
  new Worker(new URL('./chibiAsr.worker.ts', import.meta.url))
