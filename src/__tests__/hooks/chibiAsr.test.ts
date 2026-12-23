import { ChibiAsr } from '@/hooks/chibiAsr'
import { createChibiAsrWorker } from '@/hooks/createChibiAsrWorker'

jest.mock('@/hooks/createChibiAsrWorker', () => ({
  createChibiAsrWorker: jest.fn(),
}))

describe('ChibiAsr', () => {
  const original = globalThis.OfflineAudioContext
  const blob = { arrayBuffer: async () => new ArrayBuffer(4) } as Blob
  let worker: Worker
  let engine: ChibiAsr

  beforeEach(() => {
    jest.useFakeTimers()
    globalThis.OfflineAudioContext = class {
      async decodeAudioData() {
        return { getChannelData: () => new Float32Array([0.5]) }
      }
    } as unknown as typeof OfflineAudioContext
    worker = {
      postMessage: jest.fn(),
      terminate: jest.fn(),
    } as unknown as Worker
    jest.mocked(createChibiAsrWorker).mockReturnValue(worker)
    engine = new ChibiAsr()
  })

  afterEach(() => {
    engine.dispose()
    globalThis.OfflineAudioContext = original
    jest.useRealTimers()
  })

  const message = (data: unknown) =>
    worker.onmessage?.(new MessageEvent('message', { data }))

  const start = async () => {
    const settled = jest.fn()
    const result = engine.recognize(blob)
    result.then(settled, settled)
    await jest.advanceTimersByTimeAsync(0)
    expect(worker.postMessage).toHaveBeenCalledTimes(1)
    return { result, settled }
  }

  it('keeps waiting for a slow download and starts the recognition timer only when ready', async () => {
    const { result, settled } = await start()
    await jest.advanceTimersByTimeAsync(360_000)
    message({ type: 'progress' })
    await jest.advanceTimersByTimeAsync(360_000)
    expect(settled).not.toHaveBeenCalled()
    message({ type: 'ready' })
    await jest.advanceTimersByTimeAsync(119_999)
    expect(settled).not.toHaveBeenCalled()
    message({ type: 'result', text: 'こんにちは' })
    await expect(result).resolves.toBe('こんにちは')
    expect(jest.getTimerCount()).toBe(0)
    expect(worker.onmessage).toBeNull()
  })

  it('times out a stalled load even without a ready message', async () => {
    const { result } = await start()
    await jest.advanceTimersByTimeAsync(600_000)
    await expect(result).rejects.toThrow('load timeout')
    expect(jest.getTimerCount()).toBe(0)
  })

  it('bounds recognition independently of the download', async () => {
    const { result } = await start()
    await jest.advanceTimersByTimeAsync(180_000)
    message({ type: 'ready' })
    await jest.advanceTimersByTimeAsync(120_000)
    await expect(result).rejects.toThrow('recognition timeout')
    expect(jest.getTimerCount()).toBe(0)
  })

  it.each(['loading', 'recognizing'])('cancels while %s', async (phase) => {
    const { result } = await start()
    if (phase === 'recognizing') message({ type: 'ready' })
    engine.dispose()
    await expect(result).rejects.toThrow('cancelled')
    expect(worker.terminate).toHaveBeenCalledTimes(1)
    expect(worker.onmessage).toBeNull()
    expect(jest.getTimerCount()).toBe(0)
  })
})
