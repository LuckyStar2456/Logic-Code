import { validateFilePath, validateProjectPath, ValidationError } from '../../utils/validators'

describe('Validators', () => {
  describe('validateFilePath', () => {
    test('validates correct file paths', () => {
      expect(() => validateFilePath('src/app/main.py')).not.toThrow()
      expect(() => validateFilePath('docs/readme.md')).not.toThrow()
    })

    test('rejects paths with directory traversal', () => {
      expect(() => validateFilePath('../../etc/passwd')).toThrow(ValidationError)
      expect(() => validateFilePath('../home/user')).toThrow(ValidationError)
    })

    test('rejects empty paths', () => {
      expect(() => validateFilePath('')).toThrow(ValidationError)
    })

    test('rejects paths with dangerous characters', () => {
      expect(() => validateFilePath('test<script>')).toThrow(ValidationError)
      expect(() => validateFilePath('test$var')).toThrow(ValidationError)
    })
  })

  describe('validateProjectPath', () => {
    test('validates correct project paths', () => {
      expect(() => validateProjectPath('/home/user/myproject')).not.toThrow()
      expect(() => validateProjectPath('C:\\Users\\Project')).not.toThrow()
    })

    test('rejects empty paths', () => {
      expect(() => validateProjectPath('')).toThrow(ValidationError)
    })

    test('rejects paths with traversal', () => {
      expect(() => validateProjectPath('/project/..~')).toThrow(ValidationError)
    })
  })

  describe('ValidationError', () => {
    test('creates error with correct properties', () => {
      const error = new ValidationError('testField', 'Test error message')
      
      expect(error.field).toBe('testField')
      expect(error.message).toBe('Test error message')
      expect(error.name).toBe('ValidationError')
    })
  })
})
