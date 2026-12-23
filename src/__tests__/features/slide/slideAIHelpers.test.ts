import { getVercelAIChatResponse } from '@/features/chat/vercelAIChat'
import { judgeSlide } from '@/features/slide/slideAIHelpers'
import settingsStore from '@/features/stores/settings'

jest.mock('@/features/chat/vercelAIChat', () => ({
  getVercelAIChatResponse: jest.fn(),
}))

describe('judgeSlide', () => {
  const initial = settingsStore.getState()
  const answer = '{"judge":"true","page":"2"}'

  afterEach(() => {
    settingsStore.setState(initial)
    jest.clearAllMocks()
  })

  it.each(['gpt-4o', 'gpt-4.1-mini'])(
    'uses the multimodal toggle for a custom %s after its removal from the model list',
    async (selectAIModel) => {
      settingsStore.setState({
        selectAIService: 'openai',
        selectAIModel,
        customModel: true,
        enableMultiModal: true,
      })
      jest.mocked(getVercelAIChatResponse).mockResolvedValue({ text: answer })
      await expect(judgeSlide('質問', '[]', '')).resolves.toBe(answer)
      expect(getVercelAIChatResponse).toHaveBeenCalledTimes(1)
    }
  )

  it('respects disabled multimodal input for a custom model even if listed', async () => {
    settingsStore.setState({
      selectAIService: 'openai',
      selectAIModel: 'gpt-6-luna',
      customModel: true,
      enableMultiModal: false,
    })
    await expect(judgeSlide('質問', '[]', '')).rejects.toThrow(
      'does not support multimodal'
    )
    expect(getVercelAIChatResponse).not.toHaveBeenCalled()
  })
})
