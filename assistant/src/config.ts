import { fileURLToPath } from 'node:url'

export type ModelConfig = {
  apiKey: string
  httpReferer: string
  xTitle: string
  betterHealthApiUrl: string
  /** Optional fallback for local/studio when request has no token. Never commit a real JWT. */
  betterHealthDevToken: string
  timeZone: string

  provider: {
    sort: {
      by: string
      partition: string
    }
  }

  models: string[]
  temperature: number

  embeddingModel: string
  rag: {
    docsDir: string
    topK: number
    minScore: number
  }
}

console.assert(
  process.env.OPENROUTER_API_KEY,
  'OPENROUTER_API_KEY is not set in environment variables'
)

export const config: ModelConfig = {
  apiKey: process.env.OPENROUTER_API_KEY!,
  httpReferer: '',
  xTitle: 'Better Health Assistant',
  betterHealthApiUrl:
    process.env.BETTER_HEALTH_API_URL ?? 'http://localhost:3333',
  betterHealthDevToken: process.env.BETTER_HEALTH_DEV_TOKEN ?? '',
  timeZone: 'America/Sao_Paulo',
  models: [
    // https://openrouter.ai/models?fmt=cards&max_price=0&supported_parameters=response_format
    'deepseek/deepseek-v4.1-flash-1017',
    'nvidia/nemotron-3.5-super-vl:free'
  ],
  provider: {
    sort: {
      by: 'throughput',
      partition: 'none'
    }
  },
  temperature: 0.1,
  embeddingModel: 'nvidia/nemotron-3.5-embed-1b:free',
  rag: {
    docsDir: fileURLToPath(new URL('../docs/rag', import.meta.url)),
    topK: 4,
    minScore: 0.2
  }
}
