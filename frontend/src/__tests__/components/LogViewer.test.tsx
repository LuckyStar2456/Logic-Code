import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import LogViewerComponent from '../../components/LogViewer'
import { logger } from '../../utils/logger'

jest.mock('../../utils/logger', () => ({
  logger: {
    getLogs: jest.fn(),
    clearLogs: jest.fn(),
    exportLogs: jest.fn(),
  },
}))

describe('LogViewerComponent', () => {
  const mockLogs = [
    {
      timestamp: '2026-06-10T13:18:03.792Z',
      level: 'error',
      source: 'frontend',
      message: 'Test error message',
      stack: 'Error stack trace',
    },
    {
      timestamp: '2026-06-10T13:18:17.198Z',
      level: 'warning',
      source: 'frontend',
      message: 'Test warning message',
    },
    {
      timestamp: '2026-06-10T13:18:20.000Z',
      level: 'info',
      source: 'backend',
      message: 'Test info message',
    },
  ]

  beforeEach(() => {
    jest.clearAllMocks()
    ;(logger.getLogs as jest.Mock).mockReturnValue(mockLogs)
  })

  test('renders LogViewer component correctly', () => {
    render(<LogViewerComponent />)
    
    expect(screen.getByText('所有日志')).toBeInTheDocument()
    expect(screen.getByText('刷新')).toBeInTheDocument()
    expect(screen.getByText('导出')).toBeInTheDocument()
    expect(screen.getByText('清空')).toBeInTheDocument()
  })

  test('displays tabs correctly', () => {
    render(<LogViewerComponent />)
    
    const tabs = screen.getAllByRole('button')
    const tabLabels = tabs.map(tab => tab.textContent)
    expect(tabLabels.some(label => label?.includes('所有'))).toBe(true)
    expect(tabLabels.some(label => label?.includes('错误'))).toBe(true)
    expect(tabLabels.some(label => label?.includes('警告'))).toBe(true)
  })

  test('displays log items with correct content', () => {
    render(<LogViewerComponent />)
    
    expect(screen.getByText('Test error message')).toBeInTheDocument()
    expect(screen.getByText('Test warning message')).toBeInTheDocument()
    expect(screen.getByText('Test info message')).toBeInTheDocument()
  })

  test('displays log levels correctly', () => {
    render(<LogViewerComponent />)
    
    expect(screen.getByText('ERROR')).toBeInTheDocument()
    expect(screen.getByText('WARNING')).toBeInTheDocument()
    expect(screen.getByText('INFO')).toBeInTheDocument()
  })

  test('tabs are clickable and switch between views', () => {
    render(<LogViewerComponent />)
    
    const errorTab = screen.getByText(/错误/)
    fireEvent.click(errorTab)
    
    expect(logger.getLogs).toHaveBeenCalledWith('error')
  })

  test('refresh button calls getLogs', () => {
    render(<LogViewerComponent />)
    
    const refreshButton = screen.getByText('刷新')
    fireEvent.click(refreshButton)
    
    expect(logger.getLogs).toHaveBeenCalled()
  })

  test('clear button calls clearLogs when confirmed', () => {
    const originalConfirm = window.confirm
    window.confirm = jest.fn(() => true)
    
    render(<LogViewerComponent />)
    
    const clearButton = screen.getByText('清空')
    fireEvent.click(clearButton)
    
    expect(window.confirm).toHaveBeenCalledWith('确定要清空所有日志吗？')
    expect(logger.clearLogs).toHaveBeenCalled()
    
    window.confirm = originalConfirm
  })

  test('clear button does not call clearLogs when cancelled', () => {
    const originalConfirm = window.confirm
    window.confirm = jest.fn(() => false)
    
    render(<LogViewerComponent />)
    
    const clearButton = screen.getByText('清空')
    fireEvent.click(clearButton)
    
    expect(window.confirm).toHaveBeenCalled()
    expect(logger.clearLogs).not.toHaveBeenCalled()
    
    window.confirm = originalConfirm
  })

  test('empty state displays when no logs', () => {
    ;(logger.getLogs as jest.Mock).mockReturnValue([])
    
    render(<LogViewerComponent />)
    
    expect(screen.getByText('暂无 日志')).toBeInTheDocument()
  })

  test('styled-components props are not passed to DOM elements', () => {
    render(<LogViewerComponent />)
    
    const tabs = screen.getAllByRole('button')
    tabs.forEach(tab => {
      expect(tab).not.toHaveAttribute('$active')
      expect(tab).not.toHaveAttribute('active')
    })
  })
})