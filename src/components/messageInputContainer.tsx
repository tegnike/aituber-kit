import { LiveConversation } from './liveConversation'
import { useEffect } from 'react'
import { MessageInput } from '@/components/messageInput'
import homeStore from '@/features/stores/home'
import settingsStore from '@/features/stores/settings'
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition'

// 無音検出用の状態と変数を追加
type Props = {
  focusOnMount?: boolean
  onChatProcessStart: (text: string) => void
}

export const MessageInputContainer = (props: Props) => {
  const liveMode = settingsStore((s) => s.liveMode)
  return liveMode ? (
    <LiveConversation />
  ) : (
    <StandardMessageInputContainer {...props} />
  )
}

const StandardMessageInputContainer = ({
  focusOnMount = true,
  onChatProcessStart,
}: Props) => {
  const isSpeaking = homeStore((s) => s.isSpeaking)
  const continuousMicListeningMode = settingsStore(
    (s) => s.continuousMicListeningMode
  )
  const speechRecognitionMode = settingsStore((s) => s.speechRecognitionMode)

  // 音声認識フックを使用
  const {
    userMessage,
    isListening,
    isProcessing,
    silenceTimeoutRemaining,
    handleInputChange,
    handleSendMessage,
    toggleListening,
    handleStopSpeaking,
    startListening,
    stopListening,
  } = useVoiceRecognition({ onChatProcessStart })

  // 常時マイク入力モードの切り替え
  const toggleContinuousMode = () => {
    if (speechRecognitionMode !== 'browser') return

    // 現在のモードを反転して設定
    settingsStore.setState({
      continuousMicListeningMode: !continuousMicListeningMode,
    })
  }

  return (
    <MessageInput
      focusOnMount={focusOnMount}
      userMessage={userMessage}
      isMicRecording={isListening}
      isTranscribing={speechRecognitionMode === 'chibi-asr' && isProcessing}
      onChangeUserMessage={handleInputChange}
      onClickMicButton={toggleListening}
      onClickSendButton={handleSendMessage}
      onClickStopButton={handleStopSpeaking}
      isSpeaking={isSpeaking}
      silenceTimeoutRemaining={silenceTimeoutRemaining}
      continuousMicListeningMode={
        continuousMicListeningMode && speechRecognitionMode === 'browser'
      }
      onToggleContinuousMode={toggleContinuousMode}
    />
  )
}
