import { useCallback, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { SpeakQueue } from '@/features/messages/speakQueue'
import homeStore from '@/features/stores/home'
import toastStore from '@/features/stores/toast'
import { logger } from '@/lib/logger'
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect'
import type { ChibiAsr } from './chibiAsr'

export function useChibiRecognition(
  enabled: boolean,
  send: (text: string) => void
) {
  const { t } = useTranslation()
  const [userMessage, setUserMessage] = useState('')
  const [isListening, setListening] = useState(false)
  const [isProcessing, setProcessing] = useState(false)
  const session = useRef<AbortController | null>(null)
  const engine = useRef<ChibiAsr | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)

  const sendRef = useRef(send)
  useIsomorphicLayoutEffect(() => {
    sendRef.current = send
  }, [send])

  useIsomorphicLayoutEffect(
    () => () => {
      session.current?.abort()
      session.current = null
      recorder.current = null
      engine.current?.dispose()
      engine.current = null
      setListening(false)
      setProcessing(false)
    },
    [enabled]
  )

  const stopListening = useCallback(() => {
    const active = recorder.current
    if (!active) {
      // getUserMediaの許可待ち。後から届くストリームは開始側で解放する。
      session.current?.abort()
      session.current = null
    } else if (active.state === 'recording') {
      active.stop()
    }
  }, [])

  const startListening = useCallback(async () => {
    if (!enabled || session.current) return
    const controller = new AbortController()
    session.current = controller
    const { signal } = controller
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1 },
      })
      const release = () => stream.getTracks().forEach((track) => track.stop())
      if (signal.aborted) return release()
      signal.addEventListener('abort', release)
      const active = new MediaRecorder(stream)
      recorder.current = active
      const chunks: Blob[] = []
      active.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data)
      }
      const timer = setTimeout(stopListening, 15000)
      signal.addEventListener('abort', () => clearTimeout(timer))
      active.onerror = () => {
        if (signal.aborted) return
        controller.abort()
        recorder.current = null
        session.current = null
        setListening(false)
        toastStore.getState().addToast({
          type: 'error',
          message: t('Toasts.SpeechRecognitionError'),
        })
      }
      active.onstop = async () => {
        clearTimeout(timer)
        if (signal.aborted) return
        signal.removeEventListener('abort', release)
        release()
        // 認識中の再停止を許可待ちと区別するため、完了までレコーダーを保持する。
        setListening(false)
        setProcessing(true)
        const toast = toastStore.getState()
        const id = toast.addToast({
          type: 'info',
          message: t('Toasts.ChibiAsrProcessing'),
          duration: 0, // 読み込みと認識が終わるか、キャンセルされるまで表示する。
        })
        const dismiss = () => {
          if (id) toast.removeToast(id)
        }
        signal.addEventListener('abort', dismiss)
        try {
          const { ChibiAsr } = await import('./chibiAsr')
          if (signal.aborted) return
          engine.current ??= new ChibiAsr()
          const text = chunks.length
            ? await engine.current.recognize(
                new Blob(chunks, { type: active.mimeType })
              )
            : ''
          if (signal.aborted) return
          if (text) sendRef.current(text)
          else
            toast.addToast({
              type: 'info',
              message: t('Toasts.NoSpeechDetected'),
            })
        } catch (error) {
          if (signal.aborted) return
          engine.current?.dispose()
          engine.current = null
          logger.error('chibi-asr failed', error)
          toast.addToast({ type: 'error', message: t('Toasts.ChibiAsrError') })
        } finally {
          dismiss()
          if (!signal.aborted) {
            recorder.current = null
            session.current = null
            setProcessing(false)
          }
        }
      }
      active.start()
      setUserMessage('')
      setListening(true)
    } catch (error) {
      if (signal.aborted) return
      controller.abort()
      recorder.current = null
      session.current = null
      logger.error('Microphone failed', error)
      toastStore.getState().addToast({
        type: 'error',
        message: t('Toasts.SpeechRecognitionError'),
      })
    }
  }, [enabled, stopListening, t])

  const toggleListening = useCallback(() => {
    if (session.current) return stopListening()
    homeStore.setState({ isSpeaking: false })
    SpeakQueue.stopAll()
    return startListening()
  }, [startListening, stopListening])

  const handleSendMessage = useCallback(() => {
    if (!userMessage.trim() || session.current) return
    homeStore.setState({ isSpeaking: false })
    SpeakQueue.stopAll()
    send(userMessage)
    setUserMessage('')
  }, [send, userMessage])
  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setUserMessage(event.target.value),
    []
  )
  return {
    userMessage,
    isListening,
    isProcessing,
    silenceTimeoutRemaining: null,
    handleInputChange,
    handleSendMessage,
    toggleListening,
    startListening,
    stopListening,
  }
}
