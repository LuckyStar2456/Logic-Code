import { z } from 'zod'

export const projectPathSchema = z
  .string()
  .min(1, '项目路径不能为空')
  .max(4096, '项目路径过长')
  .refine(
    (path) => !path.includes('..') && !path.includes('~'),
    '项目路径包含非法字符'
  )

export const filePathSchema = z
  .string()
  .min(1, '文件路径不能为空')
  .max(4096, '文件路径过长')
  .refine(
    (path) => {
      const dangerousPatterns = [
        /\.\./, /~/, /\$/, /\|/, /;/, /`/, /&/, /\*/,
        /</, />/,
        /!/, /%/, /\[/, /\]/, /\{/, /\}/, /\\\\/, /\/\//
      ]
      return !dangerousPatterns.some(pattern => pattern.test(path))
    },
    '文件路径包含非法字符'
  )

export const messageSchema = z
  .string()
  .min(1, '消息不能为空')
  .max(10000, '消息过长（最大10000字符）')
  .transform((msg) => msg.trim().replace(/[\x00-\x1f\x7f-\x9f]/g, ''))

export const codeSchema = z
  .string()
  .max(10 * 1024 * 1024, '代码过长（最大10MB）')
  .transform((code) => code.replace(/\0/g, ''))

export const modelConfigSchema = z.object({
  name: z.string().min(1, '模型名称不能为空'),
  api_key: z.string().optional(),
  api_base: z.string().url('API地址必须是有效的URL').optional(),
  model: z.string().min(1, '模型名称不能为空'),
  max_tokens: z.number().min(1).max(100000).optional(),
  temperature: z.number().min(0).max(2).optional(),
  timeout: z.number().min(1).max(300).optional(),
})

export const translationRequestSchema = z.object({
  code: z.string().min(1, '代码不能为空'),
  target_language: z.string().min(1, '目标语言不能为空'),
  model_name: z.string().optional(),
})

export const skillParamsSchema = z.record(z.any())

export class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export function validateProjectPath(path: string): string {
  try {
    return projectPathSchema.parse(path)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError('projectPath', error.errors[0].message)
    }
    throw error
  }
}

export function validateFilePath(path: string): string {
  try {
    return filePathSchema.parse(path)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError('filePath', error.errors[0].message)
    }
    throw error
  }
}

export function validateMessage(message: string): string {
  try {
    return messageSchema.parse(message)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError('message', error.errors[0].message)
    }
    throw error
  }
}

export function validateCode(code: string): string {
  try {
    return codeSchema.parse(code)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError('code', error.errors[0].message)
    }
    throw error
  }
}

export function validateModelConfig(config: unknown) {
  try {
    return modelConfigSchema.parse(config)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError('modelConfig', error.errors[0].message)
    }
    throw error
  }
}

export function validateTranslationRequest(request: unknown) {
  try {
    return translationRequestSchema.parse(request)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError('translationRequest', error.errors[0].message)
    }
    throw error
  }
}
