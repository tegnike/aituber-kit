import { floatTo16BitPCM } from '@/utils/audioProcessing'
import {
  createChibiAsrWorker,
  type ChibiAsrResponse,
} from './createChibiAsrWorker'

// 転送量を取得できない回線でも初回のモデル読み込みに時間を確保する。
const MODEL_LOAD_IDLE_MS = 10 * 60_000
const RECOGNITION_TIMEOUT_MS = 120_000

// 一度に1発話だけ処理する。モデルは入力モードを切り替えるまで保持する。
export class ChibiAsr {
  private worker?: Worker
  private cancel?: () => void
  private disposed = false

  async recognize(blob: Blob): Promise<string> {
    const context = new OfflineAudioContext(1, 1, 16000)
    const audio = await context.decodeAudioData(await blob.arrayBuffer())
    if (this.disposed) throw new Error('chibi-asr cancelled')
    const pcm = floatTo16BitPCM(audio.getChannelData(0))
    const worker = (this.worker ??= createChibiAsrWorker())
    let timer: ReturnType<typeof setTimeout> | undefined
    return new Promise<string>((resolve, reject) => {
      const waitForLoad = () => {
        clearTimeout(timer)
        timer = setTimeout(
          () => reject(new Error('chibi-asr load timeout')),
          MODEL_LOAD_IDLE_MS
        )
      }
      this.cancel = () => reject(new Error('chibi-asr cancelled'))
      worker.onerror = worker.onmessageerror = () =>
        reject(new Error('chibi-asr worker failed'))
      worker.onmessage = ({ data }: MessageEvent<ChibiAsrResponse>) => {
        switch (data.type) {
          case 'progress':
            waitForLoad()
            break
          case 'ready':
            clearTimeout(timer)
            timer = setTimeout(
              () => reject(new Error('chibi-asr recognition timeout')),
              RECOGNITION_TIMEOUT_MS
            )
            break
          case 'error':
            reject(new Error(data.error))
            break
          case 'result':
            resolve(data.text)
        }
      }
      waitForLoad()
      worker.postMessage(new Int16Array(pcm), [pcm])
    }).finally(() => {
      clearTimeout(timer)
      this.cancel = undefined
      worker.onmessage = worker.onerror = worker.onmessageerror = null
    })
  }

  dispose() {
    this.disposed = true
    this.cancel?.()
    this.worker?.terminate()
    this.worker = undefined
  }
}
