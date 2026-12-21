import type { VRM } from '@pixiv/three-vrm'
import { Object3D } from 'three'
import { LipSync } from '@/features/lipSync/lipSync'
import { ExpressionController } from '@/features/emoteController/expressionController'

describe('Chibi TTS VRM lip sync', () => {
  it.each([24000, 44100, 48000])(
    'tracks the last 20 ms at %i Hz',
    (sampleRate) => {
      const audio = {
        state: 'running',
        sampleRate,
        createAnalyser: () => ({ getFloatTimeDomainData: jest.fn() }),
      } as unknown as AudioContext
      const lip = new LipSync(audio)
      const samples = lip.timeDomainData
      samples.fill(1, 0, samples.length - Math.round(sampleRate * 0.02))
      expect(lip.update('rms').volume).toBe(0)
      expect(lip.update().volume).toBeCloseTo(1)
      samples.fill(0.108)
      expect(lip.update('rms').volume).toBeCloseTo(0.5)
      samples.fill(1)
      expect(lip.update('rms').volume).toBe(1)
      samples.fill(0.005)
      expect(lip.update('rms').volume).toBe(0)
    }
  )

  it('leaves room for mouth movement when smiling and restores the default mix', () => {
    jest.useFakeTimers()
    try {
      const setValue = jest.fn()
      const vrm = { expressionManager: { setValue } } as unknown as VRM
      const controller = new ExpressionController(vrm, new Object3D())
      controller.playEmotion('happy', true)
      jest.runOnlyPendingTimers()
      expect(setValue).toHaveBeenCalledWith('happy', 0.2)
      controller.lipSync('aa', 1)
      controller.update(1 / 60)
      expect(setValue).toHaveBeenLastCalledWith('aa', 0.8)
      controller.lipSync('aa', 0)
      controller.update(1 / 60)
      expect(setValue).toHaveBeenLastCalledWith('aa', 0)
      controller.playEmotion('happy')
      jest.runOnlyPendingTimers()
      expect(setValue).toHaveBeenCalledWith('happy', 1)
      controller.lipSync('aa', 1)
      controller.update(1 / 60)
      expect(setValue).toHaveBeenLastCalledWith('aa', 0.25)
    } finally {
      jest.useRealTimers()
    }
  })
})
