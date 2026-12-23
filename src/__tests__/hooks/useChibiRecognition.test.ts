import { act, renderHook, waitFor } from '@testing-library/react'
import { useChibiRecognition } from '@/hooks/useChibiRecognition'

const mockRecognize = jest.fn()
const mockDispose = jest.fn()
jest.mock('@/hooks/chibiAsr', () => ({
  ChibiAsr: class {
    recognize = mockRecognize
    dispose = mockDispose
  },
}))
jest.mock('@/features/messages/speakQueue', () => ({
  SpeakQueue: { stopAll: jest.fn() },
}))
jest.mock('@/features/stores/home', () => ({ setState: jest.fn() }))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe('chibi-asr', () => {
  const send = jest.fn()
  const release = jest.fn()
  const original = globalThis.MediaRecorder
  const devices = navigator.mediaDevices
  beforeEach(() => {
    jest.clearAllMocks()
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: async () => ({ getTracks: () => [{ stop: release }] }),
      },
    })
    globalThis.MediaRecorder = class {
      state = 'inactive'
      ondataavailable!: (event: { data: Blob }) => void
      onstop!: () => void
      start() {
        this.state = 'recording'
      }
      stop() {
        this.state = 'inactive'
        this.ondataavailable({ data: new Blob(['audio']) })
        this.onstop()
      }
    } as unknown as typeof MediaRecorder
  })
  afterEach(() => {
    jest.useRealTimers()
    globalThis.MediaRecorder = original
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: devices,
    })
  })

  it('録音を止めてマイクを解放し、認識結果だけを一度送る', async () => {
    mockRecognize.mockResolvedValue('こんにちは')
    const { result } = renderHook(() => useChibiRecognition(true, send))
    await act(async () => {
      await result.current.startListening()
    })
    expect(result.current.isListening).toBe(true)
    act(() => {
      result.current.stopListening()
      result.current.stopListening()
    })
    await waitFor(() => expect(send).toHaveBeenCalledWith('こんにちは'))
    expect(send).toHaveBeenCalledTimes(1)
    expect(release).toHaveBeenCalled()
    expect(result.current.isProcessing).toBe(false)
  })

  it('15秒で自動停止し、キーを離しても二重送信しない', async () => {
    jest.useFakeTimers()
    mockRecognize.mockResolvedValue('こんにちは')
    const { result } = renderHook(() => useChibiRecognition(true, send))
    await act(async () => {
      await result.current.startListening()
    })
    await act(async () => {
      await jest.advanceTimersByTimeAsync(15000)
    })
    expect(result.current.isListening).toBe(false)
    act(() => result.current.stopListening())
    expect(send).toHaveBeenCalledTimes(1)
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('認識結果が空なら送信せず、次の録音を受け付ける', async () => {
    mockRecognize.mockResolvedValue('')
    const { result } = renderHook(() => useChibiRecognition(true, send))
    await act(async () => {
      await result.current.startListening()
    })
    act(() => result.current.stopListening())
    await waitFor(() => expect(result.current.isProcessing).toBe(false))
    expect(send).not.toHaveBeenCalled()
    await act(async () => {
      await result.current.startListening()
    })
    expect(result.current.isListening).toBe(true)
  })

  it('許可待ちを再クリックで取り消し、遅れて届いたマイクは次の録音に影響させない', async () => {
    let permit!: (stream: MediaStream) => void
    const lateRelease = jest.fn()
    jest.spyOn(navigator.mediaDevices, 'getUserMedia').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          permit = resolve
        })
    )
    const { result } = renderHook(() => useChibiRecognition(true, send))
    const pending = result.current.toggleListening()
    act(() => {
      result.current.toggleListening()
    })
    await act(async () => {
      await result.current.toggleListening()
    })
    expect(result.current.isListening).toBe(true)
    await act(async () => {
      permit({
        getTracks: () => [{ stop: lateRelease }],
      } as unknown as MediaStream)
      await pending
    })
    expect(lateRelease).toHaveBeenCalledTimes(1)
    expect(release).not.toHaveBeenCalled()
    expect(result.current.isListening).toBe(true)
    expect(mockRecognize).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  it('マイク許可待ちの間に無効になったら録音せずにマイクを解放する', async () => {
    let permit!: (stream: MediaStream) => void
    navigator.mediaDevices.getUserMedia = () =>
      new Promise((resolve) => {
        permit = resolve
      })
    const { result, rerender } = renderHook(
      (enabled: boolean) => useChibiRecognition(enabled, send),
      { initialProps: true }
    )
    const pending = result.current.startListening()
    rerender(false)
    permit({ getTracks: () => [{ stop: release }] } as unknown as MediaStream)
    await pending
    expect(release).toHaveBeenCalledTimes(1)
    expect(result.current.isListening).toBe(false)
    expect(mockRecognize).not.toHaveBeenCalled()
  })

  it('モード切替後に認識が完了しても送らない', async () => {
    let finish!: (value: string) => void
    mockRecognize.mockReturnValue(
      new Promise<string>((resolve) => {
        finish = resolve
      })
    )
    const { result, rerender } = renderHook(
      (enabled: boolean) => useChibiRecognition(enabled, send),
      { initialProps: true }
    )
    await act(async () => {
      await result.current.startListening()
    })
    act(() => result.current.stopListening())
    await waitFor(() => expect(mockRecognize).toHaveBeenCalled())
    rerender(false)
    await act(async () => {
      finish('送信しない')
    })
    expect(mockDispose).toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })
})
