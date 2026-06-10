import React, { useState, useEffect, useRef, useCallback } from 'react'
import styled from 'styled-components'
import { X, Terminal as TerminalIcon } from 'lucide-react'

interface TerminalProps {
  isOpen: boolean
  onClose: () => void
  projectPath: string
}

interface TerminalLine {
  id: number
  type: 'input' | 'output' | 'error'
  content: string
}

export const Terminal: React.FC<TerminalProps> = ({ isOpen, onClose, projectPath }) => {
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const terminalRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen && terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight
    }
  }, [lines, isOpen])

  useEffect(() => {
    if (isOpen) {
      setLines([{
        id: 0,
        type: 'output',
        content: `Welcome to Logic Code Terminal\nCurrent project: ${projectPath}\n`
      }])
      setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
    }
  }, [isOpen, projectPath])

  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading) return

    const currentInput = input
    const newInputLine: TerminalLine = {
      id: Date.now(),
      type: 'input',
      content: `> ${currentInput}`
    }
    setLines(prev => [...prev, newInputLine])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/terminal/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: currentInput,
          project_path: projectPath
        })
      })

      const data = await response.json()
      if (data.success) {
        setLines(prev => [...prev, {
          id: Date.now() + 1,
          type: 'output',
          content: data.output || 'Command executed successfully'
        }])
      } else {
        setLines(prev => [...prev, {
          id: Date.now() + 1,
          type: 'error',
          content: data.message || 'Command execution failed'
        }])
      }
    } catch (error) {
      setLines(prev => [...prev, {
        id: Date.now() + 1,
        type: 'error',
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      }])
    } finally {
      setIsLoading(false)
      setTimeout(() => {
        inputRef.current?.focus()
      }, 50)
    }
  }, [input, isLoading, projectPath])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  if (!isOpen) return null

  return (
    <TerminalContainer>
      <TerminalHeader>
        <TerminalIcon size={16} />
        <span>Terminal</span>
        <CloseButton onClick={onClose} aria-label="Close terminal">
          <X size={16} />
        </CloseButton>
      </TerminalHeader>
      
      <TerminalContent ref={terminalRef}>
        {lines.map((line) => (
          <TerminalLineStyled key={line.id} $type={line.type}>
            {line.content}
          </TerminalLineStyled>
        ))}
        {isLoading && (
          <TerminalLineStyled $type="output">
            <span className="loading-dots">Processing...</span>
          </TerminalLineStyled>
        )}
      </TerminalContent>
      
      <TerminalInputArea>
        <span className="prompt">{'>'}</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter command..."
          disabled={isLoading}
        />
      </TerminalInputArea>
    </TerminalContainer>
  )
}

const TerminalContainer = styled.div`
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 300px;
  background: #1e1e1e;
  border-top: 1px solid #3c3c3c;
  display: flex;
  flex-direction: column;
  z-index: 100;
  box-shadow: 0 -5px 30px rgba(0, 0, 0, 0.3);
`

const TerminalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: #2d2d30;
  border-bottom: 1px solid #3c3c3c;
  color: #4ec9b0;
  font-size: 14px;
`

const CloseButton = styled.button`
  background: transparent;
  border: none;
  color: #858585;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
  
  &:hover {
    color: #d4d4d4;
    background: rgba(255, 255, 255, 0.1);
  }
`

const TerminalContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 13px;
  line-height: 1.5;
`

const TerminalLineStyled = styled.div<{ $type: 'input' | 'output' | 'error' }>`
  color: ${props => {
    switch (props.$type) {
      case 'input':
        return '#d4d4d4'
      case 'error':
        return '#ff6b6b'
      default:
        return '#4ec9b0'
    }
  }};
  white-space: pre-wrap;
  word-break: break-all;
  
  .loading-dots {
    animation: blink 1s infinite;
  }
  
  @keyframes blink {
    0%, 50% { opacity: 1; }
    51%, 100% { opacity: 0; }
  }
`

const TerminalInputArea = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #252526;
  border-top: 1px solid #3c3c3c;
  
  .prompt {
    color: #4ec9b0;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 14px;
  }
  
  input {
    flex: 1;
    background: transparent;
    border: none;
    color: #d4d4d4;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 14px;
    outline: none;
    
    &::placeholder {
      color: #6b6b6b;
    }
    
    &:disabled {
      opacity: 0.5;
    }
  }
`

export default Terminal