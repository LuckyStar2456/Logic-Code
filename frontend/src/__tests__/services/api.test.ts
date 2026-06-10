import { fileAPI, logicAPI, projectAPI, healthAPI } from '../../services/api'

describe('API Services', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('projectAPI', () => {
    test('select function exists', () => {
      expect(typeof projectAPI.select).toBe('function')
    })

    test('getFiles function exists', () => {
      expect(typeof projectAPI.getFiles).toBe('function')
    })

    test('checkIntegrity function exists', () => {
      expect(typeof projectAPI.checkIntegrity).toBe('function')
    })

    test('repair function exists', () => {
      expect(typeof projectAPI.repair).toBe('function')
    })

    test('generateAll function exists', () => {
      expect(typeof projectAPI.generateAll).toBe('function')
    })
  })

  describe('fileAPI', () => {
    test('getContent function exists', () => {
      expect(typeof fileAPI.getContent).toBe('function')
    })

    test('save function exists', () => {
      expect(typeof fileAPI.save).toBe('function')
    })
  })

  describe('logicAPI', () => {
    test('getContent function exists', () => {
      expect(typeof logicAPI.getContent).toBe('function')
    })

    test('save function exists', () => {
      expect(typeof logicAPI.save).toBe('function')
    })
  })

  describe('healthAPI', () => {
    test('check function exists', () => {
      expect(typeof healthAPI.check).toBe('function')
    })
  })
})
