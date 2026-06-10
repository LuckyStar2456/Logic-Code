import React, { useState, useEffect, useRef, useCallback, memo } from 'react'
import styled from 'styled-components'
import { X, MessageSquare, Send } from 'lucide-react'
import type { ChatMessage } from '../types'

interface ChatPanelProps {
  isOpen: boolean
  onClose: () => void
  projectPath: string
  theme?: 'dark' | 'light'
  hasApiKey?: boolean
}

const ChatPanelComponent = memo(({ 
  isOpen, 
  onClose, 
  projectPath,
  theme = 'dark',
  hasApiKey = false
}: ChatPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = useCallback(async () => {
    if (!input.trim() || loading) return
    
    const currentInput = input
    const newMessage: ChatMessage = { role: 'user', content: currentInput }
    setMessages(prev => [...prev, newMessage])
    setInput('')
    setLoading(true)
    
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          project_path: projectPath
        })
      })
      
      const data = await response.json()
      if (data.success) {
        setMessages(prev => [...prev, { role: 'assistant', content: data.response }])
      } else {
        console.error('Chat API error:', data.message)
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setMessages(prev => prev.filter(msg => msg !== newMessage))
    } finally {
      setLoading(false)
    }
  }, [input, loading, projectPath])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  if (!isOpen) return null

  const isDark = theme === 'dark'
  
  return (
    <PanelContainer $isDark={isDark} data-testid="chat-panel">
      <PanelHeader $isDark={isDark}>
        <HeaderContent>
          <MessageSquare size={16} />
          <span>AI助手</span>
        </HeaderContent>
        <CloseButton $isDark={isDark} onClick={onClose} aria-label="关闭聊天面板">
          <X size={16} />
        </CloseButton>
      </PanelHeader>
      
      <MessagesContainer role="log" aria-live="polite">
        {!hasApiKey ? (
          <NoAPIOverlay>
            <div className="no-api-icon">🔒</div>
            <h3>暂未配置模型API</h3>
            <p>聊天功能不可用，请先在设置中配置API密钥</p>
            <button onClick={() => { window.dispatchEvent(new CustomEvent('open-settings')); onClose(); }}>
              去配置
            </button>
          </NoAPIOverlay>
        ) : messages.length === 0 && !loading ? (
          <WelcomeMessage>
            <MessageSquare size={32} />
            <p>开始与AI助手对话</p>
          </WelcomeMessage>
        ) : (
          <>
            {messages.map((msg, index) => (
              <Message key={index} $isUser={msg.role === 'user'} $isDark={isDark}>
                <span className="msg-content">{msg.content}</span>
              </Message>
            ))}
            {loading && (
              <Message $isUser={false} $isDark={isDark}>
                <TypingIndicator $isDark={isDark}>
                  <span></span>
                  <span></span>
                  <span></span>
                </TypingIndicator>
              </Message>
            )}
            <div ref={chatEndRef} />
          </>
        )}
      </MessagesContainer>
      
      {hasApiKey && (
        <InputArea $isDark={isDark}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入问题，与AI助手交流..."
            disabled={loading}
            aria-label="输入消息"
          />
          <button 
            onClick={handleSend} 
            disabled={loading || !input.trim()}
            aria-label="发送消息"
          >
            <Send size={16} />
          </button>
        </InputArea>
      )}
    </PanelContainer>
  )
})

ChatPanelComponent.displayName = 'ChatPanel'

const PanelContainer = styled.div<{ $isDark: boolean }>`
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  width: 400px;
  max-width: 100vw;
  background: ${props => props.$isDark ? '#252526' : '#ffffff'};
  border-left: 1px solid ${props => props.$isDark ? '#3c3c3c' : '#e0e0e0'};
  display: flex;
  flex-direction: column;
  z-index: 100;
  box-shadow: ${props => props.$isDark ? '-5px 0 30px rgba(0, 0, 0, 0.5)' : '-5px 0 30px rgba(0, 0, 0, 0.1)'};
`

const PanelHeader = styled.div<{ $isDark: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: ${props => props.$isDark ? '#2d2d30' : '#f5f5f5'};
  border-bottom: 1px solid ${props => props.$isDark ? '#3c3c3c' : '#e0e0e0'};
  color: ${props => props.$isDark ? '#4ec9b0' : '#007acc'};
  font-size: 15px;
`

const HeaderContent = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

const CloseButton = styled.button<{ $isDark: boolean }>`
  background: transparent;
  border: none;
  color: ${props => props.$isDark ? '#858585' : '#666666'};
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
  
  &:hover {
    color: ${props => props.$isDark ? '#d4d4d4' : '#333333'};
    background: rgba(0, 0, 0, 0.1);
  }
`

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
`

const WelcomeMessage = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #6b6b6b;
  gap: 12px;
  
  p {
    margin: 0;
    font-size: 14px;
  }
`

const Message = styled.div<{ $isUser: boolean; $isDark: boolean }>`
  margin-bottom: 12px;
  align-self: ${props => props.$isUser ? 'flex-end' : 'flex-start'};
  max-width: 85%;
  
  .msg-content {
    display: inline-block;
    padding: 12px 16px;
    border-radius: 12px;
    font-size: 14px;
    line-height: 1.6;
    word-break: break-word;
    background: ${props => {
      if (props.$isUser) {
        return props.$isDark 
          ? 'linear-gradient(135deg, #007acc 0%, #005a9e 100%)'
          : 'linear-gradient(135deg, #007acc 0%, #005a9e 100%)'
      }
      return props.$isDark ? '#3c3c3c' : '#f0f0f0'
    }};
    color: ${props => props.$isUser ? 'white' : (props.$isDark ? '#d4d4d4' : '#333333')};
    box-shadow: ${props => props.$isUser 
      ? '0 4px 15px rgba(0, 122, 204, 0.3)' 
      : (props.$isDark ? '0 4px 15px rgba(0, 0, 0, 0.3)' : '0 4px 15px rgba(0, 0, 0, 0.1)')};
  }
`

const TypingIndicator = styled.div<{ $isDark: boolean }>`
  display: flex;
  gap: 6px;
  padding: 12px 16px;
  
  span {
    width: 10px;
    height: 10px;
    background: ${props => props.$isDark ? '#4ec9b0' : '#007acc'};
    border-radius: 50%;
    animation: typing 1.4s infinite ease-in-out;
    
    &:nth-child(1) { animation-delay: 0s; }
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
  
  @keyframes typing {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
    40% { transform: scale(1); opacity: 1; }
  }
`

const InputArea = styled.div<{ $isDark: boolean }>`
  display: flex;
  gap: 10px;
  padding: 16px;
  border-top: 1px solid ${props => props.$isDark ? '#3c3c3c' : '#e0e0e0'};
  background: ${props => props.$isDark ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.02)'};
  
  input {
    flex: 1;
    padding: 12px 16px;
    background: ${props => props.$isDark ? '#1e1e1e' : '#ffffff'};
    border: 1px solid ${props => props.$isDark ? '#3c3c3c' : '#e0e0e0'};
    border-radius: 10px;
    color: ${props => props.$isDark ? '#d4d4d4' : '#333333'};
    font-size: 14px;
    outline: none;
    transition: border-color 0.2s;
    
    &:focus {
      border-color: ${props => props.$isDark ? '#4ec9b0' : '#007acc'};
      box-shadow: ${props => props.$isDark 
        ? '0 0 20px rgba(78, 201, 176, 0.2)' 
        : '0 0 20px rgba(0, 122, 204, 0.2)'};
    }
    
    &::placeholder {
      color: ${props => props.$isDark ? '#6b6b6b' : '#999999'};
    }
    
    &:disabled {
      opacity: 0.5;
    }
  }
  
  button {
    padding: 12px 20px;
    background: ${props => props.$isDark 
      ? 'linear-gradient(135deg, #4ec9b0 0%, #3da890 100%)' 
      : 'linear-gradient(135deg, #007acc 0%, #005a9e 100%)'};
    border: none;
    border-radius: 10px;
    color: white;
    cursor: pointer;
    box-shadow: ${props => props.$isDark 
      ? '0 4px 15px rgba(78, 201, 176, 0.3)' 
      : '0 4px 15px rgba(0, 122, 204, 0.3)'};
    transition: all 0.2s;
    
    &:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: ${props => props.$isDark 
        ? '0 6px 20px rgba(78, 201, 176, 0.4)' 
        : '0 6px 20px rgba(0, 122, 204, 0.4)'};
    }
    
    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }
  }
`

const NoAPIOverlay = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 40px;
  color: #858585;
  text-align: center;
  
  .no-api-icon {
    font-size: 48px;
    margin-bottom: 8px;
  }
  
  h3 {
    color: #d4d4d4;
    font-size: 16px;
    font-weight: 600;
    margin: 0;
  }
  
  p {
    font-size: 13px;
    color: #6b6b6b;
    margin: 0;
    line-height: 1.5;
  }
  
  button {
    margin-top: 12px;
    padding: 10px 24px;
    background: #007acc;
    border: none;
    border-radius: 4px;
    color: white;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.2s;
    
    &:hover {
      background: #0066b8;
    }
  }
`

export default ChatPanelComponent
