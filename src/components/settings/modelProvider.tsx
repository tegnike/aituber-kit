import { LIVE_HISTORY_MAX_MESSAGES } from '@/features/live/history'
import { useTranslation } from 'react-i18next'
import { Listbox } from '@headlessui/react'
import settingsStore from '@/features/stores/settings'
import { TextButton } from '../textButton'
import { ToggleSwitch } from '../toggleSwitch'
import { ServiceLogo } from './modelProvider/ServiceLogo'
import { GenericAIServiceConfig } from './modelProvider/GenericAIServiceConfig'
import { OpenAIConfig } from './modelProvider/OpenAIConfig'
import { GoogleConfig } from './modelProvider/GoogleConfig'
import { AzureConfig } from './modelProvider/AzureConfig'
import { OpenRouterConfig } from './modelProvider/OpenRouterConfig'
import { OrcaRouterConfig } from './modelProvider/OrcaRouterConfig'
import { APIRouteConfig } from './modelProvider/APIRouteConfig'
import { MultiModalToggle } from './modelProvider/MultiModalToggle'
import { useModelProviderState } from './modelProvider/hooks/useModelProviderState'
import { useAIServiceHandlers } from './modelProvider/hooks/useAIServiceHandlers'
import {
  aiServiceOptions,
  getServiceConfigByKey,
} from './modelProvider/utils/aiServiceConfigs'
import { AIService, ReasoningEffort } from '@/features/constants/settings'
import { DisabledSettingNote } from '@/components/settings/disabledSettingNote'
import { settingsControlClass } from '@/components/settings/formStyles'

const ModelProvider = () => {
  const { t } = useTranslation()
  const state = useModelProviderState()
  const liveMode = settingsStore((s) => s.liveMode)
  const { updateMultiModalModeForModel, handleAIServiceChange } =
    useAIServiceHandlers()

  if (state.externalLinkageMode) return null

  const selectedServiceOption = aiServiceOptions.find(
    (option) => option.value === state.selectAIService
  )

  const serviceConfigs = getServiceConfigByKey(t)
  // OpenAIのGPT-6系では推論レベルがnoneでもSDKがtemperatureを送信しない。
  const temperatureUnavailable =
    state.selectAIService === 'openai' &&
    /^gpt-6(?:[.-]|$)/.test(state.selectAIModel)

  const renderServiceConfiguration = () => {
    const { selectAIService } = state

    switch (selectAIService) {
      case 'openai':
        return (
          <OpenAIConfig
            openaiKey={state.openaiKey}
            realtimeAPIMode={state.realtimeAPIMode}
            audioMode={state.audioMode}
            realtimeAPIModeContentType={state.realtimeAPIModeContentType}
            realtimeAPIModeVoice={state.realtimeAPIModeVoice}
            audioModeInputType={state.audioModeInputType}
            audioModeVoice={state.audioModeVoice}
            selectAIModel={state.selectAIModel}
            customModel={state.customModel}
            enableMultiModal={state.enableMultiModal}
            updateMultiModalModeForModel={updateMultiModalModeForModel}
          />
        )

      case 'google':
        return (
          <GoogleConfig
            googleKey={state.googleKey}
            selectAIModel={state.selectAIModel}
            customModel={state.customModel}
            enableMultiModal={state.enableMultiModal}
            useSearchGrounding={state.useSearchGrounding}
            dynamicRetrievalThreshold={state.dynamicRetrievalThreshold}
            updateMultiModalModeForModel={updateMultiModalModeForModel}
          />
        )

      case 'azure':
        return (
          <AzureConfig
            azureKey={state.azureKey}
            azureEndpoint={state.azureEndpoint}
            realtimeAPIMode={state.realtimeAPIMode}
            realtimeAPIModeContentType={state.realtimeAPIModeContentType}
            realtimeAPIModeVoice={state.realtimeAPIModeVoice}
            enableMultiModal={state.enableMultiModal}
          />
        )

      case 'openrouter':
        return (
          <OpenRouterConfig
            openrouterKey={state.openrouterKey}
            selectAIModel={state.selectAIModel}
            enableMultiModal={state.enableMultiModal}
          />
        )

      case 'orcarouter':
        return (
          <OrcaRouterConfig
            orcarouterKey={state.orcarouterKey}
            selectAIModel={state.selectAIModel}
            enableMultiModal={state.enableMultiModal}
          />
        )

      case 'apiroute':
        return (
          <APIRouteConfig
            apirouteKey={state.apirouteKey}
            selectAIModel={state.selectAIModel}
            enableMultiModal={state.enableMultiModal}
          />
        )

      case 'lmstudio':
      case 'ollama':
        return (
          <>
            <div className="my-6">
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('LocalLLMInfo')}
              </div>
              <div className="my-4 text-xl font-bold">{t('EnterURL')}</div>
              <div className="my-4">
                {t('LocalLLMInfo2')}
                <br />
                {selectAIService === 'ollama' && (
                  <>
                    ex. http://localhost:11434
                    <br />
                  </>
                )}
                {selectAIService === 'lmstudio' && (
                  <>ex. http://localhost:1234/v1</>
                )}
              </div>
              <input
                className={settingsControlClass.long}
                type="text"
                placeholder="..."
                value={state.localLlmUrl}
                onChange={(e) =>
                  settingsStore.setState({ localLlmUrl: e.target.value })
                }
              />
            </div>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">{t('SelectModel')}</div>
              <input
                className={settingsControlClass.medium}
                type="text"
                placeholder="..."
                value={state.selectAIModel}
                onChange={(e) =>
                  settingsStore.setState({ selectAIModel: e.target.value })
                }
              />
            </div>
            <MultiModalToggle
              enabled={state.enableMultiModal}
              onToggle={() =>
                settingsStore.setState({
                  enableMultiModal: !state.enableMultiModal,
                })
              }
            />
          </>
        )

      case 'dify':
        return (
          <>
            <div className="my-6">
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('DifyInfo')}
              </div>
              <div className="my-4 text-xl font-bold">
                {t('DifyAPIKeyLabel')}
              </div>
              <input
                className={settingsControlClass.long}
                type="password"
                placeholder="..."
                value={state.difyKey}
                onChange={(e) =>
                  settingsStore.setState({ difyKey: e.target.value })
                }
              />
            </div>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">{t('EnterURL')}</div>
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('DifyInfo3')}
              </div>
              <input
                className={settingsControlClass.long}
                type="text"
                placeholder="..."
                value={state.difyUrl}
                onChange={(e) =>
                  settingsStore.setState({ difyUrl: e.target.value })
                }
              />
            </div>
          </>
        )

      case 'custom-api':
        return (
          <>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">
                {t('CustomAPIEndpoint')}
              </div>
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('CustomAPIEndpointInfo')}
              </div>
              <input
                className={settingsControlClass.long}
                type="text"
                placeholder="https://example.com/api/chat"
                value={state.customApiUrl}
                onChange={(e) =>
                  settingsStore.setState({ customApiUrl: e.target.value })
                }
              />
            </div>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">
                {t('CustomAPIStream')}
              </div>
              <div className="">{t('CustomAPIStreamForced')}</div>
              <DisabledSettingNote>
                {t('CustomAPIStreamDisabledInfo')}
              </DisabledSettingNote>
              <div className="my-2">
                <ToggleSwitch
                  enabled={true}
                  onChange={() => {}}
                  disabled={true}
                />
              </div>
            </div>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">
                {t('CustomAPIHeaders')}
              </div>
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('CustomAPIHeadersInfo')}
              </div>
              <textarea
                className="text-ellipsis px-4 py-2 w-full h-32 bg-white hover:bg-white-hover rounded-lg"
                placeholder={`{\\n  \"Authorization\": \"Bearer YOUR_TOKEN\",\\n  \"Content-Type\": \"application/json\"\\n}`}
                value={state.customApiHeaders}
                onChange={(e) =>
                  settingsStore.setState({ customApiHeaders: e.target.value })
                }
              />
            </div>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">{t('CustomAPIBody')}</div>
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('CustomAPIBodyInfo')}
              </div>
              <textarea
                className="text-ellipsis px-4 py-2 w-full h-32 bg-white hover:bg-white-hover rounded-lg"
                placeholder={`{\\n  \"model\": \"your-model\",\\n  \"temperature\": 0.7,\\n  \"max_tokens\": 2000\\n}`}
                value={state.customApiBody}
                onChange={(e) =>
                  settingsStore.setState({ customApiBody: e.target.value })
                }
              />
            </div>
            <div className="my-6">
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('CustomAPIDescription')}
              </div>
            </div>
            <div className="my-6">
              <div className="my-4 text-xl font-bold">
                {t('IncludeSystemMessages')}
              </div>
              <div className="my-2">
                <ToggleSwitch
                  enabled={state.includeSystemMessagesInCustomApi}
                  onChange={(v) =>
                    settingsStore.setState({
                      includeSystemMessagesInCustomApi: v,
                    })
                  }
                />
              </div>
            </div>
            <MultiModalToggle
              enabled={state.enableMultiModal}
              onToggle={() =>
                settingsStore.setState({
                  enableMultiModal: !state.enableMultiModal,
                })
              }
            />
            {state.enableMultiModal && (
              <div className="my-6">
                <div className="my-4 text-xl font-bold">
                  {t('CustomApiIncludeMimeType')}
                </div>
                <div className="my-2 text-sm whitespace-pre-wrap">
                  {t('CustomApiIncludeMimeTypeDescription')}
                </div>
                <div className="my-2">
                  <ToggleSwitch
                    enabled={state.customApiIncludeMimeType}
                    onChange={(v) =>
                      settingsStore.setState({
                        customApiIncludeMimeType: v,
                      })
                    }
                  />
                </div>
              </div>
            )}
            <div className="border-t border-gray-300 pt-6 my-6">
              <div className="my-4 text-xl font-bold">
                {t('ShowThinkingText')}
              </div>
              <div className="my-2 text-sm whitespace-pre-wrap">
                {t('ShowThinkingTextInfo')}
              </div>
              <div className="my-2">
                <ToggleSwitch
                  enabled={state.showThinkingText}
                  onChange={(v) =>
                    settingsStore.setState({
                      showThinkingText: v,
                    })
                  }
                />
              </div>
            </div>
          </>
        )

      default:
        const config = serviceConfigs[selectAIService]
        if (!config) return null

        const apiKeyMap: Record<string, string> = {
          anthropic: state.anthropicKey,
          xai: state.xaiKey,
          groq: state.groqKey,
          cohere: state.cohereKey,
          mistralai: state.mistralaiKey,
          perplexity: state.perplexityKey,
          fireworks: state.fireworksKey,
          deepseek: state.deepseekKey,
        }

        return (
          <GenericAIServiceConfig
            service={selectAIService}
            apiKey={apiKeyMap[selectAIService] || ''}
            selectAIModel={state.selectAIModel}
            customModel={state.customModel}
            enableMultiModal={state.enableMultiModal}
            updateMultiModalModeForModel={updateMultiModalModeForModel}
            config={config}
          />
        )
    }
  }

  return (
    <div className="mt-6">
      <div className="my-4 text-xl font-bold">{t('SelectAIService')}</div>
      <div className="my-2">
        <Listbox
          value={state.selectAIService}
          onChange={(value) => handleAIServiceChange(value as AIService)}
        >
          <div className="relative inline-block min-w-[240px]">
            <Listbox.Button className="flex w-full cursor-pointer items-center rounded-lg border border-gray-300 bg-white px-4 py-2 shadow-sm transition hover:bg-white-hover focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20">
              <ServiceLogo service={state.selectAIService} />
              <span>{selectedServiceOption?.label}</span>
            </Listbox.Button>
            <Listbox.Options className="absolute z-10 top-[-170px] w-auto min-w-full overflow-auto rounded-lg bg-white py-2 shadow-lg focus:outline-none">
              {aiServiceOptions.map((option) => (
                <Listbox.Option
                  key={option.value}
                  value={option.value}
                  className={({ active }) =>
                    `relative cursor-pointer select-none py-2 px-4 whitespace-nowrap ${
                      active ? 'bg-white-hover' : ''
                    }`
                  }
                >
                  {({ selected }) => (
                    <div className="flex items-center">
                      <ServiceLogo service={option.value} />
                      <span
                        className={selected ? 'font-medium' : 'font-normal'}
                      >
                        {option.label}
                      </span>
                    </div>
                  )}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </div>
        </Listbox>
      </div>

      {renderServiceConfiguration()}

      {state.selectAIService !== 'dify' && (
        <>
          {!liveMode &&
            !state.realtimeAPIMode &&
            !state.audioMode &&
            state.selectAIService !== 'custom-api' && (
              <>
                {state.isReasoningSupported && (
                  <div className="border-t border-gray-300 pt-6 my-6">
                    <div className="my-4 text-xl font-bold">
                      {t('ReasoningMode')}
                    </div>
                    <div className="my-2 text-sm whitespace-pre-wrap">
                      {t('ReasoningModeInfo')}
                    </div>
                    <div className="my-2">
                      <ToggleSwitch
                        enabled={state.reasoningMode}
                        onChange={(v) =>
                          settingsStore.setState({ reasoningMode: v })
                        }
                      />
                    </div>

                    {state.reasoningMode && (
                      <>
                        {state.availableReasoningEfforts.length > 0 && (
                          <div className="my-4">
                            <div className="my-2 font-bold">
                              {t('ReasoningEffort')}
                            </div>
                            <div className="my-2 text-sm whitespace-pre-wrap">
                              {t('ReasoningEffortInfo')}
                            </div>
                            <select
                              className={settingsControlClass.compact}
                              value={state.reasoningEffort}
                              onChange={(e) =>
                                settingsStore.setState({
                                  reasoningEffort: e.target
                                    .value as ReasoningEffort,
                                })
                              }
                            >
                              {state.availableReasoningEfforts.map((effort) => (
                                <option key={effort} value={effort}>
                                  {effort.charAt(0).toUpperCase() +
                                    effort.slice(1)}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {state.showReasoningTokenBudget && (
                          <div className="my-4">
                            <div className="my-2 font-bold">
                              {t('ReasoningTokenBudget')}
                            </div>
                            <div className="my-2 text-sm whitespace-pre-wrap">
                              {t('ReasoningTokenBudgetInfo')}
                            </div>
                            <input
                              type="number"
                              min="1024"
                              max="131072"
                              className={settingsControlClass.numericWide}
                              value={state.reasoningTokenBudget}
                              onChange={(e) => {
                                const value = parseInt(e.target.value)
                                if (!Number.isNaN(value) && value >= 1024) {
                                  settingsStore.setState({
                                    reasoningTokenBudget: value,
                                  })
                                }
                              }}
                            />
                          </div>
                        )}
                        <div className="my-4">
                          <div className="my-2 font-bold">
                            {t('ShowThinkingText')}
                          </div>
                          <div className="my-2 text-sm whitespace-pre-wrap">
                            {t('ShowThinkingTextInfo')}
                          </div>
                          <div className="my-2">
                            <ToggleSwitch
                              enabled={state.showThinkingText}
                              onChange={(v) =>
                                settingsStore.setState({
                                  showThinkingText: v,
                                })
                              }
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="border-t border-gray-300 pt-6 my-6">
                  <div className="my-4 text-xl font-bold">
                    {t('Temperature')}
                    {!temperatureUnavailable &&
                      `: ${state.temperature.toFixed(2)}`}
                  </div>
                  {temperatureUnavailable ? (
                    <DisabledSettingNote>
                      {t('TemperatureUnavailable')}
                    </DisabledSettingNote>
                  ) : (
                    <input
                      type="range"
                      min={0}
                      max={2}
                      step={0.01}
                      value={state.temperature}
                      className="mt-2 mb-4 input-range"
                      onChange={(e) =>
                        settingsStore.setState({
                          temperature: parseFloat(e.target.value),
                        })
                      }
                    />
                  )}
                </div>
                <div className="my-6">
                  <div className="my-4 text-xl font-bold">{t('MaxTokens')}</div>
                  <div className="my-2 text-sm whitespace-pre-wrap">
                    {t('MaxTokensInfo')}
                  </div>
                  <div className="my-2">
                    <input
                      type="number"
                      min="1"
                      className={settingsControlClass.numericWide}
                      value={state.maxTokens}
                      onChange={(e) => {
                        const value = parseInt(e.target.value)
                        if (!Number.isNaN(value) && value >= 1) {
                          settingsStore.setState({ maxTokens: value })
                        }
                      }}
                    />
                  </div>
                </div>
              </>
            )}

          {(state.realtimeAPIMode || state.audioMode) && (
            <div className="my-6 p-4 bg-white rounded-lg text-sm ">
              {t('CannotUseParameters')}
            </div>
          )}

          <div className="border-t border-gray-300 pt-6 my-6">
            <div className="my-4 text-xl font-bold">{t('MaxPastMessages')}</div>
            <div className="my-2 text-sm whitespace-pre-wrap">
              {t(liveMode ? 'Live.HistoryInfo' : 'ConversationHistoryInfo', {
                count: liveMode
                  ? Math.min(state.maxPastMessages, LIVE_HISTORY_MAX_MESSAGES)
                  : state.maxPastMessages,
              })}
            </div>
            <div className="my-2">
              <input
                type="number"
                min="1"
                max={liveMode ? LIVE_HISTORY_MAX_MESSAGES : 9999}
                className="px-4 py-2 w-24 bg-white hover:bg-white-hover rounded-lg"
                value={
                  liveMode
                    ? Math.min(state.maxPastMessages, LIVE_HISTORY_MAX_MESSAGES)
                    : state.maxPastMessages
                }
                onChange={(e) => {
                  const value = parseInt(e.target.value)
                  if (
                    !Number.isNaN(value) &&
                    value >= 1 &&
                    value <= (liveMode ? LIVE_HISTORY_MAX_MESSAGES : 9999)
                  ) {
                    settingsStore.setState({ maxPastMessages: value })
                  }
                }}
              />
            </div>
          </div>
        </>
      )}

      {state.isMultiModalSupported && (
        <div className="pt-6 my-6">
          <div className="my-4 text-xl font-bold">
            {t('ImageDisplayPosition')}
          </div>
          <div className="my-2 text-sm whitespace-pre-wrap">
            {t('ImageDisplayPositionDescription')}
          </div>
          <div className="my-2">
            <select
              className={settingsControlClass.compact}
              value={state.imageDisplayPosition}
              onChange={(e) =>
                settingsStore.setState({
                  imageDisplayPosition: e.target.value as
                    | 'input'
                    | 'side'
                    | 'icon',
                })
              }
            >
              <option value="input">{t('InputArea')}</option>
              <option value="side">{t('SideArea')}</option>
              <option value="icon">{t('NoDisplay')}</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}

export default ModelProvider
