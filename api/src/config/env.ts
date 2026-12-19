import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  JWT_SECRET: z.string().min(1).default('dev-secret'),
  AI_MODE: z.enum(['fake', 'openai']).default('fake'),
  OPENAI_API_KEY: z.string().optional().default(''),
  UPLOAD_DIR: z.string().min(1, 'UPLOAD_DIR é obrigatória'),
  TRIAGE_INTERVAL_MS: z.coerce.number().int().positive().default(2000),
  CORS_ORIGIN: z.string().min(1, 'CORS_ORIGIN é obrigatória'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const detalhes = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')
  throw new Error(`Configuração inválida: ${detalhes}`)
}

export const env = parsed.data
