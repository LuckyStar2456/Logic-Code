import { 
  escapeHtml, 
  containsPathTraversal, 
  validateInput, 
  SecurityError,
  sanitizeFilename,
  validateUrl
} from '../../utils/security'

describe('Security Utilities', () => {
  describe('escapeHtml', () => {
    test('escapes HTML special characters', () => {
      expect(escapeHtml('<')).toBe('&lt;')
      expect(escapeHtml('>')).toBe('&gt;')
      expect(escapeHtml('&')).toBe('&amp;')
      expect(escapeHtml('"')).toBe('&quot;')
    })

    test('handles mixed content', () => {
      const result = escapeHtml('<div>Hello & World</div>')
      expect(result).toBe('&lt;div&gt;Hello &amp; World&lt;/div&gt;')
    })

    test('preserves normal text', () => {
      expect(escapeHtml('Plain text')).toBe('Plain text')
      expect(escapeHtml('12345')).toBe('12345')
    })
  })

  describe('containsPathTraversal', () => {
    test('detects path traversal attempts', () => {
      expect(containsPathTraversal('../etc/passwd')).toBe(true)
      expect(containsPathTraversal('..~')).toBe(true)
      expect(containsPathTraversal('/project/../../../root')).toBe(true)
    })

    test('allows valid paths', () => {
      expect(containsPathTraversal('src/app/main.py')).toBe(false)
      expect(containsPathTraversal('docs/README.md')).toBe(false)
      expect(containsPathTraversal('test/files/test.js')).toBe(false)
    })

    test('handles edge cases', () => {
      expect(containsPathTraversal('')).toBe(false)
    })
  })

  describe('validateInput', () => {
    test('accepts valid input', () => {
      expect(() => validateInput('Hello World')).not.toThrow()
      expect(() => validateInput('测试中文')).not.toThrow()
    })

    test('rejects input exceeding length limits', () => {
      const longInput = 'a'.repeat(10001)
      expect(() => validateInput(longInput, { maxLength: 10000 })).toThrow(SecurityError)
    })

    test('respects custom length limits', () => {
      expect(() => validateInput('12345', { maxLength: 5 })).not.toThrow()
      expect(() => validateInput('123456', { maxLength: 5 })).toThrow(SecurityError)
    })

    test('removes newlines when not allowed', () => {
      const result = validateInput('line1\nline2', { allowNewlines: false })
      expect(result).toBe('line1line2')
    })

    test('removes tabs when not allowed', () => {
      const result = validateInput('col1\tcol2', { allowTabs: false })
      expect(result).toBe('col1col2')
    })

    test('removes control characters', () => {
      const result = validateInput('text\u0000with\u007Fcontrol')
      expect(result).toBe('textwithcontrol')
    })
  })

  describe('sanitizeFilename', () => {
    test('sanitizes filenames', () => {
      expect(sanitizeFilename('test<script>.py')).toBe('test_script_.py')
      expect(sanitizeFilename('file with spaces.py')).toBe('file_with_spaces.py')
    })

    test('preserves valid filenames', () => {
      expect(sanitizeFilename('main.py')).toBe('main.py')
      expect(sanitizeFilename('test-file_123.js')).toBe('test-file_123.js')
    })
  })

  describe('validateUrl', () => {
    test('validates HTTP/HTTPS URLs', () => {
      expect(validateUrl('http://example.com')).toBe(true)
      expect(validateUrl('https://example.com/path')).toBe(true)
    })

    test('rejects invalid URLs', () => {
      expect(validateUrl('not-a-url')).toBe(false)
      expect(validateUrl('ftp://example.com')).toBe(false)
    })

    test('rejects javascript URLs', () => {
      expect(validateUrl('javascript:alert(1)')).toBe(false)
    })
  })

  describe('SecurityError', () => {
    test('creates error with correct properties', () => {
      const error = new SecurityError('Test security error')
      
      expect(error.message).toBe('Test security error')
      expect(error.name).toBe('SecurityError')
    })
  })
})
