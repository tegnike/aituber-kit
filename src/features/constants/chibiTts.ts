export const chibiTtsModels = ['int4', 'int8'] as const
export const chibiTtsVoices = ['mio', 'yamato', 'nikechan'] as const
export type ChibiTtsModel = (typeof chibiTtsModels)[number]
export type ChibiTtsVoice = (typeof chibiTtsVoices)[number]

export const normalizeChibiTtsModel = (value: unknown) =>
  chibiTtsModels.find((model) => model === value) ?? 'int4'

export const normalizeChibiTtsVoice = (value: unknown) =>
  chibiTtsVoices.find((voice) => voice === value) ?? 'mio'
