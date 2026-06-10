import React from 'react'
import styled from 'styled-components'
import { AlertTriangle, Settings, X } from 'lucide-react'

interface APIKeyPromptProps {
  onConfigure: () => void
  onClose: () => void
}

export const APIKeyPrompt: React.FC<APIKeyPromptProps> = ({ onConfigure, onClose }) => {
  return (
    <PromptOverlay>
      <PromptContainer>
        <PromptHeader>
          <AlertTriangle size={24} />
          <h2>未配置AI模型API Key</h2>
          <CloseButton onClick={onClose}>
            <X size={16} />
          </CloseButton>
        </PromptHeader>
        
        <PromptContent>
          <p>您尚未配置AI模型的API密钥。AI相关功能需要配置有效的API密钥才能使用。</p>
          <ol>
            <li>点击下方按钮进入设置页面</li>
            <li>选择"模型配置"标签页</li>
            <li>输入API密钥并保存</li>
          </ol>
        </PromptContent>
        
        <PromptActions>
          <ConfigureButton onClick={onConfigure}>
            <Settings size={16} />
            <span>进入配置</span>
          </ConfigureButton>
          <DismissButton onClick={onClose}>稍后配置</DismissButton>
        </PromptActions>
      </PromptContainer>
    </PromptOverlay>
  )
}

const PromptOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
`

const PromptContainer = styled.div`
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
`

const PromptHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: rgba(255, 193, 7, 0.1);
  border-bottom: 1px solid #3c3c3c;
  color: #ffc107;
  h2 { flex: 1; margin: 0; font-size: 16px; }
`

const CloseButton = styled.button`
  background: transparent;
  border: none;
  color: #858585;
  cursor: pointer;
  padding: 4px;
  &:hover { color: #d4d4d4; }
`

const PromptContent = styled.div`
  padding: 20px;
  color: #d4d4d4;
  font-size: 14px;
  p { margin: 0 0 12px 0; }
  ol { margin: 12px 0; padding-left: 24px; }
`

const PromptActions = styled.div`
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  background: #1e1e1e;
  border-top: 1px solid #3c3c3c;
`

const ConfigureButton = styled.button`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 20px;
  background: #4ec9b0;
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  cursor: pointer;
`

const DismissButton = styled.button`
  padding: 10px 20px;
  background: transparent;
  border: 1px solid #3c3c3c;
  border-radius: 8px;
  color: #858585;
  font-size: 14px;
  cursor: pointer;
`

export default APIKeyPrompt
