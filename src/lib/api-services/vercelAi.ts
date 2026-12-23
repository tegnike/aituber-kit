import { logger } from '@/lib/logger'
import { Message } from '@/features/messages/messages'
import { createOpenAI } from '@ai-sdk/openai'
import { createAnthropic } from '@ai-sdk/anthropic'
import { createXai } from '@ai-sdk/xai'
import { createGoogleGenerativeAI, google } from '@ai-sdk/google'
import { createCohere } from '@ai-sdk/cohere'
import { createMistral } from '@ai-sdk/mistral'
import { createAzure } from '@ai-sdk/azure'
import { createDeepSeek } from '@ai-sdk/deepseek'
import { createPerplexity } from '@ai-sdk/perplexity'
import { createFireworks } from '@ai-sdk/fireworks'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import {
  streamText,
  generateText,
  ModelMessage,
  createProviderRegistry,
  defaultSettingsMiddleware,
  wrapLanguageModel,
} from 'ai'
import { getDefaultReasoningOptions } from './providerOptionsBuilder'
import { VercelAIService } from '@/features/constants/settings'

/**
 * プロバイダー作成に必要なパラメータ
 */
export type ProviderParams = {
  apiKey?: string
  baseURL?: string
  resourceName?: string
}

type AIRegistry = ReturnType<typeof createProviderRegistry<Record<string, any>>>

/**
 * 指定されたAIサービス用のProvider Registryを作成する
 */
export function createAIRegistry(
  service: VercelAIService,
  params: ProviderParams
): AIRegistry | null {
  const providers: Record<string, any> = {}

  switch (service) {
    case 'openai':
      providers.openai = createOpenAI({ apiKey: params.apiKey })
      break
    case 'anthropic':
      providers.anthropic = createAnthropic({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'google':
      providers.google = createGoogleGenerativeAI({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'azure':
      providers.azure = createAzure({
        resourceName: params.resourceName,
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'xai':
      providers.xai = createXai({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'groq':
      providers.groq = createOpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: params.apiKey,
      })
      break
    case 'cohere':
      providers.cohere = createCohere({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'mistralai':
      providers.mistralai = createMistral({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'perplexity':
      providers.perplexity = createPerplexity({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'fireworks':
      providers.fireworks = createFireworks({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'deepseek':
      providers.deepseek = createDeepSeek({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'openrouter':
      providers.openrouter = createOpenRouter({
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'orcarouter':
      // createOpenAIはResponses API（/v1/responses）を使うため、
      // Chat Completions APIで通信するOpenAI互換プロバイダーとして登録する
      providers.orcarouter = createOpenAICompatible({
        name: 'orcarouter',
        baseURL: 'https://api.orcarouter.ai/v1',
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'apiroute':
      // createOpenAIはResponses API（/v1/responses）を使うため、
      // Chat Completions APIで通信するOpenAI互換プロバイダーとして登録する
      providers.apiroute = createOpenAICompatible({
        name: 'apiroute',
        baseURL: 'https://global.api-route.com/v1',
        apiKey: params.apiKey,
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'lmstudio':
      providers.lmstudio = createOpenAICompatible({
        name: 'lmstudio',
        baseURL: params.baseURL ?? '',
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'ollama':
      providers.ollama = createOpenAICompatible({
        name: 'ollama',
        baseURL: (params.baseURL ?? '').replace(/\/+$/, '') + '/v1',
      }) as unknown as ReturnType<typeof createOpenAI>
      break
    case 'custom-api':
      // custom-apiは別途処理されるため、ここでは空
      return null
  }

  return createProviderRegistry(providers)
}

/**
 * Registryからモデルを取得する
 */
export function getLanguageModel(
  registry: AIRegistry,
  service: VercelAIService,
  model: string
) {
  const modelId = `${service}:${model}`
  const languageModel = registry.languageModel(modelId as `${string}:${string}`)
  const providerOptions = getDefaultReasoningOptions(service, model)
  if (!providerOptions) return languageModel

  // YouTubeの各ステップにも既定値を適用し、会話で指定した推論レベルは優先する。
  return wrapLanguageModel({
    model: languageModel,
    middleware: defaultSettingsMiddleware({ settings: { providerOptions } }),
  })
}

/**
 * ストリーミングでテキスト生成を行う
 */
export async function streamAiText({
  model,
  registry,
  service,
  messages,
  temperature,
  maxTokens,
  searchGrounding = false,
  providerOptions,
}: {
  model: string
  registry: AIRegistry
  service: VercelAIService
  messages: Message[]
  temperature: number
  maxTokens: number
  searchGrounding?: boolean
  providerOptions?: Record<string, Record<string, unknown>>
}) {
  try {
    const languageModel = getLanguageModel(registry, service, model)

    // Google検索グラウンディング（@ai-sdk/google v2以降はprovider toolとして渡す）
    const searchEnabled = service === 'google' && searchGrounding

    const result = await streamText({
      model: languageModel,
      messages: messages as ModelMessage[],
      temperature,
      maxOutputTokens: maxTokens,
      ...(searchEnabled && {
        tools: { google_search: google.tools.googleSearch({}) },
      }),
      ...(providerOptions && {
        providerOptions: providerOptions as Parameters<
          typeof streamText
        >[0]['providerOptions'],
      }),
    })

    return result.toUIMessageStreamResponse()
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error'
    logger.error(`Vercel AI Stream Error: ${errorMessage}`)
    logger.error(`Model: ${model}, Temperature: ${temperature}`)

    return new Response(
      JSON.stringify({
        error: `AI Service Error: ${errorMessage}`,
        errorCode: 'AIServiceError',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

/**
 * 一括でテキスト生成を行う
 */
export async function generateAiText({
  model,
  registry,
  service,
  messages,
  temperature,
  maxTokens,
  providerOptions,
}: {
  model: string
  registry: AIRegistry
  service: VercelAIService
  messages: Message[]
  temperature: number
  maxTokens: number
  providerOptions?: Record<string, Record<string, unknown>>
}) {
  try {
    const languageModel = getLanguageModel(registry, service, model)

    const result = await generateText({
      model: languageModel,
      messages: messages as ModelMessage[],
      temperature,
      maxOutputTokens: maxTokens,
      ...(providerOptions && {
        providerOptions: providerOptions as Parameters<
          typeof generateText
        >[0]['providerOptions'],
      }),
    })

    return new Response(JSON.stringify({ text: result.text }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error'
    logger.error(`Vercel AI Generate Error: ${errorMessage}`)
    logger.error(`Model: ${model}, Temperature: ${temperature}`)

    return new Response(
      JSON.stringify({
        error: `AI Service Error: ${errorMessage}`,
        errorCode: 'AIServiceError',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}
