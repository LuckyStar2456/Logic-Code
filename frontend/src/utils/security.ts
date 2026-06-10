export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function escapeRegex(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_')
}

export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}

export function isLocalPath(path: string): boolean {
  return /^[a-zA-Z]:\\|^\\\\/.test(path) || /^\/[^/]/.test(path)
}

export function containsPathTraversal(path: string): boolean {
  return path.includes('..') || path.includes('~')
}

export class SecurityError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SecurityError'
  }
}

export function validateInput(
  input: string,
  options: {
    maxLength?: number
    allowNewlines?: boolean
    allowTabs?: boolean
  } = {}
): string {
  const { maxLength = 10000, allowNewlines = true, allowTabs = false } = options

  if (input.length > maxLength) {
    throw new SecurityError(`输入超过最大长度限制（${maxLength}字符）`)
  }

  let sanitized = input

  if (!allowNewlines) {
    sanitized = sanitized.replace(/[\r\n]/g, '')
  }

  if (!allowTabs) {
    sanitized = sanitized.replace(/\t/g, '')
  }

  sanitized = sanitized.replace(/[\x00-\x1f\x7f-\x9f]/g, '')

  return sanitized
}

export function encodeForTemplate(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$')
}

export function createContentSecurityPolicy(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self' https:",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function setSecurityHeaders(headers: Headers): void {
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('X-XSS-Protection', '1; mode=block')
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  headers.set('Content-Security-Policy', createContentSecurityPolicy())
}
