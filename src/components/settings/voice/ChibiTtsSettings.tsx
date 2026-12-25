import { useTranslation } from 'react-i18next'
import { settingsControlClass } from '@/components/settings/formStyles'
import {
  chibiTtsModels,
  chibiTtsVoices,
  normalizeChibiTtsModel,
  normalizeChibiTtsVoice,
} from '@/features/constants/chibiTts'
import settingsStore from '@/features/stores/settings'

export const ChibiTtsSettings = () => {
  const { t } = useTranslation()
  const model = settingsStore((s) => s.chibiTtsModel)
  const voice = settingsStore((s) => s.chibiTtsVoice)

  return (
    <>
      <p className="my-2 text-sm">
        {t(voice === 'nikechan' ? 'NikechanTtsInfo' : 'ChibiTtsInfo')}
      </p>
      <label className="mt-4 block">
        <span className="mb-2 block font-bold">{t('ChibiTtsModel')}</span>
        <select
          className={settingsControlClass.compact}
          value={voice === 'nikechan' ? 'int4' : model}
          disabled={voice === 'nikechan'}
          onChange={(e) =>
            settingsStore.setState({
              chibiTtsModel: normalizeChibiTtsModel(e.target.value),
            })
          }
        >
          {chibiTtsModels.map((name) => (
            <option key={name} value={name}>
              chibi-tts {name}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 block">
        <span className="mb-2 block font-bold">{t('ChibiTtsVoice')}</span>
        <select
          className={settingsControlClass.compact}
          value={voice}
          onChange={(e) =>
            settingsStore.setState({
              chibiTtsVoice: normalizeChibiTtsVoice(e.target.value),
              ...(e.target.value === 'nikechan'
                ? { chibiTtsModel: 'int4' as const }
                : {}),
            })
          }
        >
          {chibiTtsVoices.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
