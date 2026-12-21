import { load, type Speaker } from 'chibi-runtime/tts'
import {
  type ChibiTtsModel,
  normalizeChibiTtsModel,
  normalizeChibiTtsVoice,
} from '@/features/constants/chibiTts'
import { floatTo16BitPCM } from '@/utils/audioProcessing'
import type {
  ChibiTtsRequest,
  ChibiTtsResponse,
} from './synthesizeVoiceChibiTts'

// 同時に届いた発話でも初回のモデル取得は共有し、取得失敗時は次の発話で再試行する。
const speakers = new Map<ChibiTtsModel, Promise<Speaker>>()

function getSpeaker(model: ChibiTtsModel) {
  const cached = speakers.get(model)
  if (cached) return cached
  const loading = load(`chibi-tts:${model}`).catch((error) => {
    speakers.delete(model)
    throw error
  })
  speakers.set(model, loading)
  return loading
}

self.onmessage = async ({ data }: MessageEvent<ChibiTtsRequest>) => {
  const { id, text, model, voice } = data
  try {
    const speaker = await getSpeaker(normalizeChibiTtsModel(model))
    const { audio, sampleRate } = speaker.speak(text, {
      voice: normalizeChibiTtsVoice(voice),
    })
    if (sampleRate !== 24000)
      throw new Error(`Unexpected sample rate: ${sampleRate}`)
    const pcm = floatTo16BitPCM(audio)
    self.postMessage({ id, pcm } satisfies ChibiTtsResponse, {
      transfer: [pcm],
    })
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
    } satisfies ChibiTtsResponse)
  }
}
