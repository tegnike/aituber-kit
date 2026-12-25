import { load as loadReader } from 'chibi-runtime/yomi'
import { buildUrl } from '@/utils/buildUrl'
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
type SpeakerKey = ChibiTtsModel | 'nikechan'
const speakers = new Map<SpeakerKey, Promise<Speaker>>()

async function loadNikechan() {
  async function asset(file: string) {
    const response = await fetch(
      buildUrl('/assets/chibi/nikechan-3000/' + file)
    )
    if (!response.ok)
      throw new Error(`Failed to load ${file}: ${response.status}`)
    return response
  }
  const [model, yomi, words] = await Promise.all([
    asset('chibi-tts-int4.gguf').then((r) => r.arrayBuffer()),
    asset('chibi-yomi-int4.gguf').then((r) => r.arrayBuffer()),
    asset('words.tsv').then((r) => r.text()),
  ])
  const reader = await loadReader(yomi, { words })
  return load(model, { reader })
}

// 追加学習版は標準話者より小さい。発話単位で音量を揃え、無音やピークの過増幅を防ぐ。
function adjustNikechanVolume(audio: Float32Array) {
  let power = 0
  let peak = 0
  for (const sample of audio) {
    power += sample * sample
    peak = Math.max(peak, Math.abs(sample))
  }
  if (!peak) return
  const gain = Math.min(8, 0.11 / Math.sqrt(power / audio.length), 0.94 / peak)
  for (let i = 0; i < audio.length; i++) audio[i] *= gain
}

function getSpeaker(model: SpeakerKey) {
  const cached = speakers.get(model)
  if (cached) return cached
  const loading = (
    model === 'nikechan' ? loadNikechan() : load(`chibi-tts:${model}`)
  ).catch((error) => {
    speakers.delete(model)
    throw error
  })
  speakers.set(model, loading)
  return loading
}

self.onmessage = async ({ data }: MessageEvent<ChibiTtsRequest>) => {
  const { id, text, model, voice } = data
  try {
    const speaker = await getSpeaker(
      voice === 'nikechan' ? voice : normalizeChibiTtsModel(model)
    )
    const { audio, sampleRate } = speaker.speak(text, {
      voice: normalizeChibiTtsVoice(voice),
    })
    if (sampleRate !== 24000)
      throw new Error(`Unexpected sample rate: ${sampleRate}`)
    if (voice === 'nikechan') adjustNikechanVolume(audio)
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
