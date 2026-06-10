import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import HomePage from '../../pages/HomePage'

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}))

jest.mock('../../services/api', () => ({
  projectAPI: {
    select: jest.fn(),
    getFiles: jest.fn(),
  },
}))

describe('HomePage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  test('renders homepage correctly', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    const headings = screen.getAllByText('Logic Code')
    expect(headings.length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('AI代码逻辑化工具')).toBeInTheDocument()
    expect(screen.getByText('选择项目目录')).toBeInTheDocument()
  })

  test('displays project path when not selected', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    const pathDisplay = screen.getByText('未选择项目目录...')
    expect(pathDisplay).toBeInTheDocument()
  })

  test('renders IDE preview section', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    expect(screen.getByText('IDE 模式')).toBeInTheDocument()
  })

  test('help button is visible', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    const helpButton = screen.getByTitle('查看使用指引')
    expect(helpButton).toBeInTheDocument()
  })

  test('browse button is visible and clickable', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    const browseButton = screen.getByText('浏览')
    expect(browseButton).toBeInTheDocument()
    
    fireEvent.click(browseButton)
  })

  test('has welcome guide close button', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThanOrEqual(2)
  })

  test('homepage structure is complete', () => {
    const mockOnSelectProject = jest.fn()
    render(<HomePage onSelectProject={mockOnSelectProject} />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
  })
})
