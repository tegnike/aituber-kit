import settingsStore, {
  CURRENT_SETTINGS_VERSION,
} from '@/features/stores/settings'
const originalEnv = process.env
const initialState = settingsStore.getState()
beforeEach(() => {
  process.env = { ...originalEnv, NEXT_PUBLIC_DEMO_MODE: 'true' }
})
afterEach(() => {
  process.env = originalEnv
  settingsStore.setState(initialState, true)
  localStorage.clear()
})
test('demo rejects mode changes and replaces legacy voices without changing the agent', () => {
  settingsStore.setState({
    selectAIService: 'custom-api',
    selectVoice: 'aivis_cloud_api',
  })
  for (const mode of ['liveMode', 'realtimeAPIMode', 'audioMode'] as const) {
    settingsStore.setState({ [mode]: true })
    expect(settingsStore.getState()[mode]).toBe(false)
    expect(settingsStore.getState().selectAIService).toBe('custom-api')
    expect(settingsStore.getState().selectVoice).toBe('chibi-tts')
  }
  settingsStore.setState({ selectVoice: 'openai' })
  expect(settingsStore.getState().selectVoice).toBe('chibi-tts')
})
test('persisted demo settings cannot restore disabled voice modes', async () => {
  localStorage.setItem(
    'aitube-kit-settings',
    JSON.stringify({
      version: CURRENT_SETTINGS_VERSION,
      state: {
        liveMode: true,
        realtimeAPIMode: true,
        audioMode: true,
        selectVoice: 'openai',
        selectAIService: 'custom-api',
        youtubeMode: true,
      },
    })
  )
  await settingsStore.persist.rehydrate()
  expect(settingsStore.getState()).toMatchObject({
    liveMode: false,
    realtimeAPIMode: false,
    audioMode: false,
    selectVoice: 'chibi-tts',
    chibiTtsModel: 'int4',
    chibiTtsVoice: 'nikechan',
    selectAIService: 'custom-api',
    youtubeMode: true,
  })
})

test.each([
  ['', 'custom-api'],
  ['user-owned-key', 'openai'],
])(
  'restores the external agent only for keyless persisted OpenAI settings',
  async (openaiKey, expectedService) => {
    process.env.NEXT_PUBLIC_SELECT_AI_SERVICE = 'custom-api'
    localStorage.setItem(
      'aitube-kit-settings',
      JSON.stringify({
        version: CURRENT_SETTINGS_VERSION,
        state: {
          selectAIService: 'openai',
          openaiKey,
          selectVoice: 'aivis_cloud_api',
        },
      })
    )
    await settingsStore.persist.rehydrate()
    expect(settingsStore.getState().selectAIService).toBe(expectedService)
    expect(settingsStore.getState().selectVoice).toBe('chibi-tts')
  }
)

test.each(['ja', 'en'] as const)(
  'migrates saved Aivis settings for %s',
  async (selectLanguage) => {
    localStorage.setItem(
      'aitube-kit-settings',
      JSON.stringify({
        version: CURRENT_SETTINGS_VERSION,
        state: {
          selectLanguage,
          selectVoice: 'aivis_cloud_api',
          chibiTtsModel: 'int8',
          chibiTtsVoice: 'yamato',
        },
      })
    )
    await settingsStore.persist.rehydrate()
    expect(settingsStore.getState()).toMatchObject({
      selectVoice: selectLanguage === 'ja' ? 'chibi-tts' : 'google',
      chibiTtsModel: 'int4',
      chibiTtsVoice: 'nikechan',
    })
  }
)
test('keeps an explicit chibi preset and permits Aivis outside the demo', () => {
  settingsStore.setState({
    selectLanguage: 'ja',
    selectVoice: 'chibi-tts',
    chibiTtsModel: 'int8',
    chibiTtsVoice: 'yamato',
  })
  expect(settingsStore.getState()).toMatchObject({
    chibiTtsModel: 'int8',
    chibiTtsVoice: 'yamato',
  })
  process.env.NEXT_PUBLIC_DEMO_MODE = 'false'
  settingsStore.setState({ selectVoice: 'aivis_cloud_api' })
  expect(settingsStore.getState().selectVoice).toBe('aivis_cloud_api')
})
