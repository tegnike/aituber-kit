import { load } from 'chibi-runtime/asr'
import type { ChibiAsrResponse } from './createChibiAsrWorker'

let recognizer: Awaited<ReturnType<typeof load>> | undefined
const notify = (message: ChibiAsrResponse) => self.postMessage(message)

self.onmessage = async ({ data }: MessageEvent<Int16Array>) => {
  try {
    let percent = -1
    recognizer ??= await load('chibi-asr', {
      progress(fraction) {
        const next = Math.floor(fraction * 100)
        if (next <= percent) return
        percent = next
        notify({ type: 'progress' })
      },
    })
    // キャッシュ済みの場合も発話ごとに認識開始を知らせる。
    notify({ type: 'ready' })
    const { sel } = JSON.parse(recognizer.recognize(data))
    if (typeof sel !== 'string') throw new Error('Invalid chibi-asr result')
    notify({ type: 'result', text: sel.trim() })
  } catch (error) {
    notify({ type: 'error', error: String(error) })
  }
}
