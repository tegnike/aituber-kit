import { load } from 'chibi-runtime/asr'

let recognizer: Awaited<ReturnType<typeof load>> | undefined

self.onmessage = async ({ data }: MessageEvent<Int16Array>) => {
  try {
    recognizer ??= await load('chibi-asr')
    const { sel } = JSON.parse(recognizer.recognize(data))
    if (typeof sel !== 'string') throw new Error('Invalid chibi-asr result')
    self.postMessage({ text: sel.trim() })
  } catch (error) {
    self.postMessage({ error: String(error) })
  }
}
