import { useState, useEffect } from 'react'
import styled from 'styled-components'
import { Home, RefreshCw, FileText, Cpu, MessageSquare } from 'lucide-react'
import ChatPanel from '../components/ChatPanel'

interface TUIPageProps {
  projectPath: string
}

export default function TUIPage({ projectPath }: TUIPageProps) {
  const [files, setFiles] = useState<string[]>([])
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [logicContent, setLogicContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const [chatOpen, setChatOpen] = useState(false)

  useEffect(() => {
    loadFiles()
  }, [projectPath])

  useEffect(() => {
    if (selectedFile) {
      loadLogicContent(selectedFile)
    }
  }, [selectedFile])

  const loadFiles = async () => {
    try {
      const response = await fetch(`/api/project/files?project_path=${encodeURIComponent(projectPath)}`)
      const data = await response.json()
      if (data.success) {
        setFiles(data.files)
      }
    } catch (error) {
      console.error('Error loading files:', error)
    }
  }

  const loadLogicContent = async (filePath: string) => {
    setLoading(true)
    setLoadingMessage('生成逻辑化文本...')
    
    try {
      const response = await fetch(`/api/logic/content?project_path=${encodeURIComponent(projectPath)}&file_path=${encodeURIComponent(filePath)}`)
      const data = await response.json()
      
      if (data.success) {
        setLogicContent(data.content)
        if (data.generated) {
          setLoadingMessage('逻辑化完成')
        }
      }
    } catch (error) {
      console.error('Error loading logic content:', error)
    } finally {
      setTimeout(() => {
        setLoading(false)
        setLoadingMessage('')
      }, 500)
    }
  }

  return (
    <TuiContainer>
      <TuiHeader>
        <HeaderLeft>
          <HeaderBtn onClick={() => window.history.back()}>
            <Home size={16} />
          </HeaderBtn>
          <HeaderBtn onClick={loadFiles}>
            <RefreshCw size={16} />
          </HeaderBtn>
          <ProjectInfo>
            <Cpu size={14} />
            <span>{projectPath.split('/').pop() || 'Project'}</span>
          </ProjectInfo>
        </HeaderLeft>
        
        <HeaderRight>
          <HeaderBtn className="chat-btn" onClick={() => setChatOpen(!chatOpen)}>
            <MessageSquare size={16} />
            <span>AI助手</span>
          </HeaderBtn>
        </HeaderRight>
      </TuiHeader>

      <TuiMain>
        <FileList>
          <ListHeader>
            <FileText size={14} />
            <span>文件列表</span>
          </ListHeader>
          <ListContent>
            {files.map((file, index) => (
              <FileItem
                key={`${file}-${index}`}
                onClick={() => setSelectedFile(file)}
                $isSelected={selectedFile === file}
              >
                <FileIcon>
                  <FileText size={14} />
                </FileIcon>
                <span className="file-name">{file}</span>
              </FileItem>
            ))}
          </ListContent>
        </FileList>

        <LogicDisplay>
          <DisplayHeader>
            <span>{selectedFile || '选择文件查看逻辑化文本'}</span>
          </DisplayHeader>
          <DisplayContent>
            {loading ? (
              <LoadingState>
                <LoadingRing />
                <LoadingText>{loadingMessage}</LoadingText>
              </LoadingState>
            ) : logicContent ? (
              <ShadowBox>
                <ShadowLayer layer="back" />
                <ShadowLayer layer="mid" />
                <ContentBox>
                  <pre className="logic-text">{logicContent}</pre>
                </ContentBox>
              </ShadowBox>
            ) : (
              <EmptyState>
                <FileText size={48} />
                <p>选择一个文件查看逻辑化文本</p>
              </EmptyState>
            )}
          </DisplayContent>
        </LogicDisplay>
      </TuiMain>

      {chatOpen && (
        <ChatPanel
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          projectPath={projectPath}
          theme="dark"
        />
      )}
    </TuiContainer>
  )
}

const TuiContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: linear-gradient(145deg, #1a1a1a 0%, #0d0d0d 100%);
`

const TuiHeader = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  background: linear-gradient(135deg, #2a2a2a 0%, #1f1f1f 100%);
  border-bottom: 1px solid #333;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
`

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

const ProjectInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #4ec9b0;
  font-size: 14px;
  padding: 6px 12px;
  background: rgba(78, 201, 176, 0.1);
  border-radius: 6px;
`

const HeaderBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: #d4d4d4;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.2);
  }
  
  &.chat-btn {
    background: rgba(78, 201, 176, 0.15);
    border-color: rgba(78, 201, 176, 0.3);
    color: #4ec9b0;
    
    &:hover {
      background: rgba(78, 201, 176, 0.25);
    }
  }
`

const TuiMain = styled.main`
  flex: 1;
  display: flex;
  overflow: hidden;
`

const FileList = styled.aside`
  width: 280px;
  background: linear-gradient(135deg, #222 0%, #1a1a1a 100%);
  border-right: 1px solid #333;
  display: flex;
  flex-direction: column;
`

const ListHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  color: #858585;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
  border-bottom: 1px solid #333;
`

const ListContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px;
`

const FileItem = styled.div<{ $isSelected: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  
  background: ${props => props.$isSelected 
    ? 'linear-gradient(135deg, rgba(78, 201, 176, 0.2) 0%, rgba(78, 201, 176, 0.05) 100%)' 
    : 'transparent'
  };
  border: 1px solid ${props => props.$isSelected ? 'rgba(78, 201, 176, 0.3)' : 'transparent'};
  
  &:hover {
    background: rgba(255, 255, 255, 0.05);
    transform: translateX(4px);
  }
  
  .file-name {
    flex: 1;
    font-size: 13px;
    color: ${props => props.$isSelected ? '#4ec9b0' : '#d4d4d4'};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const FileIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #333 0%, #222 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ce9178;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
`

const LogicDisplay = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 20px;
`

const DisplayHeader = styled.div`
  padding: 12px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px 12px 0 0;
  color: #858585;
  font-size: 14px;
`

const DisplayContent = styled.div`
  flex: 1;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 0 0 12px 12px;
  padding: 20px;
  overflow: hidden;
`

const LoadingState = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
`

const LoadingRing = styled.div`
  width: 60px;
  height: 60px;
  border: 3px solid rgba(78, 201, 176, 0.1);
  border-top-color: #4ec9b0;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  box-shadow: 0 0 20px rgba(78, 201, 176, 0.3);
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`

const LoadingText = styled.span`
  color: #858585;
  font-size: 14px;
`

const EmptyState = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: #6b6b6b;
  
  p {
    font-size: 14px;
  }
`

const ShadowBox = styled.div`
  position: relative;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  perspective: 1000px;
`

const ShadowLayer = styled.div<{ layer: string }>`
  position: absolute;
  width: 90%;
  height: 85%;
  background: linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%);
  border-radius: 12px;
  
  ${props => {
    switch (props.layer) {
      case 'back':
        return `
          transform: translateZ(-20px) rotateX(5deg) rotateY(-5deg);
          opacity: 0.3;
          filter: blur(8px);
        `
      case 'mid':
        return `
          transform: translateZ(-10px) rotateX(5deg) rotateY(-5deg);
          opacity: 0.6;
          filter: blur(4px);
        `
      default:
        return ''
    }
  }}
`

const ContentBox = styled.div`
  position: relative;
  width: 90%;
  height: 85%;
  background: linear-gradient(145deg, #2d2d2d 0%, #1f1f1f 100%);
  border-radius: 12px;
  box-shadow: 
    0 25px 50px rgba(0, 0, 0, 0.5),
    0 0 40px rgba(78, 201, 176, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  padding: 24px;
  overflow: hidden;
  transform: rotateX(3deg) rotateY(-3deg);
  transition: transform 0.3s ease;
  
  &:hover {
    transform: rotateX(0deg) rotateY(0deg) scale(1.02);
  }
  
  .logic-text {
    height: 100%;
    overflow-y: auto;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 14px;
    line-height: 1.8;
    color: #d4d4d4;
    white-space: pre-wrap;
    word-break: break-word;
  }
`