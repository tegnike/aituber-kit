import { DEFAULT_GAME_COMMENTARY_CONFIG } from '@/features/gameCommentary/gameCommentaryTypes'

describe('settingsStore versioned migration', () => {
  const storageKey = 'aitube-kit-settings'

  const loadStore = () => {
    jest.resetModules()
    return require('@/features/stores/settings').default
  }

  const setPersisted = (state: Record<string, unknown>, version: number) => {
    localStorage.setItem(storageKey, JSON.stringify({ state, version }))
  }

  afterEach(() => {
    localStorage.clear()
  })

  it.each([
    ['openai', '', 'false', 'gpt-6-luna', 'none'],
    ['openai', 'gpt-4-turbo-preview', 'false', 'gpt-6-luna', 'none'],
    ['openai', 'gpt-4-vision-preview', 'false', 'gpt-6-luna', 'none'],
    ['openai', 'gpt-4o-2024-11-20', 'false', 'gpt-6-luna', 'none'],
    ['openai', 'gpt-4o', 'true', 'gpt-4o', 'medium'],
    ['azure', 'gpt-4o-2024-11-20', 'false', 'gpt-4o-2024-11-20', 'medium'],
    ['openai', 'gpt-5.4-mini', 'false', 'gpt-5.4-mini', 'medium'],
  ])(
    'initializes %s / %s (custom %s) from the environment',
    (service, model, custom, expectedModel, effort) => {
      const original = process.env
      try {
        process.env = {
          ...original,
          NEXT_PUBLIC_SELECT_AI_SERVICE: service,
          NEXT_PUBLIC_SELECT_AI_MODEL: model,
          NEXT_PUBLIC_CUSTOM_MODEL: custom,
          NEXT_PUBLIC_REASONING_EFFORT: '',
        }
        expect(loadStore().getState()).toMatchObject({
          selectAIModel: expectedModel,
          reasoningEffort: effort,
        })
      } finally {
        process.env = original
      }
    }
  )

  it('normalizes the sample none effort when the environment selects Groq GPT-OSS', () => {
    const original = process.env
    try {
      process.env = {
        ...original,
        NEXT_PUBLIC_SELECT_AI_SERVICE: 'groq',
        NEXT_PUBLIC_SELECT_AI_MODEL: 'openai/gpt-oss-20b',
        NEXT_PUBLIC_CUSTOM_MODEL: 'false',
        NEXT_PUBLIC_REASONING_EFFORT: 'none',
      }
      expect(loadStore().getState().reasoningEffort).toBe('medium')
    } finally {
      process.env = original
    }
  })

  it.each([
    ['none', 'medium'],
    ['high', 'high'],
  ])(
    'restores a supported effort for Groq GPT-OSS given %s',
    (reasoningEffort, expected) => {
      setPersisted(
        {
          selectAIService: 'groq',
          selectAIModel: 'openai/gpt-oss-120b',
          reasoningEffort,
        },
        11
      )
      expect(loadStore().getState().reasoningEffort).toBe(expected)
    }
  )

  it('migrates version 0 (pre-migration-system) data through every step', () => {
    setPersisted(
      {
        selectAIService: 'openai',
        selectAIModel: 'gpt-4o-2024-11-20',
        presenceGreetingMessage: 'おかえりなさい',
        presenceDepartureMessage: 'またね',
        multiModalMode: 'never',
      },
      0
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.selectAIModel).toBe('gpt-6-luna')
    expect(state.presenceGreetingPhrases).toHaveLength(1)
    expect(state.presenceGreetingPhrases[0].text).toBe('おかえりなさい')
    expect(state.presenceDeparturePhrases).toHaveLength(1)
    expect(state.presenceDeparturePhrases[0].text).toBe('またね')
    expect(state.enableMultiModal).toBe(false)
    expect(state.gameCommentaryEnabled).toBe(
      DEFAULT_GAME_COMMENTARY_CONFIG.gameCommentaryEnabled
    )
    expect(state).not.toHaveProperty('presenceGreetingMessage')
    expect(state).not.toHaveProperty('presenceDepartureMessage')
    expect(state).not.toHaveProperty('multiModalMode')
  })

  it('migrates version 1 data (OpenAI model already renamed) through remaining steps only', () => {
    setPersisted(
      {
        presenceGreetingMessage: 'こんにちは',
        multiModalMode: 'always',
      },
      1
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.presenceGreetingPhrases).toHaveLength(1)
    expect(state.enableMultiModal).toBe(true)
  })

  it('migrates version 2 data (presence already migrated) through remaining steps only', () => {
    setPersisted(
      {
        multiModalMode: 'ai-decide',
        gameCommentaryVideoBufferWidth: 640,
        gameCommentaryVideoDelay: 100,
      },
      2
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.enableMultiModal).toBe(true)
    expect(state).not.toHaveProperty('gameCommentaryVideoBufferWidth')
    expect(state).not.toHaveProperty('gameCommentaryVideoDelay')
  })

  it('migrates version 3 data through the final game-commentary defaults step only', () => {
    setPersisted(
      {
        gameCommentaryVideoBufferWidth: 640,
      },
      3
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.gameCommentaryEnabled).toBe(
      DEFAULT_GAME_COMMENTARY_CONFIG.gameCommentaryEnabled
    )
    expect(state).not.toHaveProperty('gameCommentaryVideoBufferWidth')
  })

  it('migrates version 4 data through the final audio model rename step only', () => {
    setPersisted(
      {
        selectAIService: 'openai',
        selectAIModel: 'gpt-4o-mini-audio-preview',
      },
      4
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.selectAIModel).toBe('gpt-audio-mini')
  })

  it('migrates version 5 data by replacing a stale OpenAI reasoning effort', () => {
    setPersisted(
      {
        selectAIService: 'openai',
        selectAIModel: 'gpt-5.4-mini',
        reasoningEffort: 'minimal',
      },
      5
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.reasoningEffort).toBe('medium')
  })

  it('migrates version 6 data away from the deprecated transcription snapshot', () => {
    setPersisted(
      {
        whisperTranscriptionModel: 'gpt-4o-mini-transcribe-2025-03-20',
      },
      6
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.whisperTranscriptionModel).toBe(
      'gpt-4o-mini-transcribe-2025-12-15'
    )
  })

  it.each([
    ['gpt-realtime', 'gpt-realtime-2.1'],
    ['gpt-4o-realtime', 'gpt-realtime-2.1'],
    ['gpt-realtime-mini', 'gpt-realtime-2.1-mini'],
    ['gpt-4o-mini-realtime', 'gpt-realtime-2.1-mini'],
  ])(
    'migrates version 7 Realtime model %s to %s',
    (deprecatedModel, replacementModel) => {
      setPersisted({ selectAIModel: deprecatedModel }, 7)

      const settingsStore = loadStore()

      expect(settingsStore.getState().selectAIModel).toBe(replacementModel)
    }
  )

  it('migrates version 8 data away from the retired DeepSeek model names', () => {
    setPersisted(
      { selectAIService: 'deepseek', selectAIModel: 'deepseek-chat' },
      8
    )

    expect(loadStore().getState().selectAIModel).toBe('deepseek-flash')
  })

  it('keeps thinking enabled when migrating deepseek-reasoner', () => {
    setPersisted(
      {
        selectAIService: 'deepseek',
        selectAIModel: 'deepseek-reasoner',
        reasoningMode: false,
      },
      8
    )

    const state = loadStore().getState()
    expect(state.selectAIModel).toBe('deepseek-flash')
    expect(state.reasoningMode).toBe(true)
    expect(state.reasoningEffort).toBe('high')
  })

  it.each([
    ['deepseek', 'deepseek-flash'],
    ['fireworks', 'accounts/fireworks/models/deepseek-v4p1-flash'],
  ])('fills the empty model saved for %s', (service, model) => {
    setPersisted({ selectAIService: service, selectAIModel: '' }, 8)

    expect(loadStore().getState().selectAIModel).toBe(model)
  })

  it('keeps a model the user already chose when migrating version 8 data', () => {
    setPersisted(
      {
        selectAIService: 'fireworks',
        selectAIModel: 'accounts/fireworks/models/kimi-k2-thinking',
      },
      8
    )

    expect(loadStore().getState().selectAIModel).toBe(
      'accounts/fireworks/models/kimi-k2-thinking'
    )
  })

  it('moves Perplexity Sonar models to Agent API presets in version 10', () => {
    setPersisted(
      {
        selectAIService: 'perplexity',
        selectAIModel: 'sonar-pro',
        customModel: true,
      },
      9
    )

    expect(loadStore().getState().selectAIModel).toBe('low')
  })

  it('moves retired xAI models to the default model in version 10', () => {
    setPersisted({ selectAIService: 'xai', selectAIModel: 'grok-4' }, 9)

    expect(loadStore().getState().selectAIModel).toBe(
      'grok-4.20-0309-non-reasoning'
    )
  })

  it('keeps a custom xAI model name in version 10', () => {
    setPersisted(
      { selectAIService: 'xai', selectAIModel: 'grok-4', customModel: true },
      9
    )

    expect(loadStore().getState().selectAIModel).toBe('grok-4')
  })

  it('keeps other services when migrating version 8 data', () => {
    setPersisted(
      { selectAIService: 'openrouter', selectAIModel: 'deepseek-chat' },
      8
    )

    expect(loadStore().getState().selectAIModel).toBe('deepseek-chat')
  })

  it.each([
    'gpt-4o-mini',
    'gpt-4-turbo-preview',
    'gpt-4-vision-preview',
    'gpt-4.1-nano-2025-04-14',
    'gpt-4o-2024-08-06',
    'gpt-4.1-mini',
  ])('migrates %s to Luna without reasoning', (selectAIModel) => {
    setPersisted(
      { selectAIService: 'openai', selectAIModel, reasoningEffort: 'medium' },
      10
    )
    expect(loadStore().getState()).toMatchObject({
      selectAIModel: 'gpt-6-luna',
      reasoningEffort: 'none',
    })
  })

  it.each([
    { selectAIService: 'azure' },
    { selectAIService: 'openai', customModel: true },
  ])('preserves custom deployments %j', (settings) => {
    setPersisted({ ...settings, selectAIModel: 'gpt-4o' }, 10)
    expect(loadStore().getState().selectAIModel).toBe('gpt-4o')
  })

  it.each([
    'gpt-6-luna',
    'gpt-5.4-mini',
    'gpt-4o-transcribe',
    'gpt-4o-mini-tts',
    'gpt-audio-mini',
  ])('preserves other model and effort settings for %s', (selectAIModel) => {
    setPersisted(
      { selectAIService: 'openai', selectAIModel, reasoningEffort: 'high' },
      10
    )
    expect(loadStore().getState()).toMatchObject({
      selectAIModel,
      reasoningEffort: 'high',
    })
  })

  it('does not run migration steps for already-current data', () => {
    setPersisted(
      {
        selectAIModel: 'gpt-4o',
        gameCommentaryEnabled: false,
      },
      11
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    // A stale field left over from an old generation is untouched because
    // migrate() is skipped entirely when the stored version already matches.
    expect(state.selectAIModel).toBe('gpt-4o')
    expect(state.gameCommentaryEnabled).toBe(false)
  })

  it('is a no-op when the stored version is newer than the current schema (downgrade safety)', () => {
    setPersisted(
      {
        selectAIModel: 'gpt-4o',
      },
      999
    )

    const settingsStore = loadStore()
    const state = settingsStore.getState()

    expect(state.selectAIModel).toBe('gpt-4o')
  })
})
