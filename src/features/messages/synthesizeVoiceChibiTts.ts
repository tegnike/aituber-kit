import type {
  ChibiTtsModel,
  ChibiTtsVoice,
} from '@/features/constants/chibiTts'

export type ChibiTtsRequest = {
  id: number
  text: string
  model: ChibiTtsModel
  voice: ChibiTtsVoice
}

export type ChibiTtsResponse =
  | { id: number; pcm: ArrayBuffer }
  | { id: number; error: string }

let worker: Worker | undefined
let nextId = 0
const pending = new Map<
  number,
  {
    resolve: (pcm: ArrayBuffer) => void
    reject: (error: Error) => void
    timer: ReturnType<typeof setTimeout>
  }
>()

function resetWorker(error: Error) {
  worker?.terminate()
  worker = undefined
  for (const request of pending.values()) {
    clearTimeout(request.timer)
    request.reject(error)
  }
  pending.clear()
}

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL('./chibiTts.worker.ts', import.meta.url))
  worker.onmessage = ({ data }: MessageEvent<ChibiTtsResponse>) => {
    const request = pending.get(data.id)
    if (!request) return
    pending.delete(data.id)
    clearTimeout(request.timer)
    if ('error' in data) request.reject(new Error(data.error))
    else request.resolve(data.pcm)
  }
  worker.onerror = (event) =>
    resetWorker(new Error(event.message || 'chibi-tts worker failed'))
  worker.onmessageerror = () =>
    resetWorker(new Error('Invalid chibi-tts worker response'))
  return worker
}

export function synthesizeVoiceChibiTts(
  text: string,
  model: ChibiTtsModel,
  voice: ChibiTtsVoice
): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const target = getWorker()
    const id = nextId++
    // モデル取得が止まっても後続の発話を永久に待たせない。
    const timer = setTimeout(
      () => resetWorker(new Error('chibi-tts timed out')),
      120_000
    )
    pending.set(id, { resolve, reject, timer })
    target.postMessage({ id, text, model, voice } satisfies ChibiTtsRequest)
  })
}
