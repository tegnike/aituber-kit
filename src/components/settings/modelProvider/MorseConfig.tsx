import { useTranslation } from 'react-i18next'
import { useCallback } from 'react'
import settingsStore from '@/features/stores/settings'
import { ApiKeyInput } from './ApiKeyInput'
import { MultiModalToggle } from './MultiModalToggle'
import { settingsControlClass } from '@/components/settings/formStyles'

interface MorseConfigProps {
  morseKey: string
  selectAIModel: string
  enableMultiModal: boolean
}

export const MorseConfig = ({
  morseKey,
  selectAIModel,
  enableMultiModal,
}: MorseConfigProps) => {
  const { t } = useTranslation()

  const handleMultiModalToggle = useCallback(() => {
    settingsStore.setState({ enableMultiModal: !enableMultiModal })
  }, [enableMultiModal])

  return (
    <>
      <ApiKeyInput
        label={t('MorseAPIKeyLabel', 'Morse API Key')}
        value={morseKey}
        onChange={(value) => settingsStore.setState({ morseKey: value })}
        linkUrl="https://console.trymorse.ai/keys"
        linkLabel={t('MorseDashboardLink', 'Morse Console')}
      />

      <div className="my-6">
        <div className="my-4 text-xl font-bold">{t('SelectModel')}</div>
        <input
          className={settingsControlClass.medium}
          type="text"
          value={selectAIModel}
          onChange={(e) =>
            settingsStore.setState({ selectAIModel: e.target.value })
          }
          placeholder="deepseek/deepseek-v4.1-flash"
        />
      </div>

      <MultiModalToggle
        enabled={enableMultiModal}
        onToggle={handleMultiModalToggle}
      />
    </>
  )
}
