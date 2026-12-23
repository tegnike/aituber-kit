import { floatTo16BitPCM } from '@/utils/audioProcessing'

// 一度に1発話だけ処理する。モデルは入力モードを切り替えるまで保持する。
export class ChibiAsr {
  private worker = new Worker(new URL('./chibiAsr.worker.ts', import.meta.url))
  private cancel?: () => void
  private disposed = false

  async recognize(blob: Blob): Promise<string> {
    const context = new OfflineAudioContext(1, 1, 16000)
    const audio = await context.decodeAudioData(await blob.arrayBuffer())
    if (this.disposed) throw new Error('chibi-asr cancelled')
    const pcm = floatTo16BitPCM(audio.getChannelData(0))
    let timer: ReturnType<typeof setTimeout> | undefined
    return new Promise<string>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('chibi-asr timeout')), 120000)
      this.cancel = () => reject(new Error('chibi-asr cancelled'))
      this.worker.onerror = this.worker.onmessageerror = () =>
        reject(new Error('chibi-asr worker failed'))
      this.worker.onmessage = ({ data }) => {
        if (data.error) reject(new Error(data.error))
        else resolve(data.text)
      }
      this.worker.postMessage(new Int16Array(pcm), [pcm])
    }).finally(() => {
      clearTimeout(timer)
      this.cancel = undefined
      this.worker.onmessage =
        this.worker.onerror =
        this.worker.onmessageerror =
          null
    })
  }

  dispose() {
    this.disposed = true
    this.cancel?.()
    this.worker.terminate()
  }
}
