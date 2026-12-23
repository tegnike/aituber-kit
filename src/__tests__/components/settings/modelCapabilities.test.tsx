import { act, render, screen } from '@testing-library/react'
import GameCommentarySettings from '@/components/settings/gameCommentarySettings'
import ModelProvider from '@/components/settings/modelProvider'
import settingsStore from '@/features/stores/settings'

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
jest.mock('@/features/stores/home', () => ({
  __esModule: true,
  default: (selector: (s: { captureStatus: boolean }) => unknown) =>
    selector({ captureStatus: true }),
}))
jest.mock('@/components/settings/modelProvider/OpenAIConfig', () => ({
  OpenAIConfig: () => null,
}))

describe('model capability messages', () => {
  const initial = settingsStore.getState()
  afterEach(() => {
    settingsStore.setState(initial)
  })

  it('uses the multimodal toggle for a custom GPT-4o in game commentary', () => {
    settingsStore.setState({
      selectAIService: 'openai',
      selectAIModel: 'gpt-4o',
      customModel: true,
      enableMultiModal: true,
    })
    render(<GameCommentarySettings />)
    expect(screen.queryByText('GameCommentary.NonMultiModalWarning')).toBeNull()
    act(() => settingsStore.setState({ enableMultiModal: false }))
    expect(
      screen.getByText('GameCommentary.NonMultiModalWarning')
    ).toBeInTheDocument()
  })

  it('explains unavailable temperature on GPT-6 and preserves the value when switching models', () => {
    settingsStore.setState({
      selectAIService: 'openai',
      selectAIModel: 'gpt-6-luna',
      temperature: 0.65,
    })
    render(<ModelProvider />)
    expect(screen.getByText('TemperatureUnavailable')).toBeInTheDocument()
    expect(screen.queryByRole('slider')).toBeNull()
    expect(screen.getByText('MaxTokens')).toBeInTheDocument()
    act(() =>
      settingsStore.setState({ selectAIModel: 'gpt-4o', customModel: true })
    )
    expect(screen.queryByText('TemperatureUnavailable')).toBeNull()
    expect(screen.getByRole('slider')).toHaveValue('0.65')
  })
})
